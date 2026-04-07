"""S3 utility functions for presigned URLs and object management."""

import uuid

import boto3
import structlog
from django.conf import settings

logger = structlog.get_logger(__name__)


def get_s3_client():
    """Create an S3 client using configured credentials."""
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
        region_name=settings.S3_REGION,
    )


def generate_presigned_upload(lead_id: int, filename: str, content_type: str) -> dict:
    """Generate a presigned URL for direct client-side upload to S3."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "jpg"
    key = f"uploads/{lead_id}/{uuid.uuid4().hex}.{ext}"

    client = get_s3_client()
    presigned = client.generate_presigned_post(
        Bucket=settings.S3_BUCKET,
        Key=key,
        Fields={"Content-Type": content_type},
        Conditions=[
            {"Content-Type": content_type},
            ["content-length-range", 1, settings.UPLOAD_MAX_FILE_SIZE_MB * 1024 * 1024],
        ],
        ExpiresIn=600,  # 10 minutes
    )

    # Replace internal Docker hostname with localhost for browser access
    public_url = presigned["url"].replace("minio:9000", "localhost:9000")

    logger.info("presigned_upload_generated", lead_id=lead_id, key=key)
    return {
        "key": key,
        "url": public_url,
        "fields": presigned["fields"],
    }


def generate_presigned_download(key: str, expires: int = 3600) -> str:
    """Generate a presigned download URL."""
    client = get_s3_client()
    url = client.generate_presigned_url(
        "get_object",
        Params={"Bucket": settings.S3_BUCKET, "Key": key},
        ExpiresIn=expires,
    )
    return url.replace("minio:9000", "localhost:9000")


def delete_s3_object(key: str):
    """Delete an object from S3."""
    client = get_s3_client()
    client.delete_object(Bucket=settings.S3_BUCKET, Key=key)
    logger.info("s3_object_deleted", key=key)


def upload_file_to_s3(key: str, file_obj, content_type: str = "application/pdf"):
    """Upload a file object to S3."""
    client = get_s3_client()
    client.put_object(
        Bucket=settings.S3_BUCKET,
        Key=key,
        Body=file_obj,
        ContentType=content_type,
    )
    logger.info("s3_file_uploaded", key=key)
    return key
