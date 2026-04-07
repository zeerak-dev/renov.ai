"""Tests for leads API endpoints."""

import json

from django.test import TestCase
from rest_framework.test import APIClient

from leads.models import Lead, LeadUpload


class LeadAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_create_lead(self):
        response = self.client.post(
            "/api/leads/",
            data={
                "project_type": "kitchen",
                "city": "Austin",
                "budget_band": "standard",
                "style": "modern",
                "condition": "average",
                "length_ft": 12,
                "width_ft": 10,
                "height_ft": 9,
            },
            format="json",
        )
        assert response.status_code == 201
        assert "lead_id" in response.json()

    def test_create_lead_invalid_project_type(self):
        response = self.client.post(
            "/api/leads/",
            data={"project_type": "garage"},
            format="json",
        )
        assert response.status_code == 400

    def test_submit_lead_contact(self):
        lead = Lead.objects.create(project_type="bathroom")
        response = self.client.post(
            f"/api/leads/{lead.pk}/submit/",
            data={
                "name": "Jane Doe",
                "email": "jane@example.com",
                "phone": "555-1234",
                "consent": True,
            },
            format="json",
        )
        assert response.status_code == 200
        lead.refresh_from_db()
        assert lead.name == "Jane Doe"
        assert lead.status == "qualified"
        assert lead.consent_at is not None

    def test_submit_lead_consent_required(self):
        lead = Lead.objects.create(project_type="bathroom")
        response = self.client.post(
            f"/api/leads/{lead.pk}/submit/",
            data={
                "name": "Jane Doe",
                "email": "jane@example.com",
                "consent": False,
            },
            format="json",
        )
        assert response.status_code == 400

    def test_generate_requires_uploads(self):
        lead = Lead.objects.create(project_type="kitchen")
        response = self.client.post(f"/api/leads/{lead.pk}/generate/", format="json")
        assert response.status_code == 400
        assert "upload" in response.json()["error"].lower()

    def test_confirm_upload_limit(self):
        lead = Lead.objects.create(project_type="kitchen")
        # Create 10 uploads
        for i in range(10):
            LeadUpload.objects.create(lead=lead, file_url=f"key_{i}", file_type="image/jpeg", file_size=1000)

        response = self.client.post(
            f"/api/leads/{lead.pk}/uploads/confirm/",
            data={"key": "key_11", "file_type": "image/jpeg", "file_size": 1000},
            format="json",
        )
        assert response.status_code == 400

    def test_track_booking_clicked(self):
        lead = Lead.objects.create(project_type="office")
        response = self.client.post(f"/api/leads/{lead.pk}/booking-clicked/", format="json")
        assert response.status_code == 200
        lead.refresh_from_db()
        assert lead.booking_clicked is True

    def test_health_check(self):
        response = self.client.get("/api/health/")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"
