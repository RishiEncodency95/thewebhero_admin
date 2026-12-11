'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { ChevronDown, ExternalLink, Globe, X } from 'lucide-react';
import {
  LayoutDashboard,
  Bell,
  FileKey,
  FileText,
  Mail,
  Headphones,
  LayoutGrid,
  Lightbulb,
  Layers,
  Building2,
  FolderOpen,
  Newspaper,
  Star,
  HelpCircle,
  Image as ImageIcon,
  Send,
  Gauge,
  FileSearch,
  UserCog,
  Home,
  Briefcase,
  Users,
  MapPin,
  ShieldCheck,
  Tags,
  Target,
  Landmark,
  Settings,
  Contact,
} from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useAuth } from '@/lib/auth';
import styles from './AdminSidebar.module.css';

export interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  /** Permission resource that must be readable to see this item. */
  resource?: string;
}

const content = (resource: string, title: string, icon: NavItem['icon']): NavItem => ({ title, url: `/dashboard/content/${resource}`, icon, resource });

export const navItems: { group: string; items: NavItem[] }[] = [
  {
    group: 'Overview',
    items: [{ title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard }],
  },
  {
    group: 'Leads',
    items: [
      { title: 'Quote Requests', url: '/dashboard/quote-requests', icon: FileText, resource: 'quote-requests' },
      { title: 'Contact Enquiries', url: '/dashboard/contact-enquiries', icon: Mail, resource: 'contact-enquiries' },
      { title: 'Support Requests', url: '/dashboard/support-requests', icon: Headphones, resource: 'support-requests' },
      { title: 'Newsletter', url: '/dashboard/newsletter', icon: Send, resource: 'newsletter' },
    ],
  },
  {
    group: 'Website',
    items: [
      content('services', 'Services', LayoutGrid),
      content('categories', 'Service Categories', Tags),
      content('solutions', 'Solutions', Lightbulb),
      content('business-needs', 'Business Needs', Target),
      content('technologies', 'Technologies', Layers),
      content('industries', 'Industries', Building2),
      content('portfolio', 'Portfolio', FolderOpen),
      content('blog', 'Blog', Newspaper),
      content('locations', 'Locations', MapPin),
    ],
  },
  {
    group: 'Company',
    items: [
      { title: 'About Company', url: '/dashboard/site/company', icon: Landmark, resource: 'company' },
      content('team', 'Team', Users),
      content('careers', 'Careers', Briefcase),
      content('testimonials', 'Testimonials', Star),
      content('faqs', 'FAQs', HelpCircle),
    ],
  },
  {
    group: 'Site & SEO',
    items: [
      { title: 'SEO Center', url: '/dashboard/seo', icon: Gauge, resource: 'seo-pages' },
      content('seo-pages', 'Page SEO', FileSearch),
      { title: 'Home Page', url: '/dashboard/site/home-page', icon: Home, resource: 'home-page' },
      { title: 'Contact & Social', url: '/dashboard/contact', icon: Contact, resource: 'settings' },
      { title: 'Site Settings', url: '/dashboard/site/settings', icon: Settings, resource: 'settings' },
      { title: 'Media Library', url: '/dashboard/media-library', icon: ImageIcon, resource: 'media' },
    ],
  },
  {
    group: 'System',
    items: [
      { title: 'Users', url: '/dashboard/users', icon: UserCog, resource: 'users' },
      { title: 'Roles & Permissions', url: '/dashboard/permissions', icon: ShieldCheck, resource: 'roles' },
      { title: 'Notifications', url: '/dashboard/notifications', icon: Bell },
      { title: 'Activity Log', url: '/dashboard/audit-logs', icon: FileKey, resource: 'audit-logs' },
    ],
  },
];

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://thewebhero.in').replace(/\/+$/, '');

export function AdminSidebar() {
  const pathname = usePathname();
  const { can } = useAuth();
  const { isMobile, setOpenMobile } = useSidebar();
  const isActive = (url: string) => (url === '/dashboard' ? pathname === url : pathname === url || pathname.startsWith(`${url}/`));

  const groups = navItems
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.resource || can(i.resource, 'read')) }))
    .filter((g) => g.items.length > 0);

  return (
    <Sidebar variant="floating" className={styles.frame}>
      <div className={styles.surface}>
        {isMobile && (
          <SidebarHeader className={styles.mobileHeader}>
            <span>Navigation</span>
            <button type="button" aria-label="Close navigation" className={styles.close} onClick={() => setOpenMobile(false)}>
              <X aria-hidden="true" className="size-[18px]" />
            </button>
          </SidebarHeader>
        )}

        <SidebarContent role="navigation" aria-label="Admin navigation" className={styles.navigation}>
          {groups.map((group) => (
            <Collapsible key={group.group} defaultOpen className={styles.section}>
              <SidebarGroup className="p-0">
                <CollapsibleTrigger className={styles.sectionTrigger}>
                  {group.group}
                  <span aria-hidden="true" className={styles.divider} />
                  <ChevronDown aria-hidden="true" className={styles.chevron} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenu className="gap-0.5">
                    {group.items.map((item) => {
                      const active = isActive(item.url);
                      return (
                        <SidebarMenuItem key={item.url}>
                          <SidebarMenuButton
                            render={<Link href={item.url} onNavigate={isMobile ? () => setOpenMobile(false) : undefined} />}
                            isActive={active}
                            aria-current={active ? 'page' : undefined}
                            className={styles.link}
                          >
                            <item.icon />
                            <span>{item.title}</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </CollapsibleContent>
              </SidebarGroup>
            </Collapsible>
          ))}
        </SidebarContent>

        <SidebarFooter className={styles.footer}>
          <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className={styles.link}>
            <Globe aria-hidden="true" />
            <span>View website</span>
            <ExternalLink aria-hidden="true" className={styles.externalIcon} />
          </a>
        </SidebarFooter>
      </div>
    </Sidebar>
  );
}
