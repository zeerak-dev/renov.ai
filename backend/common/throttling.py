"""Custom throttling classes for rate limiting."""

from rest_framework.throttling import AnonRateThrottle


class QuoteGenerationHourlyThrottle(AnonRateThrottle):
    """Limit quote generation to 2 per hour per IP."""

    scope = "quote_generation_hourly"
    rate = "2/hour"


class QuoteGenerationDailyThrottle(AnonRateThrottle):
    """Limit quote generation to 5 per day per IP."""

    scope = "quote_generation_daily"
    rate = "5/day"


class ChatThrottle(AnonRateThrottle):
    """Limit chat to 50 per day per IP."""

    scope = "chat_daily"
    rate = "50/day"
