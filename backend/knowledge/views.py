"""Knowledge base views — chat endpoint."""

import httpx
import structlog
from django.conf import settings
from rest_framework import status
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response

from common.throttling import ChatThrottle

logger = structlog.get_logger(__name__)


@api_view(["POST"])
@throttle_classes([ChatThrottle])
def chat(request):
    """POST /api/chat/ — AI chat with RAG knowledge base."""
    session_id = request.data.get("session_id", "")
    message = request.data.get("message", "").strip()
    context = request.data.get("context", {})

    if not message:
        return Response(
            {"error": "Message is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if len(message) > 2000:
        return Response(
            {"error": "Message too long (max 2000 characters)."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        response = httpx.post(
            f"{settings.FASTAPI_INTERNAL_URL}/ai/chat",
            json={
                "session_id": session_id,
                "message": message,
                "context": context,
            },
            headers={
                "X-SERVICE-TOKEN": settings.SERVICE_TOKEN,
                "X-Request-ID": getattr(request, "request_id", ""),
            },
            timeout=30,
        )
        response.raise_for_status()
        data = response.json()

        return Response(data)

    except httpx.TimeoutException:
        logger.warning("chat_timeout", session_id=session_id)
        return Response(
            {"error": "Chat service timed out. Please try again."},
            status=status.HTTP_504_GATEWAY_TIMEOUT,
        )
    except Exception:
        logger.exception("chat_error", session_id=session_id)
        return Response(
            {"error": "Chat service unavailable."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )
