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
    ADD COLUMN IF NOT EXISTS manager_id       VARCHAR(50),
    ADD COLUMN IF NOT EXISTS submitted_at     TIMESTAMP,
    ADD COLUMN IF NOT EXISTS approved_at      TIMESTAMP,
    ADD COLUMN IF NOT EXISTS rejected_at      TIMESTAMP,
    ADD COLUMN IF NOT EXISTS decided_by       VARCHAR(100),
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE public.sales_order
    ALTER COLUMN so_id TYPE VARCHAR(50),
    ALTER COLUMN customer_id TYPE VARCHAR(50),
    ALTER COLUMN customer_id DROP NOT NULL,
    ALTER COLUMN order_date TYPE TIMESTAMP,
    ALTER COLUMN order_date DROP NOT NULL,
    ALTER COLUMN order_type TYPE VARCHAR(50),
    ALTER COLUMN total_amount TYPE NUMERIC,
    ALTER COLUMN status TYPE VARCHAR(50),
    ALTER COLUMN status DROP DEFAULT,
    ALTER COLUMN updated_at TYPE TIMESTAMP,
    ALTER COLUMN party_id TYPE VARCHAR(50),
    ALTER COLUMN hunter_id TYPE VARCHAR(50),
    ALTER COLUMN territory_id TYPE VARCHAR(50),
    ALTER COLUMN manager_id TYPE VARCHAR(50),
    ALTER COLUMN submitted_at TYPE TIMESTAMP,
    ALTER COLUMN approved_at TYPE TIMESTAMP,
    ALTER COLUMN rejected_at TYPE TIMESTAMP,
    ALTER COLUMN decided_by TYPE VARCHAR(100);

-- ------------------------------------------------------------
-- 3. sales_order_line - align order item metadata
-- ------------------------------------------------------------
ALTER TABLE public.sales_order_line
    ADD COLUMN IF NOT EXISTS vendor_assignment_method VARCHAR(50),
    ADD COLUMN IF NOT EXISTS discount_id INTEGER;

ALTER TABLE public.sales_order_line
    ALTER COLUMN sol_id TYPE VARCHAR(100),
    ALTER COLUMN so_id TYPE VARCHAR(50),
    ALTER COLUMN so_id DROP NOT NULL,
    ALTER COLUMN variant_sku TYPE VARCHAR(100),
    ALTER COLUMN variant_sku DROP NOT NULL,
    ALTER COLUMN product_id TYPE VARCHAR(50),
    ALTER COLUMN product_id DROP NOT NULL,
    ALTER COLUMN quantity DROP NOT NULL,
    ALTER COLUMN assign_vendor TYPE VARCHAR(50),
    ALTER COLUMN item_status TYPE VARCHAR(50),
    ALTER COLUMN item_status DROP DEFAULT,
    ALTER COLUMN item_status DROP NOT NULL,
    ALTER COLUMN vendor_assignment_method TYPE VARCHAR(50);

-- ------------------------------------------------------------
-- 4. sales_order_line_gold - align gold item metadata
-- ------------------------------------------------------------
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'sales_order_line_gold'
          AND column_name = 'gross_weight_per_unit'
    )
    AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'sales_order_line_gold'
          AND column_name = 'total_gold_weight_per_unit'
    ) THEN
        ALTER TABLE public.sales_order_line_gold
            RENAME COLUMN gross_weight_per_unit TO total_gold_weight_per_unit;
    END IF;
END $$;

ALTER TABLE public.sales_order_line_gold
    ADD COLUMN IF NOT EXISTS total_gold_weight_per_unit NUMERIC,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE public.sales_order_line_gold
    ALTER COLUMN sol_id TYPE VARCHAR(100),
    ALTER COLUMN gold_kt TYPE VARCHAR(20),
    ALTER COLUMN gold_colour TYPE VARCHAR(50),
    ALTER COLUMN gold_rate_per_gm TYPE NUMERIC,
    ALTER COLUMN gross_weight TYPE NUMERIC,
    ALTER COLUMN metal_weight_per_unit TYPE NUMERIC,
    ALTER COLUMN finding_per_unit TYPE NUMERIC,
    ALTER COLUMN total_gold_weight_per_unit TYPE NUMERIC,
    ALTER COLUMN gold_amount_per_unit TYPE NUMERIC,
    ALTER COLUMN updated_at TYPE TIMESTAMP,
    ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;

-- ------------------------------------------------------------
-- 5. sales_order_line_diamond - align diamond item metadata
-- ------------------------------------------------------------
ALTER TABLE public.sales_order_line_diamond
    ADD COLUMN IF NOT EXISTS diamond_id INTEGER,
    ADD COLUMN IF NOT EXISTS size_mm NUMERIC,
    ADD COLUMN IF NOT EXISTS shape VARCHAR(50),
    ADD COLUMN IF NOT EXISTS quality VARCHAR(50),
    ADD COLUMN IF NOT EXISTS pointer NUMERIC,
    ADD COLUMN IF NOT EXISTS pieces_per_unit INTEGER,
    ADD COLUMN IF NOT EXISTS carats_per_unit NUMERIC,
    ADD COLUMN IF NOT EXISTS rate_per_carat NUMERIC,
    ADD COLUMN IF NOT EXISTS diamond_amount_per_unit NUMERIC,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE public.sales_order_line_diamond
    ALTER COLUMN sol_id TYPE VARCHAR(100),
    ALTER COLUMN diamond_id TYPE INTEGER,
    ALTER COLUMN size_mm TYPE NUMERIC,
    ALTER COLUMN shape TYPE VARCHAR(50),
    ALTER COLUMN quality TYPE VARCHAR(50),
    ALTER COLUMN pointer TYPE NUMERIC,
    ALTER COLUMN pieces_per_unit TYPE INTEGER,
    ALTER COLUMN carats_per_unit TYPE NUMERIC,
    ALTER COLUMN rate_per_carat TYPE NUMERIC,
    ALTER COLUMN diamond_amount_per_unit TYPE NUMERIC,
    ALTER COLUMN updated_at TYPE TIMESTAMP,
    ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;

-- ------------------------------------------------------------
-- 6. product_master - align product catalog metadata
-- ------------------------------------------------------------
ALTER TABLE public.product_master
    ADD COLUMN IF NOT EXISTS last_update_date DATE,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE public.product_master
    ALTER COLUMN product_id TYPE VARCHAR(30),
    ALTER COLUMN design_code TYPE VARCHAR(50),
    ALTER COLUMN design_code SET NOT NULL,
    ALTER COLUMN product_name TYPE VARCHAR(200),
    ALTER COLUMN product_name SET NOT NULL,
    ALTER COLUMN category TYPE VARCHAR(50),
    ALTER COLUMN occasion TYPE VARCHAR(50),
    ALTER COLUMN gender TYPE VARCHAR(20),
    ALTER COLUMN is_active TYPE BOOLEAN,
    ALTER COLUMN is_active DROP NOT NULL,
    ALTER COLUMN is_active SET DEFAULT true,
    ALTER COLUMN image_url TYPE TEXT,
    ALTER COLUMN status TYPE VARCHAR(20),
    ALTER COLUMN status SET DEFAULT 'ACTIVE',
    ALTER COLUMN last_update_date TYPE DATE,
    ALTER COLUMN created_at TYPE TIMESTAMP,
    ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP,
    ALTER COLUMN updated_at TYPE TIMESTAMP,
    ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;

-- ------------------------------------------------------------
-- 7. hunters - 2 new columns for Sales Manager
-- ------------------------------------------------------------
ALTER TABLE public.hunters
    ADD COLUMN IF NOT EXISTS primary_city        VARCHAR(100),
    ADD COLUMN IF NOT EXISTS availability_status VARCHAR(20);

-- ------------------------------------------------------------
-- 8. territories - align territory master metadata
-- ------------------------------------------------------------
ALTER TABLE public.territories
    ALTER COLUMN territory_id TYPE VARCHAR(20),
    ALTER COLUMN name TYPE VARCHAR(100),
    ALTER COLUMN name SET NOT NULL,
    ALTER COLUMN city TYPE VARCHAR(50),
    ALTER COLUMN region TYPE VARCHAR(50),
    ALTER COLUMN manager_id TYPE VARCHAR(20),
    ALTER COLUMN primary_hunter TYPE VARCHAR(20),
    ALTER COLUMN secondary_hunter TYPE VARCHAR(20),
    ALTER COLUMN total_stores TYPE INTEGER,
    ALTER COLUMN status TYPE VARCHAR(20),
    ALTER COLUMN created_at TYPE TIMESTAMP,
    ALTER COLUMN updated_at TYPE TIMESTAMP;
