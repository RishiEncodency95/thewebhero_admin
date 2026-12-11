'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown, ArrowUpRight, FileText, FolderOpen, Gauge, Headphones, History, Inbox, LayoutGrid, Mail, Newspaper, PenSquare, Send, Settings,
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
const sectionHeading = 'text-base font-semibold tracking-tight text-slate-900';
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
  const [view, setView] = useState<'overview' | 'enquiries' | 'website'>('overview');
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
  const views = [
    { key: 'overview', label: 'Overview', available: hasLeads || metrics.length > 0 },
    { key: 'enquiries', label: 'Enquiries', available: hasLeads },
    { key: 'website', label: 'Website', available: allowedContent.length > 0 || actions.length > 0 },
  ] as const;
  const availableViews = views.filter(({ available }) => available);
  const activeView = availableViews.find(({ key }) => key === view)?.key ?? availableViews[0]?.key;

  return (
    <div className={`${styles.dashboard} @container`} data-view={activeView}>
      <section aria-labelledby="dashboard-title" className={`${styles.welcome} flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-2xl border border-violet-200/80 px-3 py-0.5 @min-[27rem]:py-1 sm:px-4`}>
        <h1 id="dashboard-title" className="min-w-0 flex-1 text-base leading-5 font-semibold tracking-tight wrap-break-word text-slate-950 @min-[42rem]:text-[22px] @min-[42rem]:leading-7">
          {greeting()}, {user?.name?.trim().split(/\s+/)[0] || 'there'}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {can('audit-logs', 'read') && (
            <Link href="/dashboard/audit-logs" className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 text-xs font-medium text-violet-800 hover:bg-violet-50 ${focusRing}`}>
              <History aria-hidden="true" className="size-4" /> Activity log
            </Link>
          )}
          {hasLeads && (
            <a href="#recent-enquiries" className={`${styles.enquiriesLink} min-h-8 items-center gap-1.5 rounded-lg bg-violet-700 px-2.5 text-xs font-medium text-white transition-colors hover:bg-violet-800 ${focusRing}`}>
              Recent enquiries <ArrowDown aria-hidden="true" className="size-3.5" />
            </a>
          )}
        </div>
      </section>

      {availableViews.length > 1 && (
        <nav aria-label="Dashboard views" className={`${styles.viewSelector} gap-1 rounded-xl border border-slate-200 bg-white p-1`}>
          {availableViews.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={activeView === key} onClick={() => setView(key)} className="min-h-8 flex-1 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 aria-pressed:bg-violet-50 aria-pressed:text-violet-800">
              {label}
            </button>
          ))}
        </nav>
      )}

      {metrics.length > 0 && (
        <section aria-label="Dashboard totals" className={`${styles.dashboardTotals} grid grid-cols-2 gap-2 @min-[23rem]:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] @min-[42rem]:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]`}>
          {metrics.map(({ resource, label, icon: Icon, tone, total, detail }) => (
            <Link key={resource} href={`/dashboard/${resource}`} className={`${cardClass} ${focusRing} flex min-h-15 min-w-0 items-center gap-1.5 px-2 py-1.5 transition-colors hover:border-violet-300 hover:bg-violet-50/30 @min-[55rem]:gap-2.5 @min-[55rem]:px-3`}>
              <span className={`hidden size-6 shrink-0 place-items-center rounded-lg min-[360px]:grid @min-[55rem]:size-8 ${ICON_TONES[tone]}`}><Icon aria-hidden="true" className="size-3.5 @min-[55rem]:size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs leading-4 font-medium wrap-break-word text-slate-800 @min-[55rem]:text-sm">{label}</span>
                <span className="block text-[11px] leading-3.5 text-slate-600 @min-[55rem]:text-xs">{detail}</span>
              </span>
              <span className="shrink-0 text-lg leading-none font-semibold tracking-tight text-slate-950 tabular-nums sm:text-xl">
                <span className="sr-only">Total </span>{formatCount(total)}
              </span>
            </Link>
          ))}
        </section>
      )}

      <div className={styles.dashboardGrid}>
        {hasLeads && (
          <section id="recent-enquiries" aria-labelledby="recent-enquiries-title" aria-busy={recentLoading} className={`${styles.recentEnquiries} ${cardClass} min-w-0 overflow-hidden`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-1.5">
              <h2 id="recent-enquiries-title" className={sectionHeading}>Recent enquiries</h2>
              {statsReady && <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-800">{formatCount(newLeads)} new</span>}
            </div>
            {recent?.result && recent.result.items.length > 0 ? (
              <>
                {recentLoading && <span className="sr-only" role="status">Loading enquiries…</span>}
                <ul className="divide-y divide-slate-100">
                  {recent.result.items.map((lead) => {
                    const source = LEAD_TYPES.find(({ resource }) => resource === lead.resource);
                    if (!source) return null;
                    const status = LEAD_STATUSES.find(({ key }) => key === lead.status);
                    const Icon = source.icon;
                    const subject = [source.singular, lead.headline?.trim()].filter(Boolean).join(' · ');
                    return (
                      <li key={`${lead.resource}-${lead._id}`}>
                        <Link href={`/dashboard/${lead.resource}?${new URLSearchParams({ id: lead._id })}`} className={`${styles.enquiryRow} flex min-h-11 items-center gap-2 px-3 py-1 transition-colors hover:bg-violet-50/70 ${focusRing}`}>
                          <span className={`grid size-7 shrink-0 place-items-center rounded-lg ${ICON_TONES[source.tone]}`}><Icon aria-hidden="true" className="size-4" /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm leading-4 font-medium text-slate-900" title={lead.name}>{lead.name?.trim() || 'Unknown sender'}</span>
                            <span className="block truncate text-xs leading-4 text-slate-500" title={subject}>{subject}</span>
                          </span>
                          <span className="flex shrink-0 flex-col items-end">
                            {status && <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${status.badge}`}>{status.label}</span>}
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
                <Pagination meta={recent.result.meta} onPage={setPage} noun="enquiries" className={styles.enquiryPagination} compactOnMobile />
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
              <section aria-labelledby="lead-pipeline-title" className={`${styles.leadPipeline} ${cardClass} p-2.5`}>
                <h2 id="lead-pipeline-title" className={sectionHeading}>Lead pipeline</h2>
                <div className="mt-2 flex flex-1 items-center gap-2.5">
                  <div
                    className={styles.leadChart}
                    style={segments.length ? { background: `conic-gradient(${segments.join(', ')})` } : undefined}
                  >
                    <div className={styles.chartLabel}>
                      <span className="text-center text-lg leading-none font-normal tracking-tight break-all text-slate-900 tabular-nums">{formatCount(statsReady ? totalLeads : null)}</span>
                      <span className="text-[10px] leading-tight font-medium whitespace-nowrap text-slate-500">Total leads</span>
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
              <section aria-labelledby="published-content-title" className={`${styles.publishedContent} ${cardClass} overflow-hidden`}>
                <h2 id="published-content-title" className={`${sectionHeading} px-3 pt-2 pb-1`}>Published content</h2>
                <ul className="divide-y divide-slate-100 px-3 pb-1.5">
                  {allowedContent.map(({ resource, label, icon: Icon }) => (
                    <li key={resource}>
                      <Link href={`/dashboard/content/${resource}`} className={`flex min-h-8 items-center gap-2 rounded-lg px-1 py-0.5 text-[13px] transition-colors hover:bg-violet-50/70 ${focusRing}`}>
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
              <section aria-labelledby="quick-actions-title" className={`${styles.quickActionsPanel} ${cardClass} p-2.5`}>
                <h2 id="quick-actions-title" className={sectionHeading}>Quick actions</h2>
                <ul className="mt-1 grid grid-cols-2 gap-1">
                  {actions.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                      <Link href={href} className={`group flex h-full min-h-9 items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[12px] leading-tight font-medium text-slate-700 transition-colors hover:bg-violet-50 hover:text-violet-800 ${focusRing}`}>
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
