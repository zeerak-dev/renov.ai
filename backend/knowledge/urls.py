"""Knowledge base URL configuration."""

from django.urls import path

from knowledge import views

urlpatterns = [
    path("chat/", views.chat, name="chat"),
]
