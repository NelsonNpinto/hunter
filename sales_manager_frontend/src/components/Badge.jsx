const LABEL_MAP = {
  unassigned: 'Unassigned', assigned: 'Assigned',
  in_progress: 'In Progress', converted: 'Converted', lost: 'Lost',
  UNASSIGNED: 'Unassigned', ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress', CONVERTED: 'Converted', LOST: 'Lost',
  high: 'High', medium: 'Medium', low: 'Low',
  HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low',
  pending_approval: 'Pending', approved: 'Approved', rejected: 'Rejected', rework: 'Rework', draft: 'Draft',
  PENDING_APPROVAL: 'Pending', APPROVED: 'Approved', REJECTED: 'Rejected', REWORK: 'Rework', DRAFT: 'Draft',
  active: 'Active', inactive: 'Inactive', discontinued: 'Discontinued',
  ACTIVE: 'Active', INACTIVE: 'Inactive', DISCONTINUED: 'Discontinued',
  GENERAL: 'General', COACHING: 'Coaching', ESCALATION: 'Escalation', REVIEW: 'Review',
  EXCLUSIVE: 'Exclusive', SHARED: 'Shared', BACKUP: 'Backup',
  WEST: 'West', NORTH: 'North', SOUTH: 'South', EAST: 'East',
  GOOD: 'Good', ON_HOLD: 'On Hold', BLOCKED: 'Blocked',
  NEW: 'New', QUALIFIED: 'Qualified', NEGOTIATION: 'Negotiation',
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
