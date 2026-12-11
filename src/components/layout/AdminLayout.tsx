'use client';

import React from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AdminSidebar } from './AdminSidebar';
import { AdminNavbar } from './AdminNavbar';
import styles from './AdminLayout.module.css';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider className={styles.shell} style={{ '--sidebar-width': '17rem' } as React.CSSProperties}>
      <AdminNavbar />

      <div className="flex min-w-0 flex-1">
        <AdminSidebar />

        <div className="min-w-0 flex-1">
          <main id="admin-main" className="mx-auto w-full max-w-[1600px] px-4 pt-4 pb-8 sm:px-6 sm:pt-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
