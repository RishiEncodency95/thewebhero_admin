'use client';

import { useEffect, useId, useMemo } from 'react';
import { cardClass } from '@/components/admin/kit';
import { type Doc, type FieldDef, isUnsaved, isWideField, withAutoSlug } from '@/lib/cms';
import { FieldInput } from './FieldInput';

interface ContentFormProps {
  resource: string;
  fields: FieldDef[];
  value: Doc;
  onChange: (update: (current: Doc) => Doc) => void;
  errors: Record<string, string>;
  initialGroup?: string;
  disabled?: boolean;
}

const GROUP_ORDER = [
  'Basics', 'General', 'Brand', 'Hero', 'Stats', 'About', 'Content', 'Details', 'Related',
  'Services', 'Featured service', 'Solutions', 'Industries', 'Technologies & Projects',
  'Values & culture', 'Process', 'Why us & Testimonials', 'Blog & FAQ', 'Call to action',
  'Contact', 'SEO defaults', 'Analytics', 'Notifications', 'SEO', 'Publish',
];
const groupRank = (group: string) => {
  const rank = GROUP_ORDER.indexOf(group);
  return rank === -1 ? GROUP_ORDER.length : rank;
};

export function ContentForm({ resource, fields, value, onChange, errors, initialGroup, disabled }: ContentFormProps) {
  const id = useId();
  const groups = useMemo(() => {
    const map = new Map<string, FieldDef[]>();
    for (const field of fields) {
      const group = field.group ?? 'General';
      if (!map.has(group)) map.set(group, []);
      map.get(group)?.push(field);
    }
    return [...map.entries()].sort(([a], [b]) => groupRank(a) - groupRank(b));
  }, [fields]);

  const linkId = (index: number) => `${id}-group-${index}`;
  const invalidFields = new Set(Object.keys(errors).map((path) => path.split('.')[0]));
  const errorGroup = groups.findIndex(([, items]) => items.some((field) => invalidFields.has(field.key)));
  const initial = groups.findIndex(([group]) => group === initialGroup);
  const initialTarget = initial >= 0 ? linkId(initial) : null;
  const errorTarget = errorGroup >= 0 ? linkId(errorGroup) : null;

  useEffect(() => {
    if (initialTarget) document.getElementById(initialTarget)?.scrollIntoView({ block: 'start' });
  }, [initialTarget]);

  useEffect(() => {
    if (errorTarget) document.getElementById(errorTarget)?.scrollIntoView({ block: 'start' });
  }, [errorTarget, errors]);

  return (
    <div className="min-w-0 space-y-4">
      {errors._form && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{errors._form}</p>}
      {groups.length > 1 && (
        <nav aria-label="Form sections" className={`${cardClass} flex flex-wrap gap-1.5 p-2.5`}>
          {groups.map(([group, items], index) => (
            <a key={group} href={`#${linkId(index)}`} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              items.some((field) => invalidFields.has(field.key)) ? 'bg-red-50 text-red-800 hover:bg-red-100' : 'bg-violet-50 text-violet-800 hover:bg-violet-100'
            }`}>
              {group}{items.some((field) => invalidFields.has(field.key)) && <span className="sr-only"> has errors</span>}
            </a>
          ))}
        </nav>
      )}
      {groups.map(([group, items], index) => (
        <section key={group} id={linkId(index)} aria-labelledby={`${linkId(index)}-title`} className={cardClass}>
          <h2 id={`${linkId(index)}-title`} className="rounded-t-2xl border-b border-slate-100 bg-slate-50/70 px-4 py-3.5 text-base font-semibold text-slate-900 sm:px-5">{group}</h2>
          <fieldset disabled={disabled} className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 p-4 sm:p-5 lg:grid-cols-2">
            {items.map((field) => (
              <div key={field.key} className={isWideField(field) ? 'min-w-0 lg:col-span-2' : 'min-w-0'}>
                <FieldInput field={field} path={field.key} errors={errors} disabled={disabled} value={value[field.key]} doc={value} resource={resource}
                  onChange={(next) => { if (!disabled) onChange((current) => withAutoSlug(current, fields, field.key, next, isUnsaved(current))); }} />
              </div>
            ))}
          </fieldset>
        </section>
      ))}
    </div>
  );
}
