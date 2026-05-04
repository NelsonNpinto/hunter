import os
from dataclasses import dataclass, field
from dotenv import load_dotenv

load_dotenv()

_DEFAULT_DB = "postgresql://postgres:Shrey0702@database-1.clsc2mcoudv1.ap-south-1.rds.amazonaws.com:5432/V1_inventory_management"


@dataclass
class Settings:
    database_url: str = f"postgresql://{os.getenv('DB_USER')}:{os.getenv('DB_PASSWORD')}@{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/{os.getenv('DB_NAME')}"
    db_schema: str = field(
        default_factory=lambda: os.getenv("DB_SCHEMA", "public")
    )
    jwt_secret_key: str = field(
        default_factory=lambda: os.getenv("JWT_SECRET_KEY", "change_me")
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: str = field(
        default_factory=lambda: os.getenv(
            "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173"
        )
    )


settings = Settings()
