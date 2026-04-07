"""Knowledge base Celery tasks."""

import httpx
import structlog
from celery import shared_task
from django.conf import settings

logger = structlog.get_logger(__name__)


@shared_task(bind=True, max_retries=2, default_retry_delay=30)
def task_kb_reindex(self):
    """Pull active KnowledgeDocuments and send to FastAPI for reindexing."""
    from knowledge.models import KnowledgeDocument

    try:
        docs = KnowledgeDocument.objects.filter(is_active=True)
        payload = {
            "documents": [
                {
                    "id": doc.pk,
                    "title": doc.title,
                    "content": doc.content,
                    "updated_at": doc.updated_at.isoformat(),
                }
                for doc in docs
            ]
        }

        response = httpx.post(
            f"{settings.FASTAPI_INTERNAL_URL}/ai/kb/reindex",
            json=payload,
            headers={"X-SERVICE-TOKEN": settings.SERVICE_TOKEN},
            timeout=120,
        )
        response.raise_for_status()
        result = response.json()

        logger.info(
            "kb_reindex_complete",
            indexed_docs=result.get("indexed_docs", 0),
            indexed_chunks=result.get("indexed_chunks", 0),
        )
        return result

    except Exception as exc:
        logger.exception("kb_reindex_failed")
        raise self.retry(exc=exc)
