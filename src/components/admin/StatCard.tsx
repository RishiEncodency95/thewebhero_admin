import React from 'react';

export interface ModuleStat {
  title: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

export function StatCard({ title, value, icon: Icon, color }: ModuleStat) {
  return (
    <div className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2 py-1.5 shadow-sm">
      <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-lg" style={{ backgroundColor: `${color}15`, color }}>
        <Icon className="size-3.5" />
      </span>
      <span className="min-w-0 flex-1 text-xs leading-4 font-medium wrap-break-word text-slate-700">{title}</span>
      <span className="shrink-0 text-lg leading-none font-semibold text-slate-950 tabular-nums">{value}</span>
    </div>
  );
}
