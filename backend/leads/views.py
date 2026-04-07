"""Leads API views."""

import structlog
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response

from common.enums import AIJobStatus, LeadStatus
from common.s3 import generate_presigned_download, generate_presigned_upload
from common.throttling import QuoteGenerationDailyThrottle, QuoteGenerationHourlyThrottle
from leads.models import AIJob, AIResult, EstimateLine, Lead
from leads.serializers import (
    AIJobSerializer,
    ConfirmUploadSerializer,
    EstimateLineSerializer,
    LeadCreateSerializer,
    LeadSubmitSerializer,
    PresignUploadSerializer,
)
from leads.tasks import task_generate_ai_quote

logger = structlog.get_logger(__name__)


@api_view(["POST"])
def create_lead(request):
    """POST /api/leads/ — Create a new lead with project details."""
    serializer = LeadCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    lead = serializer.save()
    logger.info("lead_created", lead_id=lead.pk)
    return Response({"lead_id": lead.pk}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
def presign_upload(request, lead_id):
    """POST /api/leads/{id}/uploads/presign/ — Get presigned S3 upload URL."""
    lead = get_object_or_404(Lead, pk=lead_id)
    serializer = PresignUploadSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data
    result = generate_presigned_upload(
        lead_id=lead.pk,
        filename=data["filename"],
        content_type=data["content_type"],
    )
    return Response(result, status=status.HTTP_200_OK)


@api_view(["POST"])
def confirm_upload(request, lead_id):
    """POST /api/leads/{id}/uploads/confirm/ — Confirm upload and create LeadUpload."""
    from leads.models import LeadUpload

    lead = get_object_or_404(Lead, pk=lead_id)
    serializer = ConfirmUploadSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    # Check upload count limit
    existing_count = lead.uploads.count()
    if existing_count >= 10:
        return Response(
            {"error": "Maximum 10 uploads per lead."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    upload = LeadUpload.objects.create(
        lead=lead,
        file_url=data["key"],
        file_type=data["file_type"],
        file_size=data["file_size"],
    )
    logger.info("upload_confirmed", lead_id=lead.pk, upload_id=upload.pk)
    return Response({"upload_id": upload.pk}, status=status.HTTP_201_CREATED)


@api_view(["POST"])
@throttle_classes([QuoteGenerationHourlyThrottle, QuoteGenerationDailyThrottle])
def generate_quote(request, lead_id):
    """POST /api/leads/{id}/generate/ — Queue AI quote generation (async)."""
    lead = get_object_or_404(Lead, pk=lead_id)

    # Check for existing running jobs
    running = lead.ai_jobs.filter(status__in=[AIJobStatus.QUEUED, AIJobStatus.RUNNING]).exists()
    if running:
        return Response(
            {"error": "A generation job is already in progress."},
            status=status.HTTP_409_CONFLICT,
        )

    # Ensure at least some uploads
    if lead.uploads.count() == 0:
        return Response(
            {"error": "At least one image upload is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Create AI Job
    job = AIJob.objects.create(
        lead=lead,
        status=AIJobStatus.QUEUED,
        request_id=getattr(request, "request_id", ""),
    )

    # Queue Celery task
    task_generate_ai_quote.delay(lead.pk, job.pk)

    logger.info("quote_generation_queued", lead_id=lead.pk, job_id=job.pk)
    return Response(
        {"job_id": job.pk, "status": "queued"},
        status=status.HTTP_202_ACCEPTED,
    )


@api_view(["GET"])
def get_job_status(request, job_id):
    """GET /api/ai-jobs/{job_id}/ — Get AI job status."""
    job = get_object_or_404(AIJob, pk=job_id)
    serializer = AIJobSerializer(job)
    return Response(serializer.data)


@api_view(["GET"])
def get_lead_result(request, lead_id):
    """GET /api/leads/{id}/result/ — Get final result + estimate lines."""
    lead = get_object_or_404(Lead, pk=lead_id)

    # Get latest AI result
    result = lead.ai_results.order_by("-created_at").first()
    estimate_lines = lead.estimate_lines.all()

    # Generate presigned PDF URL if ready
    pdf_url = ""
    if lead.pdf_ready and lead.pdf_url:
        try:
            pdf_url = generate_presigned_download(lead.pdf_url)
        except Exception:
            logger.exception("pdf_presign_failed", lead_id=lead.pk)

    response_data = {
        "lead_id": lead.pk,
        "result": {
            "id": result.pk,
            "schema_version": result.schema_version,
            "final_result_json": result.final_result_json,
            "created_at": result.created_at.isoformat(),
        }
        if result
        else None,
        "estimate_lines": EstimateLineSerializer(estimate_lines, many=True).data,
        "pdf_ready": lead.pdf_ready,
        "pdf_url": pdf_url,
    }

    return Response(response_data)


@api_view(["POST"])
def submit_lead(request, lead_id):
    """POST /api/leads/{id}/submit/ — Submit contact info + consent."""
    lead = get_object_or_404(Lead, pk=lead_id)
    serializer = LeadSubmitSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    data = serializer.validated_data

    lead.name = data["name"]
    lead.email = data["email"]
    lead.phone = data.get("phone", "")
    lead.address = data.get("address", "")
    lead.consent_at = timezone.now()
    lead.consent_ip = get_client_ip(request)

    if data.get("booking_intent"):
        lead.booking_clicked = True
        lead.booking_clicked_at = timezone.now()

    lead.status = LeadStatus.QUALIFIED
    lead.save()

    logger.info("lead_submitted", lead_id=lead.pk, email=lead.email)
    return Response({"status": "submitted", "lead_id": lead.pk})


@api_view(["POST"])
def track_booking(request, lead_id):
    """POST /api/leads/{id}/booking-clicked/ — Track Calendly booking click."""
    lead = get_object_or_404(Lead, pk=lead_id)
    lead.booking_clicked = True
    lead.booking_clicked_at = timezone.now()
    lead.save(update_fields=["booking_clicked", "booking_clicked_at", "updated_at"])
    return Response({"status": "tracked"})


def get_client_ip(request):
    """Extract client IP from request."""
    x_forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded:
        return x_forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")
