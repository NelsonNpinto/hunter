import os
from dataclasses import dataclass, field
from dotenv import load_dotenv

load_dotenv()


def get_required_env(key: str) -> str:
    """Get required environment variable or raise error if missing"""
    value = os.getenv(key)
    if value is None:
        raise ValueError(f"Required environment variable '{key}' is not set")
    return value


@dataclass
class Settings:
    database_url: str = field(
        default_factory=lambda: f"postgresql://{get_required_env('DB_USER')}:{get_required_env('DB_PASSWORD')}@{get_required_env('DB_HOST')}:{get_required_env('DB_PORT')}/{get_required_env('DB_NAME')}"
    )
    db_schema: str = field(
        default_factory=lambda: os.getenv("DB_SCHEMA", "public")
    )
    jwt_secret_key: str = field(
        default_factory=lambda: get_required_env("JWT_SECRET_KEY")
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: str = field(
        default_factory=lambda: get_required_env("CORS_ORIGINS")
    )
    resend_api_key: str = field(
        default_factory=lambda: os.getenv("RESEND_API_KEY", "")
    )
    notification_from_email: str = field(
        default_factory=lambda: os.getenv("NOTIFICATION_FROM_EMAIL", "notifications@yourdomain.com")
    )
    notification_from_name: str = field(
        default_factory=lambda: os.getenv("NOTIFICATION_FROM_NAME", "Sales Manager")
    )


settings = Settings()
