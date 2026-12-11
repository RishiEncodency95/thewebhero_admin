'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { Bell, ChevronDown, LogOut, Search } from 'lucide-react';
import { navItems } from './AdminSidebar';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import styles from './AdminNavbar.module.css';

/** "super-admin" -> "Super Admin" */
function roleLabel(role: string) {
  return role.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function initials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function AdminNavbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isMobile, open, openMobile } = useSidebar();
  const [unread, setUnread] = useState(0);

  // Poll unread notifications (new leads etc.) once a minute.
  useEffect(() => {
    let alive = true;
    const load = () =>
      api<{ unreadCount: number }>('/notifications', { query: { unreadOnly: true, limit: 1 } })
        .then((d) => alive && setUnread(d.unreadCount ?? 0))
        .catch(() => { });
    load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const CURRENT_USER = { name: user?.name ?? '', email: user?.email ?? '', role: roleLabel(user?.role ?? '') };

  return (
    <header className={`${styles.header} fixed inset-x-0 top-0 z-30 flex items-center gap-2 px-3 sm:gap-4 sm:px-5`}>
      <div className="mr-auto flex min-w-0 items-center sm:mr-0 md:w-[calc(var(--sidebar-width)-2.25rem)] md:shrink-0 md:border-r md:border-violet-100">
        <Link href="/dashboard" aria-label="TheWebHero admin dashboard" className={`${styles.brand} relative block h-11 w-44 max-w-full sm:h-12 sm:w-48 lg:h-14 lg:w-56`}>
          <Image
            src="/header-logo.webp"
            alt=""
            fill
            sizes="(min-width: 1024px) 224px, (min-width: 640px) 192px, (min-width: 375px) 176px, 40vw"
            className="object-contain object-left"
            loading="eager"
          />
        </Link>
      </div>

      <SidebarTrigger aria-expanded={isMobile ? openMobile : open} className={`${styles.control} size-9 shrink-0 rounded-lg sm:size-10`} />
      <QuickSearch />

      <div className="flex shrink-0 items-center gap-2 sm:ml-auto sm:gap-3">
        <Link
          href="/dashboard/notifications"
          aria-label={`Notifications${unread ? ` (${unread} unread)` : ''}`}
          className={`${styles.control} relative flex size-9 items-center justify-center rounded-lg sm:size-10`}
        >
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </Link>

        <div className="group relative">
          <button type="button" aria-label={`Account menu for ${CURRENT_USER.name || CURRENT_USER.email}`} className={`${styles.control} flex h-9 items-center gap-2.5 rounded-lg px-0.5 sm:h-10 sm:px-1 lg:pr-3`}>
            <span className="flex size-[30px] shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-violet-600 to-indigo-500 text-xs font-semibold text-white">
              {initials(CURRENT_USER.name || CURRENT_USER.email || '?')}
            </span>
            <span className="hidden flex-col items-start leading-tight lg:flex">
              <span className="text-[13px] font-semibold text-slate-800">{CURRENT_USER.name}</span>
              <span className="text-[11px] text-slate-500">{CURRENT_USER.role}</span>
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-500 lg:block" />
          </button>

          <div className="invisible absolute right-0 top-full z-50 w-64 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
              <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                <p className="truncate text-sm font-semibold text-slate-900">{CURRENT_USER.name}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{CURRENT_USER.email}</p>
              </div>
              <div className="p-2">
                <button
                  onClick={handleLogout}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                >
                  <span>Sign out</span>
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

/** Jump to any admin section by name (Cmd/Ctrl+K). */
function QuickSearch() {
  const router = useRouter();
  const { can } = useAuth();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const launchRef = useRef<HTMLButtonElement>(null);

  const items = useMemo(
    () => navItems.flatMap((g) => g.items.filter((i) => !i.resource || can(i.resource, 'read')).map((i) => ({ ...i, group: g.group }))),
    [can],
  );
  const q = query.trim().toLowerCase();
  const results = (q ? items.filter((i) => i.title.toLowerCase().includes(q) || i.group.toLowerCase().includes(q)) : items).slice(0, 8);

  const showSearch = useCallback(() => {
    setOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        showSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSearch]);

  const go = (url: string) => {
    router.push(url);
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
  };

  return (
    <div className="shrink-0 sm:relative sm:min-w-0 sm:max-w-md sm:flex-1">
      <button
        ref={launchRef}
        type="button"
        aria-label="Open admin search"
        aria-expanded={open}
        aria-controls="admin-quick-search"
        onMouseDown={(e) => e.preventDefault()}
        onClick={showSearch}
        className={`${styles.control} grid size-9 place-items-center rounded-lg sm:hidden`}
      >
        <Search aria-hidden="true" className="size-[18px]" />
      </button>

      <div
        id="admin-quick-search"
        className={`absolute inset-x-3 top-full z-50 mt-2 sm:static sm:mt-0 sm:block ${open ? '' : 'hidden'}`}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
      >
        <div className="flex h-10 items-center gap-2 rounded-lg border border-violet-100 bg-white px-3 shadow-sm shadow-violet-950/5 transition-colors focus-within:border-violet-400 sm:bg-[#f8f7fc]/85">
          <Search aria-hidden="true" className="size-4 shrink-0 text-violet-600" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setIndex((i) => Math.min(i + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter' && results[index]) {
                go(results[index].url);
              } else if (e.key === 'Escape') {
                setOpen(false);
                inputRef.current?.blur();
                launchRef.current?.focus();
              }
            }}
            aria-label="Search admin sections"
            placeholder="Search sections…"
            className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-500"
          />
          <kbd className="hidden shrink-0 items-center rounded border border-violet-100 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 lg:inline-flex">⌘K</kbd>
        </div>

        {open && (
          <div className="mt-2 max-h-[min(25rem,65dvh)] overflow-y-auto rounded-xl border border-violet-100 bg-white p-1.5 shadow-xl shadow-violet-950/10 sm:absolute sm:inset-x-0 sm:top-full">
            {results.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-slate-400">No section matches “{query}”.</p>
            ) : (
              results.map((r, i) => (
                <button
                  key={r.url}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => go(r.url)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === index ? 'bg-violet-50' : ''}`}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${i === index ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    <r.icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-[13.5px] font-medium text-slate-800">{r.title}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{r.group}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
