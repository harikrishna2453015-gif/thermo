import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { useLocation } from 'react-router-dom';
import { PageToolbar, TopBar } from './TopBar';

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex fixed inset-0 h-dvh w-full overflow-hidden bg-canvas text-ink">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar onOpenMobileSidebar={() => setMobileOpen(true)} />
        <main key={pathname} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 xl:px-8">
          <div className="mx-auto max-w-[1600px] space-y-5">
            <PageToolbar />
            {children}
            <footer className="border-t border-outline pt-4 pb-2 text-center text-xs text-muted">
              THERMOLOOP · Engineering Proof of Concept for L&amp;T Vyoma · Simulated data only
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
};
