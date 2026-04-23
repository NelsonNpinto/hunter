// Lead stages
export const LEAD_STAGES = [
  'UNASSIGNED',
  'ASSIGNED',
  'CONTACTED',
  'MEETING_SCHEDULED',
  'PROPOSAL_SENT',
  'NEGOTIATION',
  'CONVERTED',
  'LOST',
];

export const STAGE_LABELS = {
  UNASSIGNED:        'Unassigned',
  ASSIGNED:          'Assigned',
  CONTACTED:         'Contacted',
  MEETING_SCHEDULED: 'Meeting Scheduled',
  PROPOSAL_SENT:     'Proposal Sent',
  NEGOTIATION:       'Negotiation',
  CONVERTED:         'Converted',
  LOST:              'Lost',
};

// All colors reference @theme CSS variables defined in index.css
export const STAGE_COLORS = {
  UNASSIGNED:        { bg: 'bg-stone-100',    text: 'text-stone-600' },
  ASSIGNED:          { bg: 'bg-info-bg',       text: 'text-info' },
  CONTACTED:         { bg: 'bg-diamond-bg',    text: 'text-diamond' },
  MEETING_SCHEDULED: { bg: 'bg-warning-bg',    text: 'text-warning' },
  PROPOSAL_SENT:     { bg: 'bg-gold-subtle',   text: 'text-gold-text' },
  NEGOTIATION:       { bg: 'bg-rework-bg',     text: 'text-rework' },
  CONVERTED:         { bg: 'bg-success-bg',    text: 'text-success' },
  LOST:              { bg: 'bg-danger-bg',      text: 'text-danger' },
};

export const ORDER_STATUSES = ['DRAFT','SUBMITTED','PENDING_APPROVAL','APPROVED','REJECTED','REWORK'];

export const STATUS_COLORS = {
  DRAFT:            { bg: 'bg-stone-100',    text: 'text-stone-600' },
  SUBMITTED:        { bg: 'bg-info-bg',      text: 'text-info' },
  PENDING_APPROVAL: { bg: 'bg-warning-bg',   text: 'text-warning' },
  APPROVED:         { bg: 'bg-success-bg',   text: 'text-success' },
  REJECTED:         { bg: 'bg-danger-bg',    text: 'text-danger' },
  REWORK:           { bg: 'bg-rework-bg',    text: 'text-rework' },
};

export const PRIORITY_COLORS = {
  HIGH:   { bg: 'bg-danger-bg',  text: 'text-danger' },
  MEDIUM: { bg: 'bg-warning-bg', text: 'text-warning' },
  LOW:    { bg: 'bg-success-bg', text: 'text-success' },
};

export const AVAILABILITY_COLORS = {
  AVAILABLE: { bg: 'bg-success-bg', text: 'text-success' },
  ON_FIELD:  { bg: 'bg-info-bg',    text: 'text-info' },
  ON_LEAVE:  { bg: 'bg-warning-bg', text: 'text-warning' },
  INACTIVE:  { bg: 'bg-stone-100',  text: 'text-stone-500' },
};

export const ACTION_ICONS = {
  ASSIGNED:         'UserPlus',
  REASSIGNED:       'RefreshCw',
  STAGE_CHANGED:    'ArrowRight',
  NOTE_ADDED:       'MessageSquare',
  VISIT_LOGGED:     'MapPin',
  ORDER_SUBMITTED:  'ShoppingCart',
  APPROVED:         'CheckCircle',
  REJECTED:         'XCircle',
  REWORK_REQUESTED: 'RotateCcw',
  CREATED:          'Plus',
  UPDATED:          'Edit',
};
