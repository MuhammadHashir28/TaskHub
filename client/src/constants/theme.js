// Shared UI palette - keep status, priority, task and notification colors in one place
// so every screen stays visually consistent.

export const DEFAULT_STATUSES = [
  { name: 'To Do', color: '#2F6BFF' },
  { name: 'In Progress', color: '#F59E0B' },
  { name: 'In Review', color: '#8B5CF6' },
  { name: 'Completed', color: '#22C55E' },
  { name: 'Cancelled', color: '#EF4444' },
];

export const STATUS_FALLBACK_COLORS = DEFAULT_STATUSES.reduce((acc, status) => {
  acc[status.name] = status.color;
  return acc;
}, {});

export const FALLBACK_STATUS_COLOR = '#64748B';

export const PRIORITY_COLORS = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#22C55E',
};

export const FALLBACK_PRIORITY_COLOR = PRIORITY_COLORS.medium;

export const formatPriority = (priority) => (
  priority ? priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase() : ''
);

export const TASK_COLORS = [
  { name: 'Default', value: '#2F5BFF' },
  { name: 'Red', value: '#EF4444' },
  { name: 'Orange', value: '#F59E0B' },
  { name: 'Yellow', value: '#FACC15' },
  { name: 'Green', value: '#22C55E' },
  { name: 'Teal', value: '#14B8A6' },
  { name: 'Blue', value: '#3B82F6' },
  { name: 'Purple', value: '#8B5CF6' },
  { name: 'Pink', value: '#EC4899' },
];

export const DEFAULT_TASK_COLOR = TASK_COLORS[0].value;

export const NOTIFICATION_TYPE_COLORS = {
  success: '#16A34A',
  warning: '#D97706',
  info: '#3B82F6',
  error: '#EF4444',
};

export const PRESET_STATUS_COLORS = [
  '#2F6BFF', '#F59E0B', '#8B5CF6', '#22C55E', '#EF4444',
  '#0EA5E9', '#14B8A6', '#FACC15', '#EC4899', '#64748B',
];
