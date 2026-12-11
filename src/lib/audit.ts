export const AUDIT_ACTIONS = {
  create: { label: 'Created', color: 'bg-emerald-50 text-emerald-800' },
  update: { label: 'Updated', color: 'bg-blue-50 text-blue-800' },
  delete: { label: 'Deleted', color: 'bg-red-50 text-red-800' },
  login: { label: 'Signed in', color: 'bg-violet-50 text-violet-800' },
  logout: { label: 'Signed out', color: 'bg-slate-100 text-slate-700' },
};

export type AuditAction = keyof typeof AUDIT_ACTIONS;

export interface AuditEntry {
  _id: string;
  action: AuditAction;
  resource: string;
  resourceId?: string;
  relatedRecordIds?: string[];
  userEmail?: string;
  user?: { name: string; email: string } | null;
  ip?: string;
  createdAt: string;
  changes?: { fields?: { field: string; before?: unknown; after?: unknown }[]; operation?: string };
  valuesRestricted?: boolean;
}

export function auditLabel(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

const activityTime = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata',
});

export function formatActivityTime(date: string) {
  return `${activityTime.format(new Date(date))} IST`;
}
