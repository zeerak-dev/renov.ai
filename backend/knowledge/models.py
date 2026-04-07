"""Knowledge base models."""

from django.db import models
from pgvector.django import VectorField


class KnowledgeDocument(models.Model):
    """Source document for the knowledge base."""

    SOURCE_CHOICES = [
        ("manual", "Manual"),
        ("url", "URL"),
        ("file", "File"),
    ]

    source_type = models.CharField(max_length=10, choices=SOURCE_CHOICES, default="manual")
    source_ref = models.TextField(blank=True, default="", help_text="URL or file path if applicable")
    title = models.CharField(max_length=300)
    content = models.TextField()
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title


class KnowledgeChunk(models.Model):
    """Chunked + embedded text from a KnowledgeDocument."""

    document = models.ForeignKey(KnowledgeDocument, on_delete=models.CASCADE, related_name="chunks")
    chunk_text = models.TextField()
    embedding_vector = VectorField(dimensions=1536, null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"Chunk #{self.pk} of '{self.document.title}'"
