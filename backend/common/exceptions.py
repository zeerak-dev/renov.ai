"""Custom DRF exception handler."""

import structlog
from rest_framework.views import exception_handler

logger = structlog.get_logger(__name__)


def custom_exception_handler(exc, context):
    """Add request_id to error responses and log exceptions."""
    response = exception_handler(exc, context)

    if response is not None:
        request = context.get("request")
        request_id = getattr(request, "request_id", None) if request else None
        response.data["request_id"] = request_id

        logger.warning(
            "api_error",
            status_code=response.status_code,
            detail=str(exc),
            request_id=request_id,
        )

    return response
