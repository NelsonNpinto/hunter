-- ============================================================
-- MIGRATION 003: Create notifications table
-- Matches notifications_hunter.xlsx seed structure
-- ============================================================

CREATE TABLE IF NOT EXISTS public.notifications (
    notification_id    VARCHAR(20)   PRIMARY KEY,
    notification_type  VARCHAR(100)  NOT NULL,
    sender_id          VARCHAR(20),
    recipient_id       VARCHAR(20)   NOT NULL,
    entity_type        VARCHAR(50),
    entity_id          VARCHAR(50),
    title              VARCHAR(255)  NOT NULL,
    message            TEXT          NOT NULL,
    channel            VARCHAR(20)   DEFAULT 'IN_APP',
    severity           VARCHAR(20)   DEFAULT 'INFO',
    status             VARCHAR(20)   DEFAULT 'UNREAD',
    sent_at            TIMESTAMP,
    delivered_at       TIMESTAMP,
    read_at            TIMESTAMP,
    dismissed_at       TIMESTAMP,
    action_url         VARCHAR(500),
    exception_status   VARCHAR(20),
    snoozed_until      TIMESTAMP,
    resolved_at        TIMESTAMP,
    resolved_by        VARCHAR(20),
    escalated_to       VARCHAR(20),
    resolution_note    TEXT,
    created_at         TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_id
    ON public.notifications (recipient_id);

CREATE INDEX IF NOT EXISTS idx_notifications_status
    ON public.notifications (status);

CREATE INDEX IF NOT EXISTS idx_notifications_entity
    ON public.notifications (entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at
    ON public.notifications (created_at DESC);
