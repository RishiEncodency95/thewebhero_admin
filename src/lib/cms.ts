// Types and helpers for the schema-driven CMS screens. Content type
// definitions come from the API (GET /content-types), so adding a field in
// twh_backend/src/content/*.ts automatically adds it to these forms.

export type FieldType =
  | 'text' | 'textarea' | 'markdown' | 'number' | 'boolean' | 'select' | 'slug' | 'url' | 'email'
  | 'image' | 'icon' | 'date' | 'stringList' | 'list' | 'object' | 'refs' | 'seo';

export interface FieldDef {
  key: string;
  type: FieldType;
  label: string;
  help?: string;
  placeholder?: string;
  required?: boolean;
  group?: string;
  options?: { value: string; label: string }[];
  from?: string;
  resource?: string;
  itemLabel?: string;
  rows?: number;
  max?: number;
  min?: number;
  of?: FieldDef[];
}

export interface ContentTypeDef {
  resource: string;
  kind: 'collection' | 'singleton';
  label: string;
  labelPlural: string;
  description?: string;
  titleField: string;
  slugField: string | null;
  summaryField?: string;
  imageField?: string;
  listColumns: string[];
  hasPublicPage: boolean;
  fields: FieldDef[];
}

export type Doc = Record<string, unknown>;

// Wide inputs take a full form row; short ones sit two per row.
const WIDE_TYPES = new Set<FieldType>(['textarea', 'markdown', 'list', 'object', 'stringList', 'refs', 'seo', 'image']);
export const isWideField = (f: FieldDef) => WIDE_TYPES.has(f.type);

/** "Blog post" → "blog post", but acronyms stay: "FAQ" → "FAQ". */
export const lowerLabel = (label: string) => label.split(' ').map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w.toLowerCase())).join(' ');

// The live site in production; the local website (next dev on :3000) while developing.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === 'production' ? 'https://thewebhero.in' : 'http://localhost:3000')
).replace(/\/+$/, '');

export interface UsedOn {
  label: string;
  /** Website path to open, when there is one page to show. */
  href?: string;
}

/** Where each kind of content appears on the website (shown in the admin). */
export const USED_ON: Record<string, UsedOn[]> = {
  services: [
    { label: 'Services page', href: '/services' },
    { label: 'Its own page: /services/{slug}' },
    { label: 'Header menu → Services' },
    { label: 'Footer → Services (featured first)', href: '/#footer' },
    { label: 'Get a Quote → service options', href: '/get-a-quote' },
  ],
  solutions: [
    { label: 'Solutions page', href: '/solutions' },
    { label: 'Its own page: /solutions/{slug}' },
    { label: 'Header menu → Solutions' },
    { label: 'Footer → Solutions (featured first)', href: '/#footer' },
  ],
  technologies: [
    { label: 'Technologies page', href: '/technologies' },
    { label: 'Its own page: /technologies/{slug}' },
    { label: 'Header menu → Technologies' },
  ],
  industries: [
    { label: 'Industries page', href: '/industries' },
    { label: 'Its own page: /industries/{slug}' },
    { label: 'Header menu → Industries' },
  ],
  categories: [
    { label: 'Groups on the Services, Solutions, Technologies and Industries pages', href: '/services' },
    { label: 'Columns of the header mega menus' },
  ],
  'business-needs': [{ label: 'Solutions page → solutions by business need', href: '/solutions' }],
  portfolio: [
    { label: 'Portfolio page', href: '/portfolio' },
    { label: 'Its own page: /portfolio/{slug}' },
    { label: 'Home page → Featured Projects', href: '/' },
  ],
  blog: [
    { label: 'Blog page', href: '/blog' },
    { label: 'Its own page: /blog/{slug}' },
    { label: 'Home page → Latest Insights', href: '/' },
    { label: 'Other articles → Popular reads & Previous/Next' },
  ],
  team: [
    { label: 'Team page', href: '/company/team' },
    { label: 'Company and About pages', href: '/company/about' },
  ],
  careers: [
    { label: 'Careers page', href: '/company/careers' },
    { label: 'Its own page: /company/careers/{slug}' },
    { label: 'Company and Culture pages', href: '/company/culture' },
  ],
  testimonials: [{ label: 'Home page → Testimonials (published ones only)', href: '/' }],
  faqs: [
    { label: 'Home page FAQ (Page = Home)', href: '/' },
    { label: 'Get a Quote FAQ (Page = Get a quote)', href: '/get-a-quote' },
    { label: 'Contact FAQ (Page = Contact)', href: '/contact' },
  ],
  locations: [
    { label: 'Its own page: /locations/city|country/{slug}' },
    { label: 'Footer → Top cities / Top countries', href: '/#footer' },
  ],
  'seo-pages': [{ label: 'Search title, description and share image of fixed pages (Home, Contact, Blog…)' }],
  settings: [
    { label: 'Every page: top bar, header, footer and Google schema', href: '/' },
    { label: 'Contact page', href: '/contact' },
    { label: 'Floating WhatsApp / Call / social buttons' },
  ],
  company: [
    { label: 'Company overview', href: '/company' },
    { label: 'About us', href: '/company/about' },
    { label: 'Our process', href: '/company/process' },
    { label: 'Why choose us', href: '/company/why-us' },
    { label: 'Culture', href: '/company/culture' },
    { label: 'Careers page', href: '/company/careers' },
  ],
  'home-page': [{ label: 'Home page', href: '/' }],
};

/** Where a record lives on the website (mirrors publicPath in the backend content modules). */
export function publicPath(resource: string, doc: Doc): string | null {
  const slug = doc.slug as string | undefined;
  if (resource === 'seo-pages') return (doc.path as string) || null;
  if (!slug) return null;
  const prefixes: Record<string, string> = {
    services: '/services/',
    solutions: '/solutions/',
    technologies: '/technologies/',
    industries: '/industries/',
    portfolio: '/portfolio/',
    blog: '/blog/',
    careers: '/company/careers/',
  };
  if (resource === 'locations') return doc.type ? `/locations/${doc.type}/${slug}` : null;
  return prefixes[resource] ? `${prefixes[resource]}${slug}` : null;
}

export function isExcludedPortfolioPath(path: string | null): boolean {
  return /^\/?portfolio\/+(?:citycalls|helpnow)(?:-|\/|$)/i.test(path?.trim() ?? '');
}

/** "My Blog Post!" -> "my-blog-post" (same rules as the API). */
export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 150);

/** While typing a slug: lowercase, hyphens only (a trailing hyphen is allowed so words can be added). */
export const cleanSlugInput = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-').replace(/^-+/, '').slice(0, 150);

/** A record that has never been saved (no id yet). */
export const isUnsaved = (doc: Doc) => !doc._id && !doc.id;

/**
 * Sets `key` on `record` and keeps any slug generated from it in sync, as long
 * as the slug is still "automatic" (empty, or exactly what the old value
 * produced). Only for records that were never saved: changing a live page's
 * slug would change its URL.
 */
export function withAutoSlug(record: Doc, fields: FieldDef[], key: string, value: unknown, unsaved: boolean): Doc {
  const next: Doc = { ...record, [key]: value };
  const follow = (slugKey: string) => {
    const current = String(record[slugKey] ?? '');
    if (!current || current === slugify(String(record[key] ?? ''))) next[slugKey] = slugify(String(value ?? ''));
  };
  for (const f of fields) {
    // The record's own URL slug: only before the first save.
    if (f.type === 'slug' && f.from === key && unsaved) follow(f.key);
    // Companion slugs such as categorySlug / industrySlug follow their label field.
    if (f.type === 'text' && f.key === `${key}Slug`) follow(f.key);
  }
  return next;
}

/** Empty value for a field, used for new records and new list rows. */
export function emptyValue(field: FieldDef): unknown {
  switch (field.type) {
    case 'boolean':
      return false;
    case 'number':
      return null;
    case 'stringList':
    case 'list':
    case 'refs':
      return [];
    case 'object':
      return emptyRecord(field.of ?? []);
    case 'seo':
      return {};
    case 'select':
      return field.key === 'status' ? 'draft' : field.required ? field.options?.[0]?.value ?? '' : '';
    default:
      return '';
  }
}

export function emptyRecord(fields: FieldDef[]): Doc {
  return Object.fromEntries(fields.map((f) => [f.key, emptyValue(f)]));
}

/** Immutable set by path, e.g. setIn(doc, ['seo', 'title'], 'x'). */
export function setIn(obj: unknown, path: (string | number)[], value: unknown): unknown {
  if (!path.length) return value;
  const [head, ...rest] = path;
  if (Array.isArray(obj)) {
    const copy = [...obj];
    copy[head as number] = setIn(copy[head as number], rest, value);
    return copy;
  }
  const base = (obj && typeof obj === 'object' ? obj : {}) as Doc;
  return { ...base, [head]: setIn(base[head as string], rest, value) };
}

/** Fields the API owns and that must not be sent back on save. */
const SERVER_FIELDS = ['_id', 'id', 'createdAt', 'updatedAt', 'key'];
export function toPayload(doc: Doc, previous?: Doc | null): Doc {
  return Object.fromEntries(Object.entries(doc).filter(([key, value]) =>
    !SERVER_FIELDS.includes(key) && (!previous || JSON.stringify(value) !== JSON.stringify(previous[key])),
  ));
}

// ── SEO scoring (shared by the editor and the SEO Center) ─────────────────

export interface SeoValue {
  title?: string;
  description?: string;
  focusKeyword?: string;
  keywords?: string[];
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogImageAlt?: string;
  noindex?: boolean;
  nofollow?: boolean;
  structuredData?: string;
}

export interface SeoCheck {
  level: 'good' | 'warn' | 'bad';
  message: string;
  advisory?: boolean;
}

/** Checks in the spirit of Yoast/RankMath. Content title/summary are the fallbacks the site uses. */
export function analyseSeo(input: { seo?: SeoValue; title?: string; summary?: string; slug?: string; body?: string }): { checks: SeoCheck[]; score: number } {
  const seo = input.seo ?? {};
  const title = (seo.title || input.title || '').trim();
  const description = (seo.description || input.summary || '').trim();
  const kw = (seo.focusKeyword ?? '').trim().toLowerCase();
  const checks: SeoCheck[] = [];

  if (seo.noindex) checks.push({ level: 'bad', message: 'Hidden from search engines (noindex is on).' });

  if (!seo.title?.trim()) checks.push({ level: 'warn', message: 'Add a custom meta title.' });
  if (title.length < 30) checks.push({ level: 'bad', message: `Title is too short (${title.length} chars). Aim for 50–60.` });
  else if (title.length > 60) checks.push({ level: 'warn', message: `Title is ${title.length} chars — Google may cut it after ~60.` });
  else checks.push({ level: 'good', message: `Title length is good (${title.length} chars).` });

  if (!seo.description?.trim()) checks.push({ level: 'warn', message: 'Add a custom meta description.' });
  if (!description) checks.push({ level: 'bad', message: 'No description is available for this page.' });
  else if (description.length < 110) checks.push({ level: 'warn', message: `Description is short (${description.length} chars). Aim for 140–160.` });
  else if (description.length > 160) checks.push({ level: 'warn', message: `Description is ${description.length} chars — Google may cut it after ~160.` });
  else checks.push({ level: 'good', message: `Description length is good (${description.length} chars).` });

  if (!kw) {
    checks.push({ level: 'warn', message: 'No focus keyword set.' });
  } else {
    // Ignore case, spaces and punctuation so "Next.js 15" matches "nextjs 15" (same rule as the backend).
    const key = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const keyword = key(kw);
    const has = (text: string) => Boolean(keyword) && key(text).includes(keyword);
    checks.push(has(title) ? { level: 'good', message: 'Focus keyword appears in the title.' } : { level: 'bad', message: 'Focus keyword is missing from the title.' });
    checks.push(has(description) ? { level: 'good', message: 'Focus keyword appears in the description.' } : { level: 'warn', message: 'Focus keyword is missing from the description.' });
    if (input.slug !== undefined) {
      checks.push(has(input.slug ?? '') ? { level: 'good', message: 'Focus keyword appears in the URL.' } : { level: 'warn', message: 'Focus keyword is not in the URL slug.' });
    }
    if (input.body) {
      checks.push(has(input.body) ? { level: 'good', advisory: true, message: 'Focus keyword appears in the content.' } : { level: 'warn', advisory: true, message: 'Use the focus keyword in the content where it reads naturally.' });
    }
  }

  checks.push(seo.ogImage ? { level: 'good', advisory: true, message: 'Custom social share image set.' } : { level: 'good', advisory: true, message: 'Branded share image is generated from the title.' });

  const weight = { good: 1, warn: 0.5, bad: 0 };
  const scored = checks.filter((check) => !check.advisory);
  const score = scored.length ? Math.floor((scored.reduce((n, c) => n + weight[c.level], 0) / scored.length) * 100) : 0;
  return { checks, score: seo.noindex ? Math.min(score, 40) : score };
}

export const scoreTone = (score: number) => (score >= 80 ? 'good' : score >= 50 ? 'warn' : 'bad');
