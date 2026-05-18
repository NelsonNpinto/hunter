import os
from dataclasses import dataclass, field
from dotenv import load_dotenv

load_dotenv()

@dataclass
class Settings:
    database_url: str = field(
        default_factory=lambda: os.getenv(
            "DATABASE_URL",
            f"postgresql://{os.getenv('DB_USER', '')}:{os.getenv('DB_PASSWORD', '')}@{os.getenv('DB_HOST', '')}:{os.getenv('DB_PORT', '5432')}/{os.getenv('DB_NAME', '')}"
        )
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
