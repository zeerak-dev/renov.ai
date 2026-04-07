"""Knowledge base indexing — chunking + embedding."""

import structlog
from openai import OpenAI

from config import settings
from schemas import ReindexRequest, ReindexResponse

logger = structlog.get_logger(__name__)


def get_embedding_client() -> OpenAI:
    return OpenAI(
        base_url=settings.provider_base_url,
        api_key=settings.provider_api_key,
    )


def chunk_text(text: str, chunk_size: int = None, overlap: int = None) -> list[str]:
    """Split text into overlapping chunks by approximate token count (~4 chars/token)."""
    chunk_size = chunk_size or settings.chunk_size
    overlap = overlap or settings.chunk_overlap

    # Approximate tokens as chars / 4
    char_chunk = chunk_size * 4
    char_overlap = overlap * 4

    chunks = []
    start = 0
    while start < len(text):
        end = start + char_chunk
        chunk = text[start:end]
        if chunk.strip():
            chunks.append(chunk.strip())
        start = end - char_overlap
        if start >= len(text):
            break

    return chunks


def embed_texts(texts: list[str]) -> list[list[float]]:
    """Get embeddings for a list of texts."""
    if not texts:
        return []

    client = get_embedding_client()
    response = client.embeddings.create(
        model=settings.embedding_model,
        input=texts,
    )
    return [item.embedding for item in response.data]


def reindex_knowledge_base(request: ReindexRequest) -> ReindexResponse:
    """Chunk and embed all documents."""
    total_chunks = 0

    for doc in request.documents:
        chunks = chunk_text(doc.content)
        if chunks:
            embeddings = embed_texts(chunks)
            total_chunks += len(chunks)
            logger.info(
                "document_indexed",
                doc_id=doc.id,
                title=doc.title,
                chunks=len(chunks),
            )

    result = ReindexResponse(
        indexed_docs=len(request.documents),
        indexed_chunks=total_chunks,
    )

    logger.info(
        "kb_reindex_complete",
        indexed_docs=result.indexed_docs,
        indexed_chunks=result.indexed_chunks,
    )

    return result
