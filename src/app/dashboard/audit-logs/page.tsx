'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, History, RotateCw } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { cardClass, EmptyState, ErrorBlock, errorMessage, LoadingBlock, Pagination, rowClass, SearchBox, tdClass, thClass, useDebounced, usePaginated, PAGE_SIZE } from '@/components/admin/kit';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { navItems } from '@/components/layout/AdminSidebar';
import { api } from '@/lib/api';

const ACTIONS = {
  create: { label: 'Created', color: 'bg-emerald-50 text-emerald-800' },
  update: { label: 'Updated', color: 'bg-blue-50 text-blue-800' },
  delete: { label: 'Deleted', color: 'bg-red-50 text-red-800' },
  login: { label: 'Signed in', color: 'bg-violet-50 text-violet-800' },
  logout: { label: 'Signed out', color: 'bg-slate-100 text-slate-700' },
};

type Action = keyof typeof ACTIONS;
interface AuditEntry {
  _id: string;
  action: Action;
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

function label(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

const resources = [...new Set(['auth', 'notifications', ...navItems.flatMap(({ items }) => items.flatMap(({ resource }) => resource ? [resource] : []))])].sort();
const filterClass = 'h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus-visible:outline-violet-500';
const activityTime = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata',
});

function valueText(value: unknown) {
  if (value === undefined) return '—';
  if (value === null) return 'Null';
  if (value === '') return 'Empty text';
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2);
}

function ActionBadge({ action }: { action: Action }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${ACTIONS[action].color}`}>{ACTIONS[action].label}</span>;
}

function ActivityTime({ date }: { date: string }) {
  return <time dateTime={date}>{activityTime.format(new Date(date))} IST</time>;
}

function ActivityDetails({ entry, onClose }: { entry: AuditEntry; onClose: () => void }) {
  const [detail, setDetail] = useState<AuditEntry | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    api<AuditEntry>(`/audit-logs/${entry._id}`)
      .then((result) => { if (alive) setDetail(result); })
      .catch((err) => { if (alive) setError(errorMessage(err, 'Could not load this entry.')); });
    return () => { alive = false; };
  }, [entry._id]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{ACTIONS[entry.action].label} · {label(entry.resource)}</DialogTitle>
          <DialogDescription>{entry.userEmail || entry.user?.email || 'System'} · {activityTime.format(new Date(entry.createdAt))} IST</DialogDescription>
        </DialogHeader>
        <dl className="my-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
          {entry.resourceId && <div><dt className="inline">Record </dt><dd className="inline break-all font-mono">{entry.resourceId}</dd></div>}
          {!!entry.relatedRecordIds?.length && <div><dt className="inline">Records affected </dt><dd className="inline font-medium">{entry.relatedRecordIds.length}</dd></div>}
          {entry.ip && <div><dt className="inline">IP </dt><dd className="inline font-mono">{entry.ip}</dd></div>}
        </dl>
        {error ? <ErrorBlock message={error} /> : !detail ? <p role="status">Loading changes…</p> : (
          <div className="space-y-3">
            {detail.changes?.operation && <p className="text-sm text-slate-700">{detail.changes.operation}</p>}
            {detail.valuesRestricted ? (
              <p className="text-sm text-slate-600">Read access to {label(detail.resource)} is required to view field values.</p>
            ) : detail.changes?.fields?.length ? (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {detail.changes.fields.map(({ field, before, after }) => (
                  <li key={field} className="p-3.5">
                    <h3 className="mb-2 wrap-anywhere text-sm font-semibold text-slate-900">{field.split('.').map((part) => /^[a-f0-9]{24}$/.test(part) ? part : label(part)).join(' / ')}</h3>
                    <div className="grid items-stretch gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
                      <div className="min-w-0 rounded-lg bg-rose-50 p-2.5">
                        <p className="mb-1 text-xs font-semibold text-rose-900">Before</p>
                        <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{valueText(before)}</p>
                      </div>
                      <ArrowRight aria-hidden="true" className="hidden size-4 self-center text-slate-400 sm:block" />
                      <div className="min-w-0 rounded-lg bg-emerald-50 p-2.5">
                        <p className="mb-1 text-xs font-semibold text-emerald-900">After</p>
                        <p className="wrap-anywhere whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{valueText(after)}</p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : !detail.changes?.operation && (
              <p className="text-sm text-slate-600">{detail.changes?.fields ? 'No field values changed.' : 'This entry has activity details only.'}</p>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AuditLogs({ initialResource, record }: { initialResource: string; record: string }) {
  const [action, setAction] = useState('');
  const [resource, setResource] = useState(initialResource);
  const [searchInput, setSearchInput] = useState('');
  const [from, setFrom] = useState('');
  const [through, setThrough] = useState('');
  const search = useDebounced(searchInput.trim(), 300);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditEntry | null>(null);
  const { data, error, reload } = usePaginated<AuditEntry>('/audit-logs', {
    page, limit: PAGE_SIZE, action: action || undefined, resource: resource || undefined, resourceId: record || undefined, search: search || undefined,
    from: from || undefined, through: through || undefined,
  });

  return (
    <div>
      <PageHeader title="Activity log" description="Review who made a change, when it happened, and how field values changed." actions={
        <Button type="button" variant="outline" onClick={reload}><RotateCw aria-hidden="true" className="size-4" /> Refresh</Button>
      } />
      <section aria-label="Activity filters" className={`${cardClass} mb-4 space-y-3 p-4`}>
        <div className="grid gap-3 min-[380px]:grid-cols-2 lg:grid-cols-4">
          <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-700">
            Action
            <select value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }} className={filterClass}>
              <option value="">All actions</option>
              {Object.entries(ACTIONS).map(([value, entry]) => <option key={value} value={value}>{entry.label}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-700">
            Section
            <select value={resource} onChange={(e) => { setResource(e.target.value); setPage(1); }} className={filterClass}>
              <option value="">All sections</option>
              {resources.map((value) => <option key={value} value={value}>{label(value)}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-700">
            From date (IST)
            <input type="date" value={from} max={through || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className={filterClass} />
          </label>
          <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-700">
            Through date (IST)
            <input type="date" value={through} min={from || undefined} onChange={(e) => { setThrough(e.target.value); setPage(1); }} className={filterClass} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox value={searchInput} onChange={(value) => { setSearchInput(value); setPage(1); }} placeholder="Search by email or record ID" />
          {record && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="wrap-anywhere rounded-lg bg-violet-50 px-2.5 py-1.5 text-xs text-violet-900">Record <span className="font-mono">{record}</span></span>
              <Link href={resource ? `/dashboard/audit-logs?${new URLSearchParams({ resource })}` : '/dashboard/audit-logs'} className="font-medium text-violet-700 hover:underline">Show all records</Link>
            </div>
          )}
        </div>
      </section>

      {error ? <ErrorBlock message={error} /> : !data ? <LoadingBlock /> : data.meta.total === 0 ? (
        <EmptyState icon={History} message="No activity matches these filters." />
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
          <ul aria-label="Activity entries" className="divide-y divide-slate-100 md:hidden">
            {data.items.map((entry) => (
              <li key={entry._id} className="space-y-2 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-950">{label(entry.resource)}</h2>
                  <ActionBadge action={entry.action} />
                </div>
                <div className="text-xs leading-relaxed text-slate-600">
                  <p className="wrap-anywhere">{entry.userEmail || entry.user?.email || 'System'}</p>
                  <ActivityTime date={entry.createdAt} />
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => setSelected(entry)}>View details</Button>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/80">
                <tr>
                  {['When', 'User', 'Action', 'Section', 'Record', 'Details'].map((heading) => <th key={heading} scope="col" className={thClass}>{heading}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.items.map((entry) => (
                  <tr key={entry._id} className={rowClass}>
                    <td className={`${tdClass} whitespace-nowrap text-slate-600`}><ActivityTime date={entry.createdAt} /></td>
                    <td className={tdClass}>
                      {entry.user?.name && <span className="block font-medium text-slate-900">{entry.user.name}</span>}
                      <span className="block text-xs text-slate-600">{entry.userEmail || entry.user?.email || 'System'}</span>
                    </td>
                    <td className={tdClass}><ActionBadge action={entry.action} /></td>
                    <td className={`${tdClass} whitespace-nowrap text-slate-700`}>{label(entry.resource)}</td>
                    <td className={`${tdClass} whitespace-nowrap text-xs text-slate-600`}>
                      {entry.resourceId ? <span className="font-mono">{entry.resourceId}</span> : entry.relatedRecordIds?.length ? `${entry.relatedRecordIds.length} records` : '—'}
                    </td>
                    <td className={tdClass}><Button type="button" variant="outline" size="sm" onClick={() => setSelected(entry)}>View details</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onPage={setPage} noun="entries" />
        </div>
      )}
      {selected && <ActivityDetails key={selected._id} entry={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function ActivityRoute() {
  const params = useSearchParams();
  const resource = params.get('resource') ?? '';
  const record = params.get('record') ?? '';
  return <AuditLogs key={`${resource}:${record}`} initialResource={resource} record={record} />;
}

export default function AuditLogsPage() {
  return <Suspense fallback={<LoadingBlock />}><ActivityRoute /></Suspense>;
}
