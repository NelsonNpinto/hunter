-- ============================================================
-- MIGRATION 002: Create new Sales Manager tables in public schema
-- Run AFTER 001_alter_existing_tables.sql
-- ============================================================

-- ------------------------------------------------------------
-- 1. party_stage_history
--    Append-only log of every stage transition for a party
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.party_stage_history (
    id              BIGSERIAL       PRIMARY KEY,
    party_id        VARCHAR(20)     NOT NULL,
    from_stage      VARCHAR(50),
    to_stage        VARCHAR(50)     NOT NULL,
    changed_by      VARCHAR(20),
    changed_by_role VARCHAR(50),
    transitioned_at TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- 2. order_approvals
--    Immutable record of every approval action on an order
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_approvals (
    id              BIGSERIAL       PRIMARY KEY,
    so_id           VARCHAR(20)     NOT NULL,
    approval_type   VARCHAR(50),
    action          VARCHAR(50),
    requested_by    VARCHAR(20),
    approver_id     VARCHAR(20),
    order_total     NUMERIC(14,2),
    max_discount_pct NUMERIC(6,2),
    approver_limit  NUMERIC(14,2),
    decision_reason TEXT,
    remarks         TEXT,
    decided_at      TIMESTAMP,
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- 3. discount_rules
--    Global and scoped discount policy configuration
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.discount_rules (
    id                      BIGSERIAL       PRIMARY KEY,
    rule_name               VARCHAR(100)    NOT NULL,
    scope_type              VARCHAR(50),
    scope_reference_id      VARCHAR(20),
    max_discount_pct        NUMERIC(6,2),
    approval_threshold_pct  NUMERIC(6,2),
    min_margin_pct          NUMERIC(6,2),
    effective_from          DATE,
    effective_to            DATE,
    priority                INTEGER,
    created_by              VARCHAR(20),
    status                  VARCHAR(20)     DEFAULT 'ACTIVE',
    created_at              TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- 4. discount_exceptions
--    Per-order-line discount override requests
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.discount_exceptions (
    id                      BIGSERIAL       PRIMARY KEY,
    so_id                   VARCHAR(20)     NOT NULL,
    sol_id                  VARCHAR(30),
    rule_id                 BIGINT,
    standard_price          NUMERIC(14,2),
    requested_price         NUMERIC(14,2),
    requested_discount_pct  NUMERIC(6,2),
    allowed_discount_pct    NUMERIC(6,2),
    variance_pct            NUMERIC(6,2),
    requested_by            VARCHAR(20),
    reason                  TEXT,
    customer_context        TEXT,
    status                  VARCHAR(20)     DEFAULT 'PENDING',
    decided_by              VARCHAR(20),
    approved_discount_pct   NUMERIC(6,2),
    decision_remarks        TEXT,
    decided_at              TIMESTAMP,
    created_at              TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- 5. activity_log
--    Full audit trail — every create, update, assign, approve
--    Append-only, never updated or deleted
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_log (
    id                  BIGSERIAL       PRIMARY KEY,
    entity_type         VARCHAR(50)     NOT NULL,
    entity_id           VARCHAR(50)     NOT NULL,
    action              VARCHAR(100)    NOT NULL,
    actor_id            VARCHAR(20),
    actor_role          VARCHAR(50),
    actor_name          VARCHAR(100),
    old_value           TEXT,
    new_value           TEXT,
    field_changed       VARCHAR(100),
    note                TEXT,
    related_entity_type VARCHAR(50),
    related_entity_id   VARCHAR(50),
    timestamp           TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- 6. manager_notes
--    Free-text annotations by managers on parties/orders/hunters
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.manager_notes (
    id              BIGSERIAL       PRIMARY KEY,
    entity_type     VARCHAR(50)     NOT NULL,
    entity_id       VARCHAR(50)     NOT NULL,
    note_type       VARCHAR(50),
    note_text       TEXT            NOT NULL,
    is_private      BOOLEAN         DEFAULT FALSE,
    created_by      VARCHAR(20),
    created_by_name VARCHAR(100),
    created_at      TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------
-- Indexes for common query patterns
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_party_stage_history_party_id   ON public.party_stage_history (party_id);
CREATE INDEX IF NOT EXISTS idx_order_approvals_so_id          ON public.order_approvals (so_id);
CREATE INDEX IF NOT EXISTS idx_discount_exceptions_so_id      ON public.discount_exceptions (so_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_entity            ON public.activity_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_actor             ON public.activity_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_manager_notes_entity           ON public.manager_notes (entity_type, entity_id);
