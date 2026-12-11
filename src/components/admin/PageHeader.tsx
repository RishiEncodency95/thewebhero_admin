import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Breadcrumb trail above the title, e.g. [{ label: 'Services', href: '/dashboard/content/services' }]. */
  crumbs?: { label: string; href?: string }[];
  /** Buttons on the right. */
  actions?: React.ReactNode;
  compact?: boolean;
}

/** The single header style used at the top of every admin screen. */
export function PageHeader({ title, description, crumbs, actions, compact = false }: PageHeaderProps) {
  return (
    <header className={`flex justify-between ${compact ? 'items-end gap-2' : 'mb-5 flex-col gap-3 sm:flex-row sm:items-end'}`}>
      <div className="min-w-0">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-1 text-slate-500 ${compact ? 'mb-0.5 text-xs' : 'mb-1.5 text-[12.5px]'}`}>
            {crumbs.map((c, i) => (
              <React.Fragment key={`${c.label}-${i}`}>
                {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-300" />}
                {c.href ? (
                  <Link href={c.href} className="hover:text-violet-700">
                    {c.label}
                  </Link>
                ) : (
                  <span className="font-medium text-slate-700">{c.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className={`leading-tight font-semibold tracking-tight wrap-break-word text-slate-950 ${compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`}>{title}</h1>
        {description && <p className={`max-w-3xl text-slate-600 ${compact ? 'mt-0.5 text-xs leading-snug sm:text-[13px]' : 'mt-1.5 text-sm leading-relaxed'}`}>{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
