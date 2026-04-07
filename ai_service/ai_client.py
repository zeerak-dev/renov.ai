"""AI client — generates quotes and chat responses via OpenAI-compatible API."""

import json

import structlog
from openai import OpenAI

from config import settings
from prompts import CHAT_SYSTEM_PROMPT, QUOTE_SYSTEM_PROMPT, build_quote_user_prompt
from schemas import ChatRequest, ChatResponse, QuoteRequest, QuoteResult

logger = structlog.get_logger(__name__)


def _get_client() -> OpenAI:
    return OpenAI(
        base_url=settings.provider_base_url,
        api_key=settings.provider_api_key,
    )


def generate_quote(request: QuoteRequest) -> dict:
    """
    Build a vision prompt from images + project details, call the LLM,
    validate the response against QuoteResult schema, and return the dict.
    """
    client = _get_client()

    # Build messages with image content
    user_prompt = build_quote_user_prompt(request)

    # Construct vision message content blocks
    content_blocks: list[dict] = []

    # Add image URLs as image_url blocks
    for url in request.image_urls:
        content_blocks.append(
            {"type": "image_url", "image_url": {"url": url, "detail": "high"}}
        )

    # Add text prompt
    content_blocks.append({"type": "text", "text": user_prompt})

    messages = [
        {"role": "system", "content": QUOTE_SYSTEM_PROMPT},
        {"role": "user", "content": content_blocks},
    ]

    logger.info(
        "quote_llm_request",
        lead_id=request.lead_id,
        model=settings.vision_model,
        image_count=len(request.image_urls),
    )

    response = client.chat.completions.create(
        model=settings.vision_model,
        messages=messages,
        temperature=settings.llm_temperature,
        max_tokens=4096,
        response_format={"type": "json_object"},
    )

    raw_text = response.choices[0].message.content or "{}"
    raw_json = json.loads(raw_text)

    # Validate against Pydantic schema
    validated = QuoteResult.model_validate(raw_json)
    result = validated.model_dump()

    # Attach provider metadata
    result["_meta"] = {
        "model": response.model,
        "total_tokens": response.usage.total_tokens if response.usage else 0,
        "prompt_tokens": response.usage.prompt_tokens if response.usage else 0,
        "completion_tokens": response.usage.completion_tokens if response.usage else 0,
    }

    logger.info(
        "quote_llm_response",
        lead_id=request.lead_id,
        model=response.model,
        tokens=response.usage.total_tokens if response.usage else 0,
    )

    return result


def generate_chat_response(request: ChatRequest) -> ChatResponse:
    """
    Generate a chat response using the LLM with optional RAG context.
    """
    client = _get_client()

    messages = [
        {"role": "system", "content": CHAT_SYSTEM_PROMPT},
        {"role": "user", "content": request.message},
    ]

    logger.info(
        "chat_llm_request",
        session_id=request.session_id,
        model=settings.llm_model,
    )

    response = client.chat.completions.create(
        model=settings.llm_model,
        messages=messages,
        temperature=settings.llm_temperature,
        max_tokens=1024,
        response_format={"type": "json_object"},
    )

    raw_text = response.choices[0].message.content or "{}"
    raw_json = json.loads(raw_text)

    # Validate against Pydantic schema
    result = ChatResponse.model_validate(raw_json)

    logger.info(
        "chat_llm_response",
        session_id=request.session_id,
        intent=result.intent,
    )

    return result
