-- Run this SQL to add latitude/longitude columns for the map feature.
-- These are idempotent (IF NOT EXISTS) — safe to re-run.

ALTER TABLE sales_mgr.territories   ADD COLUMN IF NOT EXISTS latitude  DOUBLE PRECISION;
ALTER TABLE sales_mgr.territories   ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE sales_mgr.customer_master ADD COLUMN IF NOT EXISTS latitude  DOUBLE PRECISION;
ALTER TABLE sales_mgr.customer_master ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

ALTER TABLE sales_mgr.party_master    ADD COLUMN IF NOT EXISTS latitude  DOUBLE PRECISION;
ALTER TABLE sales_mgr.party_master    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
