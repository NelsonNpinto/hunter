from datetime import datetime, timedelta
from typing import Optional

from .config import settings


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Placeholder — install python-jose and implement JWT signing when auth is added."""
    raise NotImplementedError("JWT auth not yet implemented. Install python-jose to enable.")


def decode_token(token: str) -> dict:
    """Placeholder — install python-jose and implement JWT decoding when auth is added."""
    raise NotImplementedError("JWT auth not yet implemented. Install python-jose to enable.")
