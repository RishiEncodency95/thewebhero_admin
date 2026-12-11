'use client';

import Link from 'next/link';
import { History } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { iconButtonClass } from './kit';

export function ActivityLink({ resource, record, iconOnly = false }: { resource: string; record?: string; iconOnly?: boolean }) {
  const { can } = useAuth();
  if (!can('audit-logs', 'read')) return null;

  const query = new URLSearchParams({ resource });
  if (record) query.set('record', record);
  return (
    <Link
      href={`/dashboard/audit-logs?${query}`}
      aria-label="Activity history"
      title={iconOnly ? 'Activity history' : undefined}
      className={iconOnly ? iconButtonClass : 'inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-violet-800 hover:bg-violet-50'}
    >
      <History aria-hidden="true" className="size-4" />
      {!iconOnly && 'Activity history'}
    </Link>
  );
}
