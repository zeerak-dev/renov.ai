"""Shared enums and constants."""


class ProjectType:
    KITCHEN = "kitchen"
    BATHROOM = "bathroom"
    BEDROOM = "bedroom"
    LIVING_ROOM = "living_room"
    OFFICE = "office"

    CHOICES = [
        (KITCHEN, "Kitchen"),
        (BATHROOM, "Bathroom"),
        (BEDROOM, "Bedroom"),
        (LIVING_ROOM, "Living Room"),
        (OFFICE, "Office"),
    ]


class BudgetBand:
    ECONOMY = "economy"
    STANDARD = "standard"
    PREMIUM = "premium"
    LUXURY = "luxury"

    CHOICES = [
        (ECONOMY, "Economy ($5k–$15k)"),
        (STANDARD, "Standard ($15k–$40k)"),
        (PREMIUM, "Premium ($40k–$80k)"),
        (LUXURY, "Luxury ($80k+)"),
    ]


class StylePreference:
    MODERN = "modern"
    MINIMAL = "minimal"
    CLASSIC = "classic"
    INDUSTRIAL = "industrial"
    UNSURE = "unsure"

    CHOICES = [
        (MODERN, "Modern"),
        (MINIMAL, "Minimal"),
        (CLASSIC, "Classic"),
        (INDUSTRIAL, "Industrial"),
        (UNSURE, "Not Sure"),
    ]


class Condition:
    POOR = "poor"
    AVERAGE = "average"
    GOOD = "good"

    CHOICES = [
        (POOR, "Poor"),
        (AVERAGE, "Average"),
        (GOOD, "Good"),
    ]


class LeadStatus:
    NEW = "new"
    QUALIFIED = "qualified"
    BOOKED = "booked"
    IN_PROGRESS = "in_progress"
    WON = "won"
    LOST = "lost"

    CHOICES = [
        (NEW, "New"),
        (QUALIFIED, "Qualified"),
        (BOOKED, "Booked"),
        (IN_PROGRESS, "In Progress"),
        (WON, "Won"),
        (LOST, "Lost"),
    ]


class AIJobStatus:
    QUEUED = "queued"
    RUNNING = "running"
    SUCCEEDED = "succeeded"
    FAILED = "failed"

    CHOICES = [
        (QUEUED, "Queued"),
        (RUNNING, "Running"),
        (SUCCEEDED, "Succeeded"),
        (FAILED, "Failed"),
    ]


class EstimateCategory:
    LABOR = "labor"
    MATERIALS = "materials"
    FIXTURES = "fixtures"
    ELECTRICAL = "electrical"
    PLUMBING = "plumbing"
    PAINTING = "painting"
    FLOORING = "flooring"
    CARPENTRY = "carpentry"
    OTHER = "other"

    CHOICES = [
        (LABOR, "Labor"),
        (MATERIALS, "Materials"),
        (FIXTURES, "Fixtures"),
        (ELECTRICAL, "Electrical"),
        (PLUMBING, "Plumbing"),
        (PAINTING, "Painting"),
        (FLOORING, "Flooring"),
        (CARPENTRY, "Carpentry"),
        (OTHER, "Other"),
    ]

    ALLOWED = {c[0] for c in CHOICES}
