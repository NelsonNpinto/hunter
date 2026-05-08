from __future__ import annotations

from datetime import datetime
from pathlib import Path

from openpyxl import load_workbook
from sqlalchemy import text

from app.stakc_loic_manager.core.database import engine


WORKBOOK_PATH = Path(__file__).resolve().parents[1] / "notifications_hunter.xlsx"
MIGRATION_PATH = Path(__file__).resolve().parents[1] / "migrations" / "003_create_notifications.sql"

DATETIME_COLUMNS = {
    "sent_at",
    "delivered_at",
    "read_at",
    "dismissed_at",
    "snoozed_until",
    "resolved_at",
    "created_at",
}


def parse_datetime(value):
    if value in (None, "", " "):
        return None
    if isinstance(value, datetime):
        return value
    return datetime.fromisoformat(str(value).strip())


def normalize(value):
    if value in ("", " "):
        return None
    return value


def load_rows():
    wb = load_workbook(WORKBOOK_PATH, data_only=True)
    ws = wb["notifications"]
    rows = list(ws.iter_rows(values_only=True))
    headers = [str(h).strip() for h in rows[0]]
    data = []
    for row in rows[1:]:
        item = {}
        for key, value in zip(headers, row):
            if key in DATETIME_COLUMNS:
                item[key] = parse_datetime(value)
            else:
                item[key] = normalize(value)
        data.append(item)
    return data


def ensure_table(conn):
    conn.execute(text(MIGRATION_PATH.read_text(encoding="utf-8")))


def upsert_rows(conn, rows):
    stmt = text(
        """
        INSERT INTO public.notifications (
            notification_id, notification_type, sender_id, recipient_id, entity_type, entity_id,
            title, message, channel, severity, status, sent_at, delivered_at, read_at,
            dismissed_at, action_url, exception_status, snoozed_until, resolved_at,
            resolved_by, escalated_to, resolution_note, created_at
        ) VALUES (
            :notification_id, :notification_type, :sender_id, :recipient_id, :entity_type, :entity_id,
            :title, :message, :channel, :severity, :status, :sent_at, :delivered_at, :read_at,
            :dismissed_at, :action_url, :exception_status, :snoozed_until, :resolved_at,
            :resolved_by, :escalated_to, :resolution_note, :created_at
        )
        ON CONFLICT (notification_id) DO UPDATE SET
            notification_type = EXCLUDED.notification_type,
            sender_id = EXCLUDED.sender_id,
            recipient_id = EXCLUDED.recipient_id,
            entity_type = EXCLUDED.entity_type,
            entity_id = EXCLUDED.entity_id,
            title = EXCLUDED.title,
            message = EXCLUDED.message,
            channel = EXCLUDED.channel,
            severity = EXCLUDED.severity,
            status = EXCLUDED.status,
            sent_at = EXCLUDED.sent_at,
            delivered_at = EXCLUDED.delivered_at,
            read_at = EXCLUDED.read_at,
            dismissed_at = EXCLUDED.dismissed_at,
            action_url = EXCLUDED.action_url,
            exception_status = EXCLUDED.exception_status,
            snoozed_until = EXCLUDED.snoozed_until,
            resolved_at = EXCLUDED.resolved_at,
            resolved_by = EXCLUDED.resolved_by,
            escalated_to = EXCLUDED.escalated_to,
            resolution_note = EXCLUDED.resolution_note,
            created_at = EXCLUDED.created_at
        """
    )
    conn.execute(stmt, rows)


def main():
    rows = load_rows()
    with engine.begin() as conn:
        ensure_table(conn)
        upsert_rows(conn, rows)
    print(f"Imported {len(rows)} notifications from {WORKBOOK_PATH.name}")


if __name__ == "__main__":
    main()
