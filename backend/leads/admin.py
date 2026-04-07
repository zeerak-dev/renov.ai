"""Django Admin configuration for leads."""

from django.contrib import admin
from django.utils.html import format_html

from leads.models import (
    AIJob,
    AIResult,
    AuditLog,
    BudgetBandConfig,
    CityMultiplier,
    EstimateLine,
    Lead,
    LeadUpload,
)


class LeadUploadInline(admin.TabularInline):
    model = LeadUpload
    extra = 0
    readonly_fields = ("file_url", "file_type", "file_size", "created_at")


class EstimateLineInline(admin.TabularInline):
    model = EstimateLine
    extra = 0
    readonly_fields = ("category", "name", "low", "high", "notes")


class AIJobInline(admin.TabularInline):
    model = AIJob
    extra = 0
    readonly_fields = (
        "status",
        "provider",
        "model",
        "started_at",
        "completed_at",
        "cost_tokens",
        "latency_ms",
        "error_code",
        "error_message",
    )
    show_change_link = True


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "name",
        "email",
        "project_type",
        "city",
        "status",
        "budget_band",
        "pdf_link",
        "created_at",
    )
    list_filter = ("status", "project_type", "budget_band", "style", "created_at")
    search_fields = ("name", "email", "phone", "city")
    readonly_fields = ("created_at", "updated_at", "consent_at", "consent_ip")
    list_editable = ("status",)
    ordering = ("-created_at",)

    fieldsets = (
        (
            "Project Details",
            {
                "fields": (
                    "project_type",
                    "city",
                    "budget_band",
                    "style",
                    "condition",
                    ("length_ft", "width_ft", "height_ft"),
                    "sqft",
                )
            },
        ),
        (
            "Contact Information",
            {
                "fields": ("name", "email", "phone", "address"),
            },
        ),
        (
            "Status & Tracking",
            {
                "fields": (
                    "status",
                    "source",
                    ("utm_source", "utm_medium", "utm_campaign"),
                    ("booking_clicked", "booking_clicked_at"),
                ),
            },
        ),
        (
            "PDF Report",
            {
                "fields": ("pdf_ready", "pdf_url"),
            },
        ),
        (
            "Admin",
            {
                "fields": ("notes", "consent_at", "consent_ip", "created_at", "updated_at"),
            },
        ),
    )

    inlines = [LeadUploadInline, AIJobInline, EstimateLineInline]

    def pdf_link(self, obj):
        if obj.pdf_ready and obj.pdf_url:
            return format_html('<a href="/api/leads/{}/result/" target="_blank">📄 View</a>', obj.pk)
        return "—"

    pdf_link.short_description = "PDF"

    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        # Audit log
        AuditLog.objects.create(
            user=request.user,
            action="update" if change else "create",
            entity_type="Lead",
            entity_id=str(obj.pk),
            metadata={"changed_fields": list(form.changed_data)},
        )


@admin.register(AIJob)
class AIJobAdmin(admin.ModelAdmin):
    list_display = ("id", "lead", "status", "model", "latency_ms", "cost_tokens", "created_at")
    list_filter = ("status", "provider")
    readonly_fields = (
        "lead",
        "status",
        "provider",
        "model",
        "started_at",
        "completed_at",
        "cost_tokens",
        "cost_usd",
        "latency_ms",
        "error_code",
        "error_message",
        "request_id",
    )


@admin.register(AIResult)
class AIResultAdmin(admin.ModelAdmin):
    list_display = ("id", "lead", "schema_version", "created_at")
    readonly_fields = ("lead", "ai_job", "schema_version", "raw_result_json", "final_result_json", "created_at")


@admin.register(CityMultiplier)
class CityMultiplierAdmin(admin.ModelAdmin):
    list_display = ("city", "multiplier", "updated_at")
    search_fields = ("city",)


@admin.register(BudgetBandConfig)
class BudgetBandConfigAdmin(admin.ModelAdmin):
    list_display = ("band_name", "min_total", "max_total")


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "action", "entity_type", "entity_id", "created_at")
    list_filter = ("action", "entity_type")
    readonly_fields = ("user", "action", "entity_type", "entity_id", "metadata", "created_at")
