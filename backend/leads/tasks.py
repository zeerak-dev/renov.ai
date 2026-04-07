"""Celery tasks for leads processing."""

import io
import time
from datetime import timedelta

import httpx
import structlog
from celery import shared_task
from django.conf import settings
from django.utils import timezone

from common.enums import AIJobStatus, EstimateCategory, LeadStatus
from common.s3 import delete_s3_object, upload_file_to_s3

logger = structlog.get_logger(__name__)


@shared_task(bind=True, max_retries=2, default_retry_delay=30)
def task_generate_ai_quote(self, lead_id: int, job_id: int):
    """
    Generate AI quote:
    1. Mark job running
    2. Call FastAPI /ai/quote/generate
    3. Store raw result
    4. Run pricing engine -> final result + estimate lines
    5. Enqueue PDF generation
    6. Mark job succeeded/failed
    """
    from leads.models import AIJob, AIResult, EstimateLine, Lead
    from leads.pricing import apply_pricing_engine

    job = AIJob.objects.get(pk=job_id)
    lead = Lead.objects.get(pk=lead_id)

    job.status = AIJobStatus.RUNNING
    job.started_at = timezone.now()
    job.save(update_fields=["status", "started_at"])

    start_time = time.monotonic()

    try:
        # Build request payload
        image_urls = list(lead.uploads.values_list("file_url", flat=True))
        payload = {
            "lead_id": lead.pk,
            "project_type": lead.project_type,
            "image_urls": image_urls,
            "dimensions": {
                "length_ft": float(lead.length_ft) if lead.length_ft else None,
                "width_ft": float(lead.width_ft) if lead.width_ft else None,
                "height_ft": float(lead.height_ft) if lead.height_ft else None,
                "sqft": float(lead.sqft) if lead.sqft else None,
            },
            "city": lead.city,
            "budget_band": lead.budget_band,
            "style": lead.style,
            "condition": lead.condition,
            "units": "ft",
            "currency": "USD",
        }

        # Call FastAPI
        response = httpx.post(
            f"{settings.FASTAPI_INTERNAL_URL}/ai/quote/generate",
            json=payload,
            headers={
                "X-SERVICE-TOKEN": settings.SERVICE_TOKEN,
                "X-Request-ID": str(job.request_id) if job.request_id else "",
            },
            timeout=180,
        )
        response.raise_for_status()
        raw_result = response.json()

        latency_ms = int((time.monotonic() - start_time) * 1000)

        # Update job metadata
        job.model = raw_result.get("_meta", {}).get("model", "")
        job.cost_tokens = raw_result.get("_meta", {}).get("total_tokens", 0)
        job.latency_ms = latency_ms

        # Apply pricing engine
        final_result = apply_pricing_engine(lead, raw_result)

        # Store results
        ai_result = AIResult.objects.create(
            lead=lead,
            ai_job=job,
            schema_version=raw_result.get("schema_version", "1.0"),
            raw_result_json=raw_result,
            final_result_json=final_result,
        )

        # Create estimate lines
        EstimateLine.objects.filter(lead=lead).delete()  # Clear old lines
        for line in final_result.get("estimate", {}).get("lines", []):
            category = line.get("category", "other")
            if category not in EstimateCategory.ALLOWED:
                category = "other"
            EstimateLine.objects.create(
                lead=lead,
                category=category,
                name=line.get("name", ""),
                low=line.get("low", 0),
                high=line.get("high", 0),
                notes=line.get("notes", ""),
            )

        # Mark succeeded
        job.status = AIJobStatus.SUCCEEDED
        job.completed_at = timezone.now()
        job.save()

        # Enqueue PDF generation
        task_generate_pdf.delay(lead.pk)

        logger.info(
            "ai_quote_generated",
            lead_id=lead.pk,
            job_id=job.pk,
            latency_ms=latency_ms,
        )

    except Exception as exc:
        job.latency_ms = int((time.monotonic() - start_time) * 1000)
        job.error_code = type(exc).__name__
        job.error_message = str(exc)[:1000]

        if self.request.retries >= self.max_retries:
            # Final failure — no more retries
            job.status = "failed"
            job.completed_at = timezone.now()
            job.save()
            logger.exception("ai_quote_failed", lead_id=lead.pk, job_id=job.pk)
            raise

        # Will retry — keep status as running
        job.save(update_fields=["latency_ms", "error_code", "error_message", "updated_at"])
        logger.warning("ai_quote_retrying", lead_id=lead.pk, job_id=job.pk, attempt=self.request.retries + 1)
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=2, default_retry_delay=10)
def task_generate_pdf(self, lead_id: int):
    """Generate a PDF report for a lead and upload to S3."""
    from leads.models import Lead
    from leads.pdf import generate_report_pdf

    try:
        lead = Lead.objects.get(pk=lead_id)
        result = lead.ai_results.order_by("-created_at").first()
        if not result:
            logger.warning("no_result_for_pdf", lead_id=lead.pk)
            return

        # Generate PDF
        pdf_buffer = generate_report_pdf(lead, result.final_result_json)

        # Upload to S3
        key = f"reports/{lead.pk}/renovation_report.pdf"
        upload_file_to_s3(key, pdf_buffer.getvalue(), content_type="application/pdf")

        lead.pdf_url = key
        lead.pdf_ready = True
        lead.save(update_fields=["pdf_url", "pdf_ready", "updated_at"])

        logger.info("pdf_generated", lead_id=lead.pk, key=key)

    except Exception as exc:
        logger.exception("pdf_generation_failed", lead_id=lead_id)
        raise self.retry(exc=exc)


@shared_task
def task_cleanup_old_uploads():
    """Delete uploads for non-WON leads older than retention period."""
    from leads.models import Lead, LeadUpload

    retention_days = settings.UPLOAD_RETENTION_DAYS
    cutoff = timezone.now() - timedelta(days=retention_days)

    # Find leads that are not WON and older than retention
    old_leads = Lead.objects.filter(
        created_at__lt=cutoff,
    ).exclude(status=LeadStatus.WON)

    total_deleted = 0
    for lead in old_leads:
        uploads = lead.uploads.all()
        for upload in uploads:
            try:
                delete_s3_object(upload.file_url)
            except Exception:
                logger.exception("s3_delete_failed", key=upload.file_url)
            upload.delete()
            total_deleted += 1

    if total_deleted:
        logger.info("cleanup_old_uploads", deleted_count=total_deleted, cutoff=cutoff.isoformat())
