import uuid
import time


def generate_id(prefix: str = "") -> str:
    """Generate a unique ID with an optional prefix."""
    ts = int(time.time() * 1000)
    uid = uuid.uuid4().hex[:6].upper()
    return f"{prefix}{ts}{uid}" if prefix else f"{ts}{uid}"
