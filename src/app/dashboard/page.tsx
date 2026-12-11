'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown, ArrowUpRight, FileText, FolderOpen, Gauge, Headphones, Inbox, LayoutGrid, Mail, Newspaper, PenSquare, Send, Settings,
} from 'lucide-react';
import { cardClass, formatDateTime, Pagination } from '@/components/admin/kit';
import { api, type Paginated } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import styles from './dashboard.module.css';

const LEAD_TYPES = [
  { resource: 'quote-requests', label: 'Quote requests', singular: 'Quote request', icon: FileText, tone: 'violet' },
  { resource: 'contact-enquiries', label: 'Contact enquiries', singular: 'Contact enquiry', icon: Mail, tone: 'blue' },
  { resource: 'support-requests', label: 'Support requests', singular: 'Support request', icon: Headphones, tone: 'amber' },
] as const;

type LeadType = (typeof LEAD_TYPES)[number];

const CONTENT = [
  { resource: 'services', label: 'Services', icon: LayoutGrid },
  { resource: 'portfolio', label: 'Portfolio', icon: FolderOpen },
  { resource: 'blog', label: 'Blog posts', icon: Newspaper },
] as const;

const QUICK_ACTIONS = [
  { href: '/dashboard/content/blog/new', label: 'Write a blog post', icon: PenSquare, resource: 'blog', permission: 'create' },
  { href: '/dashboard/content/portfolio/new', label: 'Add a portfolio project', icon: FolderOpen, resource: 'portfolio', permission: 'create' },
  { href: '/dashboard/seo', label: 'Review SEO scores', icon: Gauge, resource: 'seo-pages', permission: 'read' },
  { href: '/dashboard/site/settings', label: 'Site settings', icon: Settings, resource: 'settings', permission: 'read' },
] as const;

const LEAD_STATUSES = [
  { key: 'new', label: 'New', color: '#754be8', badge: 'bg-violet-100 text-violet-800' },
  { key: 'in-progress', label: 'In progress', color: '#387ad8', badge: 'bg-blue-100 text-blue-800' },
  { key: 'resolved', label: 'Resolved', color: '#128569', badge: 'bg-emerald-100 text-emerald-800' },
  { key: 'closed', label: 'Closed', color: '#71809a', badge: 'bg-slate-100 text-slate-700' },
  { key: 'spam', label: 'Spam', color: '#dd5971', badge: 'bg-rose-100 text-rose-800' },
] as const;

type LeadStatus = (typeof LEAD_STATUSES)[number]['key'];

interface LeadStats {
  total: number;
  byStatus: Record<LeadStatus, number>;
}

interface RecentLead {
  _id: string;
  resource: LeadType['resource'];
  name?: string;
  headline?: string;
  status?: string;
  createdAt?: string;
}

const ICON_TONES = {
  violet: 'bg-violet-100 text-violet-700',
  blue: 'bg-blue-100 text-blue-700',
  amber: 'bg-amber-100 text-amber-800',
  emerald: 'bg-emerald-100 text-emerald-800',
};

const numberFormat = new Intl.NumberFormat('en-IN');
const formatCount = (count?: number | null) => count == null ? '—' : numberFormat.format(count);
const sectionHeading = 'text-[16px] font-medium tracking-[-0.02em] text-slate-900';
const focusRing = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-600';

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardPage() {
  const { user, can } = useAuth();
  const [leadStats, setLeadStats] = useState<Partial<Record<LeadType['resource'], LeadStats | null>>>({});
  const [counts, setCounts] = useState<Partial<Record<(typeof CONTENT)[number]['resource'] | 'newsletter', number | null>>>({});
  const [recent, setRecent] = useState<{ page: number; result: Paginated<RecentLead> | null } | null>(null);
  const [page, setPage] = useState(1);
  const [retry, setRetry] = useState(0);
  const allowedLeads = LEAD_TYPES.filter(({ resource }) => can(resource, 'read'));
  const hasLeads = allowedLeads.length > 0;
  const recentLoading = recent?.page !== page;

  useEffect(() => {
    let alive = true;
    const allowedLeads = LEAD_TYPES.filter(({ resource }) => can(resource, 'read'));
    const allowedContent = CONTENT.filter(({ resource }) => can(resource, 'read'));

    Promise.all(allowedLeads.map(({ resource }) => api<LeadStats>(`/${resource}/stats`).catch(() => null))).then(
      (stats) => alive && setLeadStats(Object.fromEntries(allowedLeads.map(({ resource }, index) => [resource, stats[index]]))),
    );

    const countOf = (resource: string, query: Record<string, string>) =>
      api<Paginated<unknown>>(`/${resource}`, { query: { limit: 1, ...query } }).then((result) => result.meta.total).catch(() => null);
    const countRequests = allowedContent.map(async ({ resource }) =>
      [resource, await countOf(resource, { status: 'published', view: 'summary' })] as const,
    );
    Promise.all([
      ...countRequests,
      ...(can('newsletter', 'read') ? [countOf('newsletter', { isActive: 'true' }).then((count) => ['newsletter', count] as const)] : []),
    ]).then((entries) => alive && setCounts(Object.fromEntries(entries)));

    return () => { alive = false; };
  }, [can]);

  useEffect(() => {
    if (!hasLeads) return;
    let alive = true;
    api<Paginated<RecentLead>>('/leads/recent', { query: { page } }).then((result) => {
      if (!alive) return;
      if (page > result.meta.totalPages) {
        setPage(result.meta.totalPages);
      } else {
        setRecent({ page, result });
      }
    }).catch(() => {
      if (alive) setRecent({ page, result: null });
    });
    return () => { alive = false; };
  }, [hasLeads, page, retry]);

  const allowedContent = CONTENT.filter(({ resource }) => can(resource, 'read'));
  const actions = QUICK_ACTIONS.filter(({ resource, permission }) => can(resource, permission));
  const statsReady = allowedLeads.every(({ resource }) => leadStats[resource] != null);
  const statusTotals = LEAD_STATUSES.map((status) => ({
    ...status,
    count: allowedLeads.reduce((count, { resource }) => count + (leadStats[resource]?.byStatus[status.key] ?? 0), 0),
  }));
  const totalLeads = statusTotals.reduce((sum, { count }) => sum + count, 0);
  const newLeads = statusTotals[0].count;
  let sweep = 0;
  const segments = statsReady && totalLeads > 0 ? statusTotals.filter(({ count }) => count > 0).map(({ color, count }) => {
    const start = sweep;
    sweep += count / totalLeads * 100;
    return `${color} ${start}% ${sweep}%`;
  }) : [];

  const metrics = [
    ...allowedLeads.map(({ resource, label, icon, tone }) => ({
      resource, label, icon, tone,
      total: leadStats[resource]?.total,
      detail: leadStats[resource] ? `${formatCount(leadStats[resource].byStatus.new ?? 0)} new` : 'Total received',
    })),
    ...(can('newsletter', 'read') ? [{ resource: 'newsletter', label: 'Newsletter', icon: Send, tone: 'emerald' as const, total: counts.newsletter, detail: 'Active subscribers' }] : []),
  ];

  return (
    <div className={`${styles.dashboard} @container`}>
      <section aria-labelledby="dashboard-title" className={`${styles.welcome} flex min-h-[4.5rem] flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-2xl border border-violet-200/80 px-3 py-1.5 sm:gap-x-3 sm:px-5`}>
        <h1 id="dashboard-title" className="min-w-0 basis-full text-base leading-tight font-medium break-words text-[#23203c] sm:flex-1 sm:basis-auto sm:text-lg sm:leading-tight">
          {greeting()}, {user?.name?.trim().split(/\s+/)[0] || 'there'}
        </h1>
        {hasLeads && (
          <>
            <a href="#recent-enquiries" className={`inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg bg-violet-700 px-2.5 text-[12px] font-medium text-white transition-colors hover:bg-violet-800 ${focusRing}`}>
              Recent enquiries <ArrowDown aria-hidden="true" className="size-3.5" />
            </a>
            <div className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-lg border border-white bg-white/75 px-2 shadow-sm shadow-violet-950/5 sm:px-2.5">
              <Inbox aria-hidden="true" className="hidden size-4 shrink-0 text-violet-700 min-[360px]:block" />
              <span className="text-[11px] leading-tight font-medium text-[#5d5075]">New enquiries</span>
              <span className="text-[17px] leading-none font-normal tracking-tight text-violet-900 tabular-nums">{formatCount(statsReady ? newLeads : null)}</span>
            </div>
          </>
        )}
      </section>

      {metrics.length > 0 && (
        <section aria-label="Dashboard totals" className={`${cardClass} ${styles.metrics} grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-px overflow-hidden`}>
          {metrics.map(({ resource, label, icon: Icon, tone, total, detail }) => (
            <Link key={resource} href={`/dashboard/${resource}`} className={`flex min-h-[4.375rem] min-w-0 items-center gap-1.5 bg-white px-2 py-1.5 transition-colors hover:bg-violet-50/65 @min-[56rem]:gap-3 @min-[56rem]:px-3.5 @min-[56rem]:py-2 ${focusRing}`}>
              <span className="flex min-w-0 flex-1 flex-col items-start gap-1 min-[360px]:flex-row min-[360px]:items-center min-[360px]:gap-1.5 @min-[56rem]:gap-3">
                <span className={`grid size-5 shrink-0 place-items-center rounded-lg min-[360px]:size-7 @min-[56rem]:size-8 ${ICON_TONES[tone]}`}>
                  <Icon aria-hidden="true" className="size-3 min-[360px]:size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] leading-tight font-medium break-words text-slate-700 @min-[56rem]:text-[12px]">{label}</span>
                  <span className="mt-0.5 block text-[10px] leading-tight break-words text-slate-500 @min-[56rem]:text-[11px]">{detail}</span>
                </span>
              </span>
              <span className="shrink-0 text-right text-[17px] leading-none font-normal tracking-tight text-slate-900 tabular-nums min-[360px]:text-xl @min-[56rem]:border-l @min-[56rem]:border-slate-200/80 @min-[56rem]:pl-3 @min-[56rem]:text-2xl @min-[56rem]:leading-none">
                <span className="sr-only">Total </span>{formatCount(total)}
              </span>
            </Link>
          ))}
        </section>
      )}

      <div className={styles.dashboardGrid}>
        {hasLeads && (
          <section id="recent-enquiries" aria-labelledby="recent-enquiries-title" aria-busy={recentLoading} className={`${cardClass} ${styles.recentPanel} overflow-hidden`}>
            <h2 id="recent-enquiries-title" className={`${sectionHeading} ${styles.recentHeading} border-b border-slate-100 px-4 py-3`}>Recent enquiries</h2>
            {recent?.result && recent.result.items.length > 0 ? (
              <>
                {recentLoading && <span className="sr-only" role="status">Loading enquiries…</span>}
                <ul className={`${styles.recentList} divide-y divide-slate-100`}>
                  {recent.result.items.map((lead) => {
                    const source = LEAD_TYPES.find(({ resource }) => resource === lead.resource);
                    if (!source) return null;
                    const status = LEAD_STATUSES.find(({ key }) => key === lead.status);
                    const Icon = source.icon;
                    const subject = [source.singular, lead.headline?.trim()].filter(Boolean).join(' · ');
                    return (
                      <li key={`${lead.resource}-${lead._id}`}>
                        <Link href={`/dashboard/${lead.resource}?${new URLSearchParams({ id: lead._id })}`} className={`${styles.recentRow} flex min-h-13 items-center gap-2.5 px-3.5 py-2 transition-colors hover:bg-violet-50/70 sm:px-4 ${focusRing}`}>
                          <span className={`${styles.recentIcon} grid size-8 shrink-0 place-items-center rounded-lg ${ICON_TONES[source.tone]}`}><Icon aria-hidden="true" className="size-4" /></span>
                          <span className="min-w-0 flex-1">
                            <span className={`${styles.recentName} block text-sm leading-snug font-medium break-words text-slate-900`} title={lead.name}>{lead.name?.trim() || 'Unknown sender'}</span>
                            <span className={`${styles.recentSubject} block text-[12px] leading-snug break-words text-slate-500`} title={subject}>{subject}</span>
                          </span>
                          <span className={`${styles.recentMeta} flex shrink-0 flex-col items-end gap-1`}>
                            {status && <span className={`${styles.statusBadge} rounded-full px-2 py-0.5 text-[11px] font-medium ${status.badge}`}>{status.label}</span>}
                            {lead.createdAt && (
                              <time dateTime={lead.createdAt} className="text-right text-[10px] leading-snug whitespace-nowrap text-slate-500 sm:text-[11px]">
                                <span className="sm:hidden">{new Date(lead.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span>
                                <span className="hidden sm:inline">{formatDateTime(lead.createdAt)}</span>
                              </time>
                            )}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Pagination meta={recent.result.meta} onPage={setPage} noun="enquiries" className={styles.recentPagination} />
              </>
            ) : recentLoading ? (
              <div role="status" className="flex min-h-40 flex-1 items-center justify-center px-4 py-5 text-sm text-slate-500">Loading enquiries…</div>
            ) : (
              <div className="grid min-h-40 flex-1 place-content-center justify-items-center gap-1.5 px-4 py-5 text-center">
                <span className="grid size-12 place-items-center rounded-2xl bg-violet-50 text-violet-700"><Inbox aria-hidden="true" className="size-5" /></span>
                {recent?.result ? (
                  <>
                    <h3 className="text-sm font-medium text-slate-900">No enquiries yet</h3>
                    <p className="text-[13px] leading-relaxed text-slate-500">Website form submissions will appear here.</p>
                  </>
                ) : (
                  <>
                    <h3 className="text-sm font-medium text-slate-900">Enquiries unavailable</h3>
                    <button type="button" onClick={() => { setRecent(null); setRetry((count) => count + 1); }} className={`rounded-lg px-2 py-1 text-sm font-medium text-violet-700 hover:bg-violet-50 ${focusRing}`}>Try again</button>
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {(hasLeads || allowedContent.length > 0 || actions.length > 0) && (
          <div className={styles.dashboardStack}>
            {hasLeads && (
              <section aria-labelledby="lead-pipeline-title" className={`${cardClass} ${styles.sidePanel} p-3`}>
                <h2 id="lead-pipeline-title" className={sectionHeading}>Lead pipeline</h2>
                <div className="mt-1.5 flex flex-1 items-center gap-3">
                  <div
                    className={styles.leadChart}
                    style={segments.length ? { background: `conic-gradient(${segments.join(', ')})` } : undefined}
                  >
                    <div className={styles.chartLabel}>
                      <span className="text-center text-lg leading-none font-normal tracking-tight break-all text-slate-900 tabular-nums">{formatCount(statsReady ? totalLeads : null)}</span>
                      <span className="text-[10px] leading-tight font-medium text-slate-500">Total leads</span>
                    </div>
                  </div>
                  <ul className="min-w-0 flex-1 space-y-0.5">
                    {statusTotals.map(({ key, label, color, count }) => (
                      <li key={key} className="flex items-center justify-between gap-2 text-[12px] leading-4">
                        <span className="flex items-center gap-1.5 font-medium text-slate-600">
                          <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />{label}
                        </span>
                        <span className="font-normal text-slate-900 tabular-nums">{formatCount(statsReady ? count : null)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {allowedContent.length > 0 && (
              <section aria-labelledby="published-content-title" className={`${cardClass} overflow-hidden`}>
                <h2 id="published-content-title" className={`${sectionHeading} ${styles.publishedHeading} px-3 pt-2.5 pb-1`}>Published content</h2>
                <ul className={`${styles.publishedList} divide-y divide-slate-100 px-2 pb-1`}>
                  {allowedContent.map(({ resource, label, icon: Icon }) => (
                    <li key={resource}>
                      <Link href={`/dashboard/content/${resource}`} className={`${styles.publishedRow} flex min-h-11 items-center gap-2.5 rounded-lg px-1 py-0.5 text-[13px] transition-colors hover:bg-violet-50/70 sm:min-h-8 ${focusRing}`}>
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600 sm:size-6"><Icon aria-hidden="true" className="size-4" /></span>
                        <span className="min-w-0 flex-1 font-medium text-slate-700">{label}</span>
                        <span className="font-normal text-slate-900 tabular-nums">{formatCount(counts[resource])}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {actions.length > 0 && (
              <section aria-labelledby="quick-actions-title" className={`${cardClass} ${styles.sidePanel} p-3`}>
                <h2 id="quick-actions-title" className={sectionHeading}>Quick actions</h2>
                <ul className={`${styles.quickActions} mt-1.5 grid gap-1`}>
                  {actions.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link href={href} className={`group flex min-h-11 items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[12px] leading-tight font-medium text-slate-700 transition-colors hover:bg-violet-50 hover:text-violet-800 sm:min-h-9 ${focusRing}`}>
                        <Icon aria-hidden="true" className="size-4 shrink-0 text-violet-700" />
                        <span className="flex-1">{label}</span>
                        <ArrowUpRight aria-hidden="true" className="hidden size-3.5 shrink-0 text-slate-400 group-hover:text-violet-700 2xl:block" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
