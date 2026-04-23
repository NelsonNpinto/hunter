const LABEL_MAP = {
  // Stages (lowercase and uppercase)
  unassigned: 'Unassigned', assigned: 'Assigned',
  in_progress: 'In Progress', converted: 'Converted', lost: 'Lost',
  UNASSIGNED: 'Unassigned', ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress', CONVERTED: 'Converted', LOST: 'Lost',
  // Priority
  high: 'High', medium: 'Medium', low: 'Low',
  HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low',
  // Order status
  pending_approval: 'Pending', approved: 'Approved', rejected: 'Rejected', rework: 'Rework', draft: 'Draft',
  PENDING_APPROVAL: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected', REWORK: 'Rework', DRAFT: 'Draft',
  // Product / entity status
  active: 'Active', inactive: 'Inactive', discontinued: 'Discontinued',
  ACTIVE: 'Active', INACTIVE: 'Inactive', DISCONTINUED: 'Discontinued',
  // Note types
  GENERAL: 'General', COACHING: 'Coaching', ESCALATION: 'Escalation', REVIEW: 'Review',
  // Assignment modes
  EXCLUSIVE: 'Exclusive', SHARED: 'Shared', BACKUP: 'Backup',
  // Regions
  WEST: 'West', NORTH: 'North', SOUTH: 'South', EAST: 'East',
  // Credit status
  GOOD: 'Good', ON_HOLD: 'On Hold', BLOCKED: 'Blocked',
}

export default function Badge({ value, type, children }) {
  const raw = value || type || children || ''
  const normClass = String(raw).replace(/\s+/g, '_')
  const label = LABEL_MAP[raw] ?? LABEL_MAP[String(raw).toLowerCase()] ?? raw
  if (!raw) return null
  return (
    <span className={`badge badge-${normClass}`}>
      {label}
    </span>
  )
}
