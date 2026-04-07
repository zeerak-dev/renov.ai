"""Knowledge base admin."""

from django.contrib import admin

from knowledge.models import KnowledgeChunk, KnowledgeDocument
from knowledge.tasks import task_kb_reindex


class KnowledgeChunkInline(admin.TabularInline):
    model = KnowledgeChunk
    extra = 0
    readonly_fields = ("chunk_text", "metadata", "created_at")
    fields = ("chunk_text", "metadata", "created_at")
    show_change_link = False


@admin.register(KnowledgeDocument)
class KnowledgeDocumentAdmin(admin.ModelAdmin):
    list_display = ("id", "title", "source_type", "is_active", "updated_at")
    list_filter = ("source_type", "is_active")
    search_fields = ("title", "content")
    inlines = [KnowledgeChunkInline]
    actions = ["reindex_selected"]

    @admin.action(description="Reindex selected documents")
    def reindex_selected(self, request, queryset):
        task_kb_reindex.delay()
        self.message_user(request, "Knowledge base reindex task has been queued.")


@admin.register(KnowledgeChunk)
class KnowledgeChunkAdmin(admin.ModelAdmin):
    list_display = ("id", "document", "created_at")
    readonly_fields = ("document", "chunk_text", "metadata", "created_at")
    exclude = ("embedding_vector",)
