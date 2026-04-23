-- ============================================================
-- MIGRATION 001: Add new columns to existing shared tables
-- Run this FIRST on the shared PostgreSQL database
-- All new columns are nullable — zero impact on existing data
-- ============================================================

-- ------------------------------------------------------------
-- 1. party_master — 13 new columns for Sales Manager
-- ------------------------------------------------------------
ALTER TABLE public.party_master
    ADD COLUMN IF NOT EXISTS priority              VARCHAR(20),
    ADD COLUMN IF NOT EXISTS interest_category     VARCHAR(100),
    ADD COLUMN IF NOT EXISTS area                  VARCHAR(100),
    ADD COLUMN IF NOT EXISTS state                 VARCHAR(100),
    ADD COLUMN IF NOT EXISTS gst_number            VARCHAR(20),
    ADD COLUMN IF NOT EXISTS assigned_manager_id   VARCHAR(20),
    ADD COLUMN IF NOT EXISTS first_activity_at     TIMESTAMP,
    ADD COLUMN IF NOT EXISTS last_activity_at      TIMESTAMP,
    ADD COLUMN IF NOT EXISTS converted_at          TIMESTAMP,
    ADD COLUMN IF NOT EXISTS converted_customer_id VARCHAR(20),
    ADD COLUMN IF NOT EXISTS converted_order_id    VARCHAR(20),
    ADD COLUMN IF NOT EXISTS lost_reason           TEXT,
    ADD COLUMN IF NOT EXISTS created_by            VARCHAR(100);

-- ------------------------------------------------------------
-- 2. sales_order — 6 new columns for Sales Manager
-- ------------------------------------------------------------
ALTER TABLE public.sales_order
    ADD COLUMN IF NOT EXISTS manager_id       VARCHAR(20),
    ADD COLUMN IF NOT EXISTS submitted_at     TIMESTAMP,
    ADD COLUMN IF NOT EXISTS approved_at      TIMESTAMP,
    ADD COLUMN IF NOT EXISTS rejected_at      TIMESTAMP,
    ADD COLUMN IF NOT EXISTS decided_by       VARCHAR(20),
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- ------------------------------------------------------------
-- 3. hunters — 2 new columns for Sales Manager
-- ------------------------------------------------------------
ALTER TABLE public.hunters
    ADD COLUMN IF NOT EXISTS primary_city        VARCHAR(100),
    ADD COLUMN IF NOT EXISTS availability_status VARCHAR(20);
