"""Leads URL configuration."""

from django.urls import path

from leads import views

urlpatterns = [
    path("leads/", views.create_lead, name="lead-create"),
    path("leads/<int:lead_id>/uploads/presign/", views.presign_upload, name="lead-presign-upload"),
    path("leads/<int:lead_id>/uploads/confirm/", views.confirm_upload, name="lead-confirm-upload"),
    path("leads/<int:lead_id>/generate/", views.generate_quote, name="lead-generate"),
    path("leads/<int:lead_id>/result/", views.get_lead_result, name="lead-result"),
    path("leads/<int:lead_id>/submit/", views.submit_lead, name="lead-submit"),
    path("leads/<int:lead_id>/booking-clicked/", views.track_booking, name="lead-booking-clicked"),
    path("ai-jobs/<int:job_id>/", views.get_job_status, name="ai-job-status"),
]
