"""Tests for the pricing engine."""

from decimal import Decimal

import pytest
from django.test import TestCase

from leads.models import BudgetBandConfig, CityMultiplier, Lead
from leads.pricing import apply_pricing_engine


class PricingEngineTests(TestCase):
    """Test pricing engine adjustments."""

    def setUp(self):
        self.lead = Lead.objects.create(
            project_type="kitchen",
            city="New York",
            budget_band="standard",
            style="modern",
            condition="average",
        )
        CityMultiplier.objects.create(city="New York", multiplier=1.3)
        BudgetBandConfig.objects.create(band_name="standard", min_total=15000, max_total=40000)

    def _raw_result(self, lines=None):
        if lines is None:
            lines = [
                {"category": "labor", "name": "Demolition", "low": 2000, "high": 3000, "notes": ""},
                {"category": "materials", "name": "Cabinets", "low": 5000, "high": 7000, "notes": ""},
                {"category": "plumbing", "name": "Plumbing work", "low": 1500, "high": 2500, "notes": ""},
                {"category": "electrical", "name": "Electrical", "low": 1000, "high": 1800, "notes": ""},
                {"category": "flooring", "name": "Tile flooring", "low": 2000, "high": 3000, "notes": ""},
            ]
        return {
            "schema_version": "1.0",
            "estimate": {
                "currency": "USD",
                "low": sum(l["low"] for l in lines),
                "high": sum(l["high"] for l in lines),
                "lines": lines,
            },
        }

    def test_city_multiplier_applied(self):
        result = apply_pricing_engine(self.lead, self._raw_result())
        lines = result["estimate"]["lines"]
        # First line: labor was 2000 low, with 1.3x -> 2600
        assert lines[0]["low"] == pytest.approx(2600, rel=0.01)

    def test_unknown_city_uses_default_multiplier(self):
        self.lead.city = "Unknown City"
        result = apply_pricing_engine(self.lead, self._raw_result())
        lines = result["estimate"]["lines"]
        # No multiplier found, should use 1.0
        assert lines[0]["low"] == pytest.approx(2000, rel=0.01)

    def test_invalid_category_normalized_to_other(self):
        raw = self._raw_result([
            {"category": "INVALID_CAT", "name": "Something", "low": 1000, "high": 2000, "notes": ""},
        ])
        result = apply_pricing_engine(self.lead, raw)
        assert result["estimate"]["lines"][0]["category"] == "other"

    def test_min_spread_enforced(self):
        """high >= low * 1.15"""
        raw = self._raw_result([
            {"category": "labor", "name": "Work", "low": 10000, "high": 10500, "notes": ""},
        ])
        self.lead.city = "NoCity"
        result = apply_pricing_engine(self.lead, raw)
        total_low = result["estimate"]["low"]
        total_high = result["estimate"]["high"]
        assert total_high >= total_low * 1.15

    def test_max_line_share_capped(self):
        """No single line > 60% of total_high."""
        raw = self._raw_result([
            {"category": "labor", "name": "Big item", "low": 20000, "high": 30000, "notes": ""},
            {"category": "materials", "name": "Small item", "low": 1000, "high": 1500, "notes": ""},
        ])
        self.lead.city = "NoCity"
        self.lead.budget_band = ""
        result = apply_pricing_engine(self.lead, raw)
        total_high = result["estimate"]["high"]
        for line in result["estimate"]["lines"]:
            assert line["high"] <= total_high * 0.60 + 1  # small tolerance

    def test_currency_always_usd(self):
        result = apply_pricing_engine(self.lead, self._raw_result())
        assert result["estimate"]["currency"] == "USD"


class LeadStatusTransitionTests(TestCase):
    """Test lead status transitions."""

    def test_default_status_is_new(self):
        lead = Lead.objects.create(project_type="kitchen")
        assert lead.status == "new"

    def test_all_statuses_valid(self):
        from common.enums import LeadStatus

        lead = Lead.objects.create(project_type="kitchen")
        for status_val, _ in LeadStatus.CHOICES:
            lead.status = status_val
            lead.save()
            lead.refresh_from_db()
            assert lead.status == status_val
