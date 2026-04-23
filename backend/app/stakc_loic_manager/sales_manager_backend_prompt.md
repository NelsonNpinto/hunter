# Agent Prompt: Build Complete Sales Manager Backend (FastAPI)

## Context

You are building the backend for a **Sales Manager web application** for a B2B gold & diamond jewellery supplier. The app lets Sales Managers supervise Sales Hunters who visit jewellery retail stores, manage leads, review and approve orders, manage territories, and track performance.

### What Already Exists

**Backend structure** — work ONLY inside `backend/app/stakc_loic_manager/`:

```
backend/app/stakc_loic_manager/
├── __init__.py
├── main.py                 ← FastAPI sub-app (already mounted)
├── api/
│   ├── __init__.py
│   └── v1/
│       ├── __init__.py
│       ├── auth.py         ← Authentication endpoints (DONE)
│       └── routers.py      ← Router registry (add new routers here)
├── core/
│   ├── __init__.py
│   ├── config.py           ← Settings, env vars
│   ├── database.py         ← DB connection, get_db()
│   └── security.py         ← JWT, password hashing
├── models/
│   ├── __init__.py
│   └── users.py            ← User SQLAlchemy model (DONE)
└── schemas/
    ├── __init__.py
    ├── auth_schema.py       ← Auth Pydantic schemas (DONE)
    ├── role_schemas.py
    └── user_schemas.py
```

**Database** — PostgreSQL, schema `sales_mgr`. All tables already exist. The connection is configured in `core/database.py`. All SQLAlchemy models must use `__table_args__ = {"schema": "sales_mgr"}`.

**Auth** — JWT-based authentication is already implemented. Use the existing `get_current_user` dependency to protect endpoints. The logged-in user has `user_id`, `user_role` (MANAGER/HUNTER/ADMIN), `linked_entity_id` (maps to `hunter_id` or `manager_id`).

### Important Rules

- **DO NOT** modify any files outside `backend/app/stakc_loic_manager/`
- **DO NOT** recreate or migrate database tables — they already exist
- **DO NOT** modify `auth.py`, `security.py`, `config.py`, or `database.py` unless absolutely necessary
- **ALL** SQLAlchemy models must set `schema = "sales_mgr"` in `__table_args__`
- **ALL** monetary values are in ₹ (INR)
- Follow the existing code patterns, naming conventions, and import style from `auth.py` and `users.py`

---

## Build in 5 steps. Complete each fully before moving to the next.

---

### STEP 1: SQLAlchemy Models for All Required Tables

Create model files in `models/`. Follow the same pattern as `models/users.py`.

#### File: `models/party.py`

```python
# Model for: party_master
# Key columns: party_id (PK), party_code, party_name, party_type, customer_type,
#   contact_person, phone, city, territory_id, assigned_hunter_id, source, stage,
#   credit_limit, status, priority, interest_category, email, address, area, state,
#   gst_number, assigned_manager_id, first_activity_at, last_activity_at,
#   converted_at, converted_customer_id, converted_order_id, lost_reason, created_by,
#   created_at, updated_at
```

#### File: `models/hunter.py`

```python
# Model for: hunters
# Key columns: hunter_id (PK), name, manager_id, region, specialization, capacity,
#   cur_leads, load_pct, phone, email, join_date, status (BOOLEAN),
#   primary_city, current_lead_count, current_order_count, availability_status,
#   created_at, updated_at
```

#### File: `models/territory.py`

```python
# Model for: territories
# Key columns: territory_id (PK), name, city, region, manager_id, primary_hunter,
#   secondary_hunter, total_stores, status, customer_count, active_lead_count,
#   created_at, updated_at
```

#### File: `models/sales_order.py`

```python
# Models for: sales_order, sales_order_line, sales_order_line_gold,
#   sales_order_line_diamond, sales_order_line_pricing, sales_order_payments
#
# sales_order key columns: so_id (PK), order_date, customer_id, order_type, status,
#   total_amount, hunter_id, manager_id, territory_id, party_id, submitted_at,
#   approved_at, rejected_at, decided_by, rejection_reason, updated_at
#
# sales_order_line: sol_id (PK), so_id, variant_sku, product_id, quantity,
#   assign_vendor, item_status
#
# sales_order_line_gold: sol_id (PK), gold_kt, gold_rate_per_gm,
#   metal_weight_per_unit, finding_per_unit, gross_weight_per_unit,
#   gold_amount_per_unit, gold_colour, gross_weight
#
# sales_order_line_diamond: (sol_id, diamond_line_no) composite PK,
#   pieces_per_unit, carats_per_unit, diamond_amount_per_unit, diamond_id,
#   pointer, rate_per_carat, shape, quality, size_mm
#
# sales_order_line_pricing: sol_id (PK), variant_sku, product_id, quantity,
#   gold_amount_per_unit, making_charges_per_unit, diamond_amount_per_unit,
#   base_price_per_unit, margin_pct, final_amount, line_total, selling_price_per_unit
#
# sales_order_payments: so_id (PK), payment_status, payment_paid_amount,
#   payment_due_amount, payment_method, credit_days, credit_due_date
```

#### File: `models/product.py`

```python
# Models for: product_master, product_variant, product_stone_detail
#
# product_master: product_id (PK), design_code, product_name, category, occasion,
#   gender, is_active, image_url, status
#
# product_variant: variant_sku (PK), product_id, product_description, karat,
#   metal_type, gross_weight_gm, metal_weight_gm, finding_weight_gm,
#   gold_rate_per_gm, gold_amount, diamond_quality, total_carats, diamond_amount,
#   certification, making_charges, base_price, selling_price, product_type, labour_charge
#
# product_stone_detail: stone_detail_id (PK), product_id, stone_type, pieces,
#   stone_shape, carats_total, pointer_ct_pc, size_mm, clarity, color, cut,
#   quality_label, quality_id, setting_type, rate_per_carat, diamond_amount
```

#### File: `models/manager.py`

```python
# Model for: managers
# Key columns: manager_id (PK), manager_name, region, approval_limit,
#   discount_cap_pct, phone, email, status (BOOLEAN)
```

#### File: `models/customer.py`

```python
# Model for: customer_master
# Key columns: customer_id (PK), customer_code, customer_name, customer_type,
#   price_tier, margin_pct, contact_person, phone, email, city, gst_number,
#   credit_limit, credit_days, outstanding_balance, status, party_id, party_type,
#   territory_id, assigned_hunter_id, source, stage, manual_override
```

#### File: `models/assignment.py`

```python
# Model for: party_assignment
# Key columns: assignment_id (PK, VARCHAR), party_id, hunter_id, manager_id,
#   territory_id, role_type, assigned_from, assigned_to (DATE),
#   is_current (VARCHAR(3)), reason, reassigned_by, created_at, updated_at
```

#### File: `models/visit.py`

```python
# Model for: visit_log
# Key columns: visit_id (PK), visit_date, hunter_id, party_id, territory_id,
#   visit_type, checkin_time (VARCHAR), checkout_time (VARCHAR),
#   checkin_lat, checkin_lng, outcome, next_followup_date, remarks
```

#### File: `models/audit.py`

```python
# Models for: activity_log, party_stage_history, order_approvals, manager_notes
#
# activity_log: activity_id (SERIAL PK), entity_type, entity_id, action,
#   actor_id, actor_role, actor_name, old_value, new_value, field_changed,
#   note, related_entity_type, related_entity_id, timestamp
#
# party_stage_history: id (SERIAL PK), party_id, from_stage, to_stage,
#   changed_by, changed_by_role, transitioned_at
#
# order_approvals: approval_id (SERIAL PK), so_id, approval_type, action,
#   requested_by, approver_id, order_total, max_discount_pct, approver_limit,
#   decision_reason, remarks, decided_at, created_at
#
# manager_notes: note_id (SERIAL PK), entity_type, entity_id, note_type,
#   note_text, is_private (BOOLEAN), created_by, created_by_name, created_at
```

#### File: `models/discount.py`

```python
# Models for: discount_rules, discount_exceptions
#
# discount_rules: rule_id (SERIAL PK), rule_name, scope_type, scope_reference_id,
#   max_discount_pct, approval_threshold_pct, min_margin_pct, effective_from,
#   effective_to, priority, created_by, status, created_at, updated_at
#
# discount_exceptions: exception_id (SERIAL PK), so_id, sol_id, rule_id,
#   standard_price, requested_price, requested_discount_pct, allowed_discount_pct,
#   variance_pct, requested_by, reason, customer_context, status (default PENDING),
#   decided_by, approved_discount_pct, decision_remarks, decided_at, created_at
```

#### File: `models/analytics.py`

```python
# Models for: performance_snapshots, sales_invoices, sales_payments (read-only)
#
# performance_snapshots: snapshot_id (SERIAL PK), entity_type, entity_id,
#   period_type, period_start, period_end, + all metric columns
#
# sales_invoices: sinv_id (PK), so_id, customer_id, customer_name, invoice_date,
#   total_invoice_value, payment_status, amount_received, balance_due, ...
#
# sales_payments: receipt_id (PK), sinv_id, payment_date, amount_received, ...
```

**CRITICAL model rules:**
- Match column types EXACTLY to the schema file (e.g., `status` is `Boolean` in `hunters` and `managers`, but `VARCHAR` in `party_master`)
- `party_assignment.is_current` is `VARCHAR(3)` (values: 'YES'/'NO'), NOT Boolean
- `hunters.status` is `Boolean`, NOT VARCHAR
- `managers.status` is `Boolean`, NOT VARCHAR
- Use `mapped_column()` with `server_default` where defaults exist
- Don't add foreign key constraints in models — the DB doesn't have them

Update `models/__init__.py` to export all models.

---

### STEP 2: Pydantic Schemas + Core API Routers (Dashboard, Leads, Orders)

#### File: `schemas/party_schemas.py`

Create request/response schemas for leads:

```python
# PartyListResponse — for table display: party_id, party_name, party_type, city, area,
#   stage, priority, assigned_hunter_id, hunter_name (joined), source,
#   interest_category, last_activity_at, created_at
#
# PartyDetailResponse — full detail: all PartyListResponse fields + contact info,
#   gst_number, territory_id, territory_name (joined), manager info,
#   conversion fields, lost_reason, notes, email, address, state
#
# PartyAssignRequest — {hunter_id, priority?, notes?}
# PartyReassignRequest — {new_hunter_id, reason}
# PartyStageChangeRequest — {new_stage, reason?}
#   Validate: new_stage must be one of UNASSIGNED, ASSIGNED, CONTACTED,
#   MEETING_SCHEDULED, PROPOSAL_SENT, NEGOTIATION, CONVERTED, LOST
#   If new_stage == LOST, reason is required
# PartyUpdateRequest — partial update of editable fields
# PartyFilterParams — stage?, priority?, hunter_id?, territory_id?, city?, search?
```

#### File: `schemas/order_schemas.py`

```python
# OrderListResponse — so_id, order_date, customer_name (joined), hunter_name (joined),
#   order_type, status, total_amount, submitted_at, territory_name
#
# OrderDetailResponse — all of above + full nested structure:
#   customer: {customer_id, customer_name, city, gst_number, credit_status}
#   hunter: {hunter_id, name, region}
#   line_items: [{
#     sol_id, variant_sku, product_id, product_name (joined), quantity, item_status,
#     gold: {gold_kt, gold_rate_per_gm, metal_weight_per_unit, finding_per_unit,
#            gross_weight_per_unit, gold_amount_per_unit, gold_colour},
#     diamonds: [{diamond_line_no, pieces_per_unit, carats_per_unit,
#                 diamond_amount_per_unit, pointer, rate_per_carat, shape,
#                 quality, size_mm}],
#     pricing: {gold_amount_per_unit, making_charges_per_unit,
#               diamond_amount_per_unit, base_price_per_unit, margin_pct,
#               selling_price_per_unit, final_amount, line_total}
#   }]
#   payment: {payment_status, payment_paid_amount, payment_due_amount}
#   approval_trail: [{approval_id, action, approver_name, remarks, decided_at}]
#   total_gold_weight: (sum across lines)
#   total_diamond_carats: (sum across lines)
#
# OrderApproveRequest — {remarks?}
# OrderRejectRequest — {remarks (required), rejection_reason (required)}
# OrderReworkRequest — {remarks (required)}
# OrderFilterParams — status?, hunter_id?, territory_id?, customer_id?, date_from?, date_to?
```

#### File: `schemas/dashboard_schemas.py`

```python
# DashboardStatsResponse — {
#   total_leads, unassigned_leads, assigned_leads, converted_leads_month,
#   total_hunters, active_hunters,
#   pending_approvals, approved_orders_month, rejected_orders_month,
#   pending_order_value, approved_order_value_month,
#   stale_leads_count (last_activity_at > 7 days, stage in active stages),
#   pipeline_summary: [{stage, count, total_estimated_value}],
#   recent_pending_orders: [OrderListResponse] (top 5),
#   hunter_snapshot: [{hunter_id, name, region, current_lead_count, orders_this_month}],
#   stale_leads: [PartyListResponse] (top 5 most stale)
# }
```

#### File: `api/v1/dashboard.py`

```python
# GET /api/v1/manager/dashboard/stats
#   → Returns DashboardStatsResponse
#   → Scope: if user is MANAGER, filter by their manager_id
#   → Queries: party_master (lead counts by stage), sales_order (order counts by status),
#     hunters (active count), party_master (stale leads where last_activity_at < now-7days)
#   → Pipeline summary: GROUP BY stage, COUNT + SUM estimated_order_value
#   → Pending orders: sales_order WHERE status = 'PENDING_APPROVAL' ORDER BY submitted_at LIMIT 5
#   → Hunter snapshot: hunters with count of leads + count of orders this month
#   → All monetary values formatted as floats (frontend handles ₹ formatting)
```

#### File: `api/v1/leads.py`

```python
# GET /api/v1/manager/leads
#   → List leads with filters (PartyFilterParams as query params)
#   → JOIN hunters for hunter_name, JOIN territories for territory_name
#   → Scope: MANAGER sees only leads where assigned_manager_id = their manager_id
#     OR unassigned leads in their territories
#   → Sort: default by created_at DESC
#   → Pagination: skip, limit (default 20)
#
# GET /api/v1/manager/leads/{party_id}
#   → Full lead detail (PartyDetailResponse)
#   → Include: activity_log entries, manager_notes, party_stage_history,
#     visit_log entries for this party, party_assignment history
#   → Join hunter, territory, manager names
#
# PUT /api/v1/manager/leads/{party_id}/assign
#   → Body: PartyAssignRequest
#   → Validations:
#     - party must be in UNASSIGNED stage
#     - hunter must exist and status = True (active)
#     - hunter availability_status must be AVAILABLE or ON_FIELD
#     - hunter current_lead_count < capacity
#   → Actions:
#     1. Update party_master: assigned_hunter_id, stage='ASSIGNED',
#        assigned_manager_id, priority (if provided)
#     2. Update hunters: current_lead_count += 1
#     3. Insert party_assignment: new row with is_current='YES'
#     4. Insert party_stage_history: from_stage='UNASSIGNED', to_stage='ASSIGNED'
#     5. Insert activity_log: entity_type='PARTY', action='ASSIGNED'
#     6. Update territories: active_lead_count recalculation
#
# PUT /api/v1/manager/leads/{party_id}/reassign
#   → Body: PartyReassignRequest
#   → Validations:
#     - party must have a current assigned hunter
#     - new hunter must be valid and available
#     - reason is required
#   → Actions:
#     1. Update old party_assignment: is_current='NO', assigned_to=today
#     2. Insert new party_assignment: is_current='YES'
#     3. Update party_master: assigned_hunter_id = new hunter
#     4. Update old hunter: current_lead_count -= 1
#     5. Update new hunter: current_lead_count += 1
#     6. Insert activity_log: old_value=old_hunter_id, new_value=new_hunter_id
#
# PUT /api/v1/manager/leads/{party_id}/stage
#   → Body: PartyStageChangeRequest
#   → Validations:
#     - if new_stage == LOST, reason is required
#     - if new_stage == CONVERTED, set converted_at = now
#   → Actions:
#     1. Record old stage
#     2. Update party_master: stage, last_activity_at = now
#     3. If CONVERTED: set converted_at
#     4. If LOST: set lost_reason
#     5. Insert party_stage_history
#     6. Insert activity_log
#     7. If CONVERTED or LOST: update hunter current_lead_count -= 1
#
# GET /api/v1/manager/leads/pipeline-summary
#   → Returns [{stage, count, total_value}] for pipeline chart
#   → GROUP BY stage from party_master
#   → Scope filtered by manager
#
# GET /api/v1/manager/leads/stale
#   → Returns leads where:
#     last_activity_at < now() - interval '7 days'
#     AND stage IN ('ASSIGNED','CONTACTED','MEETING_SCHEDULED','PROPOSAL_SENT','NEGOTIATION')
#   → Sorted by last_activity_at ASC (most stale first)
#   → Limit 20
```

#### File: `api/v1/orders.py`

```python
# GET /api/v1/manager/orders
#   → List orders with filters (OrderFilterParams)
#   → JOIN party_master for customer/store name, JOIN hunters for hunter name
#   → Scope: MANAGER sees orders where manager_id = their ID or territory in their scope
#   → Pagination: skip, limit
#
# GET /api/v1/manager/orders/{so_id}
#   → CRITICAL ENDPOINT — full order detail with nested line items
#   → Query joins:
#     sales_order → party_master (customer info)
#     sales_order → hunters (hunter info)
#     sales_order_line (all lines for this so_id)
#     For each line:
#       → sales_order_line_gold (LEFT JOIN on sol_id)
#       → sales_order_line_diamond (LEFT JOIN on sol_id, can be multiple rows)
#       → sales_order_line_pricing (LEFT JOIN on sol_id)
#       → product_master (LEFT JOIN on product_id for product_name, design_code)
#     sales_order_payments (LEFT JOIN on so_id)
#     order_approvals (all rows for this so_id, ordered by created_at)
#   → Compute totals:
#     total_gold_weight = SUM(gold.gross_weight_per_unit * line.quantity)
#     total_diamond_carats = SUM(diamond.carats_per_unit * line.quantity) across all diamond rows
#     grand_total = SUM(pricing.line_total)
#   → Return OrderDetailResponse
#
# PUT /api/v1/manager/orders/{so_id}/approve
#   → Body: OrderApproveRequest
#   → Validations:
#     - order status must be 'PENDING_APPROVAL' or 'SUBMITTED'
#     - manager's approval_limit must be >= order total_amount
#       (if not, return 403 with message "Order exceeds your approval limit of ₹X")
#   → Actions:
#     1. Update sales_order: status='APPROVED', approved_at=now(), decided_by=manager_id
#     2. Insert order_approvals: action='APPROVED', approver_id, order_total,
#        approver_limit=manager.approval_limit, remarks
#     3. Insert activity_log
#
# PUT /api/v1/manager/orders/{so_id}/reject
#   → Body: OrderRejectRequest
#   → Validations:
#     - order status must be 'PENDING_APPROVAL' or 'SUBMITTED'
#     - remarks and rejection_reason are required
#   → Actions:
#     1. Update sales_order: status='REJECTED', rejected_at=now(), decided_by,
#        rejection_reason
#     2. Insert order_approvals: action='REJECTED'
#     3. Insert activity_log
#
# PUT /api/v1/manager/orders/{so_id}/rework
#   → Body: OrderReworkRequest
#   → Actions:
#     1. Update sales_order: status='REWORK'
#     2. Insert order_approvals: action='REWORK_REQUESTED'
#     3. Insert activity_log
#
# GET /api/v1/manager/orders/{so_id}/approval-trail
#   → Returns all order_approvals rows for this so_id, ordered by created_at ASC
#   → Join managers for approver_name
```

**Register all new routers in `api/v1/routers.py`.**

---

### STEP 3: Hunters, Territories, Customers, Assignments API

#### File: `api/v1/hunters.py`

```python
# GET /api/v1/manager/hunters
#   → List all hunters under this manager (hunters.manager_id = current manager)
#   → Include: current_lead_count, current_order_count, capacity, load_pct,
#     availability_status, primary_city, region
#   → Sort by name
#
# GET /api/v1/manager/hunters/{hunter_id}
#   → Full hunter profile
#   → Include:
#     - Basic info (name, phone, email, region, specialization, join_date)
#     - Capacity: current_lead_count / capacity, availability_status
#     - Assigned leads: party_master WHERE assigned_hunter_id = this hunter
#       (return: party_id, party_name, stage, priority, last_activity_at)
#     - Assigned territories: party_assignment WHERE hunter_id = this AND
#       entity_type-like territory mapping, is_current = 'YES'
#     - Recent orders: sales_order WHERE hunter_id = this, LIMIT 10
#     - Recent visits: visit_log WHERE hunter_id = this, ORDER BY visit_date DESC LIMIT 10
#     - Activity log: activity_log WHERE related_entity_id = hunter_id
#       OR (entity_type='HUNTER' AND entity_id=hunter_id), LIMIT 20
#     - Manager notes: manager_notes WHERE entity_type='HUNTER' AND entity_id=hunter_id
#     - Performance stats: computed from leads + orders
#       (total_leads, converted, conversion_rate, total_order_value, orders_approved,
#        orders_rejected, avg_order_value)
#
# PUT /api/v1/manager/hunters/{hunter_id}/availability
#   → Body: {availability_status} — AVAILABLE, ON_FIELD, ON_LEAVE, INACTIVE
#   → Update hunters table + log activity
```

#### File: `api/v1/territories.py`

```python
# GET /api/v1/manager/territories
#   → List territories (scope: manager's territories based on territories.manager_id)
#   → Include: territory_id, name, city, region, primary_hunter name,
#     secondary_hunter name, total_stores, customer_count, active_lead_count, status
#
# GET /api/v1/manager/territories/{territory_id}
#   → Territory detail:
#     - Basic info
#     - Assigned hunters: party_assignment WHERE territory_id = this
#     - Customer stores in territory: customer_master WHERE territory_id = this
#     - Active leads: party_master WHERE territory_id = this AND stage is active
#     - Stats: lead count, order value, conversion rate for this territory
#
# GET /api/v1/manager/territories/{territory_id}/customers
#   → Customers/parties in this territory
#
# GET /api/v1/manager/territories/{territory_id}/leads
#   → Active leads in this territory
```

#### File: `api/v1/customers.py`

```python
# GET /api/v1/manager/customers
#   → List customer_master with filters: city?, status?, territory_id?, search?
#   → JOIN for territory_name, hunter_name
#   → Pagination
#
# GET /api/v1/manager/customers/{customer_id}
#   → Customer detail:
#     - Full customer_master record
#     - Orders: sales_order WHERE customer_id = this
#     - Invoices: sales_invoices WHERE customer_id = this
#     - Linked party_master record (via customer_master.party_id)
#     - Assignment history from party_assignment
```

#### File: `api/v1/assignments.py`

```python
# GET /api/v1/manager/assignments
#   → List party_assignment with filters: hunter_id?, territory_id?, is_current?
#   → JOIN for hunter_name, party_name, territory_name
#
# POST /api/v1/manager/assignments
#   → Body: {party_id?, hunter_id, territory_id?, role_type, reason}
#   → Validations:
#     - hunter must be active
#     - check for conflicts: if role_type = 'PRIMARY' and another PRIMARY
#       assignment exists for same territory/party, warn or block
#   → Actions:
#     1. If replacing existing: set old assignment is_current='NO', assigned_to=today
#     2. Generate assignment_id (format: "ASG-XXXX")
#     3. Insert party_assignment: is_current='YES', assigned_from=today
#     4. Update party_master or customer_master: assigned_hunter_id if party-level
#     5. Insert activity_log
#
# PUT /api/v1/manager/assignments/{assignment_id}/end
#   → Body: {reason}
#   → Set is_current='NO', assigned_to=today
#   → Log activity
```

Create corresponding Pydantic schemas in `schemas/` for each router's request/response models.

---

### STEP 4: Products, Discount Rules, Notes, Activity Log API

#### File: `api/v1/products.py`

```python
# GET /api/v1/manager/products
#   → List product_master with filters: category?, status?, search? (name or design_code)
#   → Pagination
#   → Return: product_id, design_code, product_name, category, occasion, gender,
#     product_type (from first variant), status, is_active
#
# GET /api/v1/manager/products/{product_id}
#   → Product detail:
#     - product_master record
#     - All variants: product_variant WHERE product_id = this
#       (variant_sku, karat, metal_type, gross_weight_gm, metal_weight_gm,
#        gold_rate_per_gm, gold_amount, diamond_quality, total_carats,
#        diamond_amount, making_charges, base_price, selling_price, certification)
#     - Stone details: product_stone_detail WHERE product_id = this
#     - Order stats: count of sales_order_line WHERE product_id = this,
#       total quantity ordered
#
# GET /api/v1/manager/products/{product_id}/variants
#   → List all variants for a product
#
# GET /api/v1/manager/products/categories
#   → Distinct categories from product_master for filter dropdowns
```

#### File: `api/v1/discount_rules.py`

```python
# GET /api/v1/manager/discount-rules
#   → List all active discount rules
#   → Include scope details
#
# POST /api/v1/manager/discount-rules
#   → Body: {rule_name, scope_type, scope_reference_id?, max_discount_pct,
#     approval_threshold_pct, min_margin_pct?, effective_from, effective_to?, priority?}
#   → Validations:
#     - approval_threshold_pct <= max_discount_pct
#     - check for overlapping rules with same scope
#   → Insert discount_rules + activity_log
#
# PUT /api/v1/manager/discount-rules/{rule_id}
#   → Update rule fields + activity_log
#
# DELETE /api/v1/manager/discount-rules/{rule_id}
#   → Soft delete: set status='INACTIVE' + activity_log
#
# GET /api/v1/manager/discount-exceptions
#   → List discount_exceptions with filters: status?, so_id?
#   → JOIN for order info, product info, hunter name
#
# PUT /api/v1/manager/discount-exceptions/{exception_id}/decide
#   → Body: {status (APPROVED/REJECTED/APPROVED_REDUCED),
#     approved_discount_pct?, decision_remarks}
#   → Update discount_exceptions + activity_log
```

#### File: `api/v1/notes.py`

```python
# GET /api/v1/manager/notes
#   → Filter by entity_type, entity_id
#   → Returns notes sorted by created_at DESC
#
# POST /api/v1/manager/notes
#   → Body: {entity_type, entity_id, note_type, note_text, is_private?}
#   → Insert manager_notes + activity_log
#   → Set created_by from current user, created_by_name from user's full_name
```

#### File: `api/v1/activity.py`

```python
# GET /api/v1/manager/activity-log
#   → Filter by: entity_type?, entity_id?, action?, date_from?, date_to?, limit? (default 50)
#   → Returns activity_log sorted by timestamp DESC
#   → Pagination with skip/limit
#
# GET /api/v1/manager/activity-log/{entity_type}/{entity_id}
#   → All activity for a specific entity
#   → Used by detail pages (lead detail, order detail, hunter detail)
```

Create all corresponding Pydantic schemas.

---

### STEP 5: Analytics API + Utility Functions + Final Wiring

#### File: `api/v1/analytics.py`

```python
# GET /api/v1/manager/analytics/hunter-performance
#   → Per hunter: hunter_id, name, region, total_leads (from party_master),
#     converted_leads, lost_leads, conversion_rate,
#     total_order_value (from sales_order WHERE hunter_id AND status='APPROVED'),
#     orders_submitted, orders_approved, orders_rejected,
#     avg_order_value, stale_lead_count,
#     total_visits (from visit_log), unique_parties_visited
#   → Scope: only hunters under this manager
#   → Optional period filter: date_from?, date_to?
#
# GET /api/v1/manager/analytics/territory-performance
#   → Per territory: territory_id, name, region, city,
#     total_leads, conversions, total_order_value,
#     hunter_count, customer_count, active_lead_count
#   → Scope: manager's territories
#
# GET /api/v1/manager/analytics/order-summary
#   → Aggregate order stats:
#     total_submitted, total_approved, total_rejected, total_rework,
#     avg_approval_time_hours (approved_at - submitted_at),
#     total_approved_value, total_pending_value,
#     rejection_rate, rework_rate
#   → Optional period filter
#   → Monthly trend: [{month, submitted, approved, rejected, total_value}]
#
# GET /api/v1/manager/analytics/product-performance
#   → Per product category:
#     order_count (from sales_order_line JOIN sales_order WHERE APPROVED),
#     total_quantity, total_revenue (from sales_order_line_pricing.line_total),
#     avg_margin_pct
#   → Top 10 and bottom 10 products by quantity
#   → Optional period filter
#
# GET /api/v1/manager/analytics/visit-summary
#   → Visit analytics from visit_log:
#     total_visits, visits_by_hunter, visits_by_territory,
#     visits_by_outcome, avg_visits_per_day
#   → Optional period filter: date_from?, date_to?
```

#### File: `core/activity_logger.py`

Create a **reusable helper** used by ALL routers to log activities:

```python
async def log_activity(
    db: AsyncSession,  # or Session depending on your setup
    entity_type: str,
    entity_id: str,
    action: str,
    actor_id: str,
    actor_role: str,
    actor_name: str,
    old_value: str = None,
    new_value: str = None,
    field_changed: str = None,
    note: str = None,
    related_entity_type: str = None,
    related_entity_id: str = None,
):
    """Insert a row into activity_log. Called by every router on every action."""
    ...
```

This helper should be imported and called in EVERY endpoint that modifies data. Go back through Steps 2-4 and make sure every PUT/POST/DELETE endpoint calls `log_activity()`.

#### File: `core/id_generator.py`

```python
# Helper to generate IDs in the format the existing data uses.
# Look at existing data patterns:
#   party_id: "PTY-XXXX"
#   assignment_id: "ASG-XXXX"
#   etc.
# Create functions:
#   generate_party_id(db) → next sequential ID
#   generate_assignment_id(db) → next sequential ID
```

#### Final: `api/v1/routers.py`

Register ALL routers:

```python
from .dashboard import router as dashboard_router
from .leads import router as leads_router
from .orders import router as orders_router
from .hunters import router as hunters_router
from .territories import router as territories_router
from .customers import router as customers_router
from .assignments import router as assignments_router
from .products import router as products_router
from .discount_rules import router as discount_rules_router
from .notes import router as notes_router
from .activity import router as activity_router
from .analytics import router as analytics_router

# All routers should use prefix="/api/v1/manager" or similar
# All routers should have appropriate tags for Swagger docs
```

#### File: `api/v1/visit_log.py` (bonus, read-only)

```python
# GET /api/v1/manager/visits
#   → List visits with filters: hunter_id?, party_id?, territory_id?, date_from?, date_to?
#   → JOIN for hunter_name, party_name
#   → Pagination
#
# GET /api/v1/manager/visits/{visit_id}
#   → Visit detail with hunter and party info
```

---

## Complete API Endpoint Summary

After all 5 steps, you should have these endpoints:

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/dashboard/stats` | Dashboard KPIs + widgets |
| GET | `/leads` | List leads (filtered, paginated) |
| GET | `/leads/pipeline-summary` | Pipeline stage counts + values |
| GET | `/leads/stale` | Stale leads needing attention |
| GET | `/leads/{party_id}` | Full lead detail + tabs data |
| PUT | `/leads/{party_id}/assign` | Assign hunter to lead |
| PUT | `/leads/{party_id}/reassign` | Reassign lead to different hunter |
| PUT | `/leads/{party_id}/stage` | Change lead stage |
| GET | `/orders` | List orders (filtered) |
| GET | `/orders/{so_id}` | Full order detail with gold/diamond/pricing |
| PUT | `/orders/{so_id}/approve` | Approve order |
| PUT | `/orders/{so_id}/reject` | Reject order |
| PUT | `/orders/{so_id}/rework` | Send order back for rework |
| GET | `/orders/{so_id}/approval-trail` | Approval chain history |
| GET | `/hunters` | List hunters |
| GET | `/hunters/{hunter_id}` | Full hunter detail + tabs data |
| PUT | `/hunters/{hunter_id}/availability` | Update hunter availability |
| GET | `/territories` | List territories |
| GET | `/territories/{territory_id}` | Territory detail |
| GET | `/territories/{territory_id}/customers` | Customers in territory |
| GET | `/territories/{territory_id}/leads` | Leads in territory |
| GET | `/customers` | List customers |
| GET | `/customers/{customer_id}` | Customer detail |
| GET | `/assignments` | List assignments |
| POST | `/assignments` | Create new assignment |
| PUT | `/assignments/{id}/end` | End an assignment |
| GET | `/products` | List products |
| GET | `/products/{product_id}` | Product detail + variants |
| GET | `/products/{product_id}/variants` | Product variants |
| GET | `/products/categories` | Distinct categories |
| GET | `/discount-rules` | List discount rules |
| POST | `/discount-rules` | Create rule |
| PUT | `/discount-rules/{rule_id}` | Update rule |
| DELETE | `/discount-rules/{rule_id}` | Deactivate rule |
| GET | `/discount-exceptions` | List exceptions |
| PUT | `/discount-exceptions/{id}/decide` | Decide on exception |
| GET | `/notes` | List notes (by entity) |
| POST | `/notes` | Create note |
| GET | `/activity-log` | System-wide activity log |
| GET | `/activity-log/{entity_type}/{entity_id}` | Entity-specific activity |
| GET | `/analytics/hunter-performance` | Hunter KPIs |
| GET | `/analytics/territory-performance` | Territory KPIs |
| GET | `/analytics/order-summary` | Order analytics |
| GET | `/analytics/product-performance` | Product analytics |
| GET | `/analytics/visit-summary` | Visit analytics |
| GET | `/visits` | List visits |
| GET | `/visits/{visit_id}` | Visit detail |

---

## Critical Backend Rules

1. **Every data-modifying endpoint MUST call `log_activity()`** — no exceptions. This is the audit trail.

2. **Manager scope filtering** — a manager should only see data under their scope:
   - Leads: `assigned_manager_id = manager_id` OR unassigned leads in their territories
   - Orders: `manager_id = manager_id` OR orders from hunters under them
   - Hunters: `manager_id = manager_id`
   - Territories: `manager_id = manager_id`
   - If user_role is ADMIN, no scope filter (see everything)

3. **Order detail endpoint is the most critical** — it must return the complete nested gold/diamond/pricing breakdown per line item. Test this thoroughly.

4. **Approval authority check** — when approving an order, verify `managers.approval_limit >= sales_order.total_amount`. Return 403 if insufficient.

5. **Lead assignment validations** — check hunter is active, available, and not at capacity before allowing assignment.

6. **Schema = 'sales_mgr'** — every model class must have `__table_args__ = {"schema": "sales_mgr"}`.

7. **ID formats** — look at existing data to determine ID patterns (e.g., "SO-0001", "PTY-001", "HNT-001") and generate new IDs in the same format.

8. **Dates and timestamps** — use Python `datetime.utcnow()` for all timestamp fields. Return dates in ISO format.

9. **Error handling** — use HTTPException with appropriate status codes (400 for validation, 403 for auth, 404 for not found). Include descriptive error messages.

10. **Pagination** — all list endpoints should accept `skip` (default 0) and `limit` (default 20) query params. Return total count in response for frontend pagination.
