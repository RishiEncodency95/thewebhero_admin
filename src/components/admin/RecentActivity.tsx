'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AUDIT_ACTIONS, auditLabel, formatActivityTime, type AuditEntry } from '@/lib/audit';
import { cardClass, usePaginated } from './kit';

export function RecentActivity() {
  const { data, error, reload } = usePaginated<AuditEntry>('/audit-logs', { limit: 4 });

  return (
    <section aria-labelledby="recent-activity-title" className={`${cardClass} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <h2 id="recent-activity-title" className="text-base font-semibold tracking-tight text-slate-900">Recent activity</h2>
        <Link href="/dashboard/audit-logs" className="inline-flex shrink-0 items-center gap-1 rounded-md px-1 py-0.5 text-xs font-medium text-violet-700 hover:underline">
          View log <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      </div>

      {error ? (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-slate-600">
          <p>Activity unavailable.</p>
          <button type="button" onClick={reload} className="rounded-md px-1 font-medium text-violet-700 hover:underline">Try again</button>
        </div>
      ) : !data ? (
        <p role="status" className="px-4 py-4 text-sm text-slate-600">Loading activity…</p>
      ) : data.items.length === 0 ? (
        <p className="px-4 py-4 text-sm text-slate-600">No activity recorded yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {data.items.map((entry) => {
            const action = AUDIT_ACTIONS[entry.action];
            const filters = new URLSearchParams({ resource: entry.resource });
            if (entry.resourceId) filters.set('record', entry.resourceId);
            return (
              <li key={entry._id}>
                <Link href={`/dashboard/audit-logs?${filters}`} className="block px-4 py-2.5 transition-colors hover:bg-violet-50/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-600">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 text-sm font-medium wrap-anywhere text-slate-900">{auditLabel(entry.resource)}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${action.color}`}>{action.label}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 text-xs text-slate-600">
                    <span className="min-w-0 wrap-anywhere">{entry.user?.name || entry.userEmail || entry.user?.email || 'System'}</span>
                    <time dateTime={entry.createdAt} className="text-[11px]">{formatActivityTime(entry.createdAt)}</time>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
