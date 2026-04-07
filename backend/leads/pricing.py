"""Pricing engine — adjusts AI estimate lines per business rules."""

import structlog
from decimal import Decimal

from common.enums import EstimateCategory
from leads.models import BudgetBandConfig, CityMultiplier

logger = structlog.get_logger(__name__)


def apply_pricing_engine(lead, raw_result: dict) -> dict:
    """
    Adjust raw AI estimate lines by:
    1. Apply city multiplier
    2. Normalize categories
    3. Clamp to budget band
    4. Enforce min spread (high >= low * 1.15)
    5. Enforce max line share (no line > 60% of total_high)
    Returns adjusted result dict with updated estimate.
    """
    result = raw_result.copy()
    estimate = result.get("estimate", {})
    lines = estimate.get("lines", [])

    # ── 1. City multiplier ──────────────────────────────────────────────
    multiplier = Decimal("1.0")
    if lead.city:
        try:
            cm = CityMultiplier.objects.get(city__iexact=lead.city)
            multiplier = Decimal(str(cm.multiplier))
        except CityMultiplier.DoesNotExist:
            pass

    # ── 2. Normalize categories + apply multiplier ──────────────────────
    for line in lines:
        cat = line.get("category", "other").lower()
        if cat not in EstimateCategory.ALLOWED:
            cat = "other"
        line["category"] = cat
        line["low"] = float(Decimal(str(line.get("low", 0))) * multiplier)
        line["high"] = float(Decimal(str(line.get("high", 0))) * multiplier)

    # ── 3. Compute totals ───────────────────────────────────────────────
    total_low = sum(Decimal(str(l["low"])) for l in lines)
    total_high = sum(Decimal(str(l["high"])) for l in lines)

    # ── 4. Enforce min spread (high >= low * 1.15) ──────────────────────
    min_spread = Decimal("1.15")
    if total_high < total_low * min_spread:
        scale = (total_low * min_spread) / total_high if total_high > 0 else Decimal("1")
        for line in lines:
            line["high"] = float(Decimal(str(line["high"])) * scale)
        total_high = total_low * min_spread

    # ── 5. Budget band clamping ─────────────────────────────────────────
    if lead.budget_band:
        try:
            band = BudgetBandConfig.objects.get(band_name=lead.budget_band)
            band_min = band.min_total
            band_max = band.max_total

            if total_low < band_min or total_high > band_max:
                # Proportional adjustment
                if total_high > 0:
                    ratio_low = band_min / total_low if total_low > 0 else Decimal("1")
                    ratio_high = band_max / total_high if total_high > 0 else Decimal("1")
                    ratio = min(ratio_low, ratio_high)

                    for line in lines:
                        line["low"] = float(max(Decimal(str(line["low"])) * ratio, Decimal("0")))
                        line["high"] = float(max(Decimal(str(line["high"])) * ratio, Decimal("0")))

                    total_low = sum(Decimal(str(l["low"])) for l in lines)
                    total_high = sum(Decimal(str(l["high"])) for l in lines)

                    # Final clamp
                    total_low = max(total_low, band_min)
                    total_high = min(total_high, band_max)
        except BudgetBandConfig.DoesNotExist:
            logger.warning("budget_band_not_configured", band=lead.budget_band)

    # ── 6. Max line share (no single line > 60% of total_high) ──────────
    max_share = Decimal("0.60")
    if total_high > 0:
        for line in lines:
            line_high = Decimal(str(line["high"]))
            cap = total_high * max_share
            if line_high > cap:
                reduction = line_high - cap
                line["high"] = float(cap)
                # Redistribute excess proportionally to other lines
                other_total = sum(Decimal(str(l["high"])) for l in lines if l is not line)
                if other_total > 0:
                    for other_line in lines:
                        if other_line is not line:
                            share = Decimal(str(other_line["high"])) / other_total
                            other_line["high"] = float(Decimal(str(other_line["high"])) + reduction * share)

    # ── Update totals ───────────────────────────────────────────────────
    total_low = float(sum(Decimal(str(l["low"])) for l in lines))
    total_high = float(sum(Decimal(str(l["high"])) for l in lines))

    estimate["low"] = total_low
    estimate["high"] = total_high
    estimate["lines"] = lines
    estimate["currency"] = "USD"
    result["estimate"] = estimate

    logger.info(
        "pricing_engine_applied",
        lead_id=lead.pk,
        city_multiplier=float(multiplier),
        total_low=total_low,
        total_high=total_high,
    )

    return result
