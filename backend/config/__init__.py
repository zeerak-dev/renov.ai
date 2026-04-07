"""RenovAI Django config package — ensures Celery app is loaded on startup."""

from .celery import app as celery_app

__all__ = ["celery_app"]
