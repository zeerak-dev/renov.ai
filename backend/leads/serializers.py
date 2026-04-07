"""Leads API serializers."""

from rest_framework import serializers

from common.enums import BudgetBand, Condition, ProjectType, StylePreference
from leads.models import AIJob, AIResult, EstimateLine, Lead, LeadUpload


class LeadCreateSerializer(serializers.ModelSerializer):
    """Create a lead (initial wizard data)."""

    class Meta:
        model = Lead
        fields = [
            "project_type",
            "city",
            "budget_band",
            "style",
            "condition",
            "length_ft",
            "width_ft",
            "height_ft",
            "sqft",
        ]

    def validate_project_type(self, value):
        allowed = {c[0] for c in ProjectType.CHOICES}
        if value not in allowed:
            raise serializers.ValidationError(f"Must be one of: {', '.join(allowed)}")
        return value


class LeadSubmitSerializer(serializers.Serializer):
    """Submit contact information + consent."""

    name = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=30, required=False, default="")
    address = serializers.CharField(required=False, default="")
    consent = serializers.BooleanField()
    booking_intent = serializers.BooleanField(required=False, default=False)

    def validate_consent(self, value):
        if not value:
            raise serializers.ValidationError("Consent is required.")
        return value


class PresignUploadSerializer(serializers.Serializer):
    """Request presigned upload URL."""

    filename = serializers.CharField(max_length=255)
    content_type = serializers.ChoiceField(choices=["image/jpeg", "image/png", "image/webp"])
    file_size = serializers.IntegerField(min_value=1)


class ConfirmUploadSerializer(serializers.Serializer):
    """Confirm an upload was completed."""

    key = serializers.CharField(max_length=500)
    file_type = serializers.CharField(max_length=50)
    file_size = serializers.IntegerField(min_value=1)


class LeadUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadUpload
        fields = ["id", "file_url", "file_type", "file_size", "created_at"]


class AIJobSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIJob
        fields = [
            "id",
            "lead_id",
            "status",
            "provider",
            "model",
            "started_at",
            "completed_at",
            "latency_ms",
            "error_code",
            "error_message",
            "request_id",
            "created_at",
        ]


class EstimateLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = EstimateLine
        fields = ["id", "category", "name", "low", "high", "notes"]


class AIResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIResult
        fields = ["id", "schema_version", "final_result_json", "created_at"]


class LeadResultSerializer(serializers.Serializer):
    """Full result response for the frontend."""

    lead_id = serializers.IntegerField()
    result = AIResultSerializer(allow_null=True)
    estimate_lines = EstimateLineSerializer(many=True)
    pdf_ready = serializers.BooleanField()
    pdf_url = serializers.CharField(allow_blank=True)
