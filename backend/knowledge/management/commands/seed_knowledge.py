"""Management command to seed initial knowledge base documents."""

from django.core.management.base import BaseCommand

from knowledge.models import KnowledgeDocument


SEED_DOCS = [
    {
        "title": "About RenovAI",
        "content": (
            "RenovAI is an AI-powered renovation planning platform that helps homeowners get instant "
            "renovation estimates and plans. Upload photos of your room, enter dimensions and preferences, "
            "and our AI generates a detailed renovation plan with cost estimates, scope of work, materials "
            "list, and project timeline. Our estimates are based on current market data and adjusted for "
            "your city. A professional site visit is always recommended before starting work."
        ),
    },
    {
        "title": "How the AI Quote Works",
        "content": (
            "Our AI Quote Wizard works in a few simple steps: 1) Select your project type (kitchen, "
            "bathroom, bedroom, living room, or office). 2) Upload 2-10 photos of your current space. "
            "3) Enter your room dimensions, city, budget range, and style preference. 4) Click Generate "
            "and our AI analyzes your photos and details to create a comprehensive renovation plan. "
            "The results include a renovation plan, scope of work with materials, cost estimate range, "
            "and a project timeline. You can download a PDF report and book a consultation."
        ),
    },
    {
        "title": "Pricing and Estimates",
        "content": (
            "RenovAI provides estimated cost ranges, not fixed quotes. Our estimates factor in your city's "
            "cost of living, the condition of your current space, your style preferences, and current "
            "material and labor costs. Economy renovations typically range from $5,000-$15,000, Standard "
            "from $15,000-$40,000, Premium from $40,000-$80,000, and Luxury from $80,000 and above. "
            "These ranges are per-room estimates and may vary based on scope. A professional site visit "
            "is needed for accurate pricing."
        ),
    },
    {
        "title": "Services Offered",
        "content": (
            "We support kitchen renovations, bathroom remodels, bedroom makeovers, living room "
            "transformations, and home office setups. Our services include: AI-generated renovation plans, "
            "detailed scope of work, materials recommendations, cost estimates with itemized breakdowns, "
            "project timeline estimates, downloadable PDF reports, and consultation booking. "
            "We work with modern, minimal, classic, and industrial styles."
        ),
    },
    {
        "title": "Important Disclaimers",
        "content": (
            "All estimates are AI-generated ranges and not binding quotes. Actual costs may vary "
            "significantly based on site conditions, local labor rates, material availability, and scope "
            "changes. Structural, electrical, and plumbing work must be assessed by licensed professionals. "
            "Building permits may be required depending on your location and scope of work. RenovAI "
            "recommends getting at least 2-3 contractor quotes before proceeding with any renovation."
        ),
    },
    {
        "title": "Consultation and Next Steps",
        "content": (
            "After receiving your AI renovation report, you can book a free consultation with our team. "
            "During the consultation, we review your renovation plan, discuss your priorities, answer "
            "questions, and help connect you with vetted contractors in your area. You can book a "
            "consultation directly through our website using the Book Consultation button."
        ),
    },
]


class Command(BaseCommand):
    help = "Seed the knowledge base with initial FAQ documents"

    def handle(self, *args, **options):
        created = 0
        for doc_data in SEED_DOCS:
            _, was_created = KnowledgeDocument.objects.get_or_create(
                title=doc_data["title"],
                defaults={
                    "content": doc_data["content"],
                    "source_type": "manual",
                },
            )
            if was_created:
                created += 1

        self.stdout.write(self.style.SUCCESS(f"Seeded {created} knowledge documents (total: {len(SEED_DOCS)})"))
