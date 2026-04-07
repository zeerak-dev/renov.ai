"""Leads & Projects data models."""

from django.conf import settings
from django.db import models

from common.enums import (
    AIJobStatus,
    BudgetBand,
    Condition,
    EstimateCategory,
    LeadStatus,
    ProjectType,
    StylePreference,
)


class CityMultiplier(models.Model):
    """City-based pricing multiplier."""

    city = models.CharField(max_length=100, unique=True, db_index=True)
    multiplier = models.FloatField(default=1.0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["city"]

    def __str__(self):
        return f"{self.city} ({self.multiplier}x)"


class BudgetBandConfig(models.Model):
    """Budget band min/max ranges."""

    band_name = models.CharField(max_length=20, unique=True, choices=BudgetBand.CHOICES)
    min_total = models.DecimalField(max_digits=12, decimal_places=2)
    max_total = models.DecimalField(max_digits=12, decimal_places=2)

    class Meta:
        ordering = ["min_total"]
        verbose_name = "Budget Band"

    def __str__(self):
        return f"{self.band_name}: ${self.min_total}–${self.max_total}"


class Lead(models.Model):
    """A renovation lead / inquiry."""

    # Project info (set during wizard)
    project_type = models.CharField(max_length=20, choices=ProjectType.CHOICES)
    city = models.CharField(max_length=100, blank=True, default="")
    budget_band = models.CharField(max_length=20, choices=BudgetBand.CHOICES, blank=True, default="")
    style = models.CharField(max_length=20, choices=StylePreference.CHOICES, blank=True, default="")
    condition = models.CharField(max_length=20, choices=Condition.CHOICES, blank=True, default="")

    # Dimensions (feet-based)
    length_ft = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    width_ft = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    height_ft = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    sqft = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    # Contact info (set during lead capture)
    name = models.CharField(max_length=200, blank=True, default="")
    email = models.EmailField(blank=True, default="")
    phone = models.CharField(max_length=30, blank=True, default="")
    address = models.TextField(blank=True, default="")

    # Consent
    consent_at = models.DateTimeField(null=True, blank=True)
    consent_ip = models.GenericIPAddressField(null=True, blank=True)

    # Status pipeline
    status = models.CharField(max_length=20, choices=LeadStatus.CHOICES, default=LeadStatus.NEW, db_index=True)

    # Tracking
    source = models.CharField(max_length=50, blank=True, default="website")
    utm_source = models.CharField(max_length=100, blank=True, default="")
    utm_medium = models.CharField(max_length=100, blank=True, default="")
    utm_campaign = models.CharField(max_length=100, blank=True, default="")
    booking_clicked = models.BooleanField(default=False)
    booking_clicked_at = models.DateTimeField(null=True, blank=True)

    # PDF
    pdf_url = models.TextField(blank=True, default="")
    pdf_ready = models.BooleanField(default=False)

    # Admin notes
    notes = models.TextField(blank=True, default="")

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Lead #{self.pk} — {self.name or 'Anonymous'} ({self.project_type})"


class LeadUpload(models.Model):
    """Uploaded file for a lead."""

    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name="uploads")
    file_url = models.TextField(help_text="S3 key or full URL")
    file_type = models.CharField(max_length=20, default="image/jpeg")
    file_size = models.PositiveIntegerField(default=0, help_text="Size in bytes")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Upload #{self.pk} for Lead #{self.lead_id}"


class AIJob(models.Model):
    """Tracks an AI generation job."""

    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name="ai_jobs")
    status = models.CharField(max_length=20, choices=AIJobStatus.CHOICES, default=AIJobStatus.QUEUED, db_index=True)
    provider = models.CharField(max_length=50, blank=True, default="openai")
    model = models.CharField(max_length=50, blank=True, default="")
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cost_tokens = models.PositiveIntegerField(default=0)
    cost_usd = models.DecimalField(max_digits=10, decimal_places=6, default=0)
    latency_ms = models.PositiveIntegerField(default=0)
    error_code = models.CharField(max_length=50, blank=True, default="")
    error_message = models.TextField(blank=True, default="")
    request_id = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "AI Job"

    def __str__(self):
        return f"AIJob #{self.pk} [{self.status}] for Lead #{self.lead_id}"


class AIResult(models.Model):
    """Stores AI output: raw + pricing-engine-adjusted."""

    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name="ai_results")
    ai_job = models.OneToOneField(AIJob, on_delete=models.CASCADE, related_name="result")
    schema_version = models.CharField(max_length=10, default="1.0")
    raw_result_json = models.JSONField(help_text="Immutable raw AI output")
    final_result_json = models.JSONField(help_text="Post pricing-engine adjusted output")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "AI Result"

    def __str__(self):
        return f"AIResult #{self.pk} for Lead #{self.lead_id}"


class EstimateLine(models.Model):
    """Individual estimate line item."""

    lead = models.ForeignKey(Lead, on_delete=models.CASCADE, related_name="estimate_lines")
    category = models.CharField(max_length=20, choices=EstimateCategory.CHOICES)
    name = models.CharField(max_length=200)
    low = models.DecimalField(max_digits=12, decimal_places=2)
    high = models.DecimalField(max_digits=12, decimal_places=2)
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["category", "name"]
        verbose_name = "Estimate Line"

    def __str__(self):
        return f"{self.category}: {self.name} (${self.low}–${self.high})"


class AuditLog(models.Model):
    """Admin action audit log."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=100)
    entity_type = models.CharField(max_length=50)
    entity_id = models.CharField(max_length=50)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Audit Log"

    def __str__(self):
        return f"{self.action} on {self.entity_type}#{self.entity_id} at {self.created_at}"
