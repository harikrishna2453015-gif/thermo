import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Server, X } from 'lucide-react';
import { NAV_ITEMS } from '../../config/navigation';
import { useThermoLoop } from '../../context/ThermoLoopContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 text-[18px] font-bold tracking-[.035em] text-brand">
      <svg viewBox="0 0 46 40" width="40" height="36" fill="none" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
        <path d="M25 24 16 10C12 4 4 14 4 22a11 11 0 0 0 20 6l2-3" stroke="var(--color-water)" />
        <path d="M20 17 26 8c5-7 16 8 16 15a11 11 0 0 1-20 5l-3-4" stroke="var(--color-energy)" />
        <path d="m15 18 5 7" stroke="var(--color-brand)" />
      </svg>
      THERMOLOOP
    </span>
  );
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed, onToggleCollapse, mobileOpen, onCloseMobile,
}) => {
  const { alarms } = useThermoLoop();
  const activeCount = alarms.filter((a) => a.active && !a.acknowledged).length;
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (mobileOpen) drawer.current?.showModal();
    else drawer.current?.close();
  }, [mobileOpen]);

  const content = (mobile: boolean) => {
    const compact = collapsed && !mobile;
    return (
      <div className="flex h-full flex-col border-r border-outline bg-rail">
        <div className="flex h-[76px] shrink-0 items-center justify-center gap-3 border-b border-outline">
          {compact ? (
            <button className="icon-button" aria-label="Expand sidebar" onClick={onToggleCollapse}><PanelLeftOpen size={20} /></button>
          ) : <Wordmark />}
          {mobile && <button className="icon-button" aria-label="Close navigation" onClick={onCloseMobile}><X size={19} /></button>}
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 [@media(max-height:820px)]:py-2" aria-label="Main navigation">
          {(['Monitoring', 'Subsystems', 'Operations'] as const).map((group) => (
            <div key={group} className="mb-4 last:mb-0 [@media(max-height:820px)]:mb-2">
              {!compact && <p className="eyebrow mb-2 px-3 text-muted">{group}</p>}
              {NAV_ITEMS.filter((item) => item.group === group).map(({ path, label, icon: Icon, tag }) => (
                <NavLink to={path} key={path} end={path === '/'} title={compact ? label : tag}
                  aria-label={label} onClick={mobile ? onCloseMobile : undefined}
                  className={({ isActive }) =>
                    `relative mb-1 flex min-h-10 [@media(max-height:820px)]:min-h-9 items-center gap-3 rounded-lg text-[14px] ${compact ? 'justify-center' : 'px-3'}
                    ${isActive ? 'bg-brand font-semibold text-surface shadow-panel' : 'font-medium text-ink hover:bg-surface/70 hover:text-brand'}`
                  }>
                  <Icon size={18} strokeWidth={1.8} className="shrink-0" />
                  {!compact && <span className="flex-1">{label}</span>}
                  {path === '/alerts-safety' && activeCount > 0 && (
                    <span className={`rounded-full bg-critical text-xs font-bold text-surface ${compact ? 'absolute top-1 right-0 size-2' : 'px-2 py-0.5'}`}>
                      {!compact && activeCount}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        {!compact && (
          <div className="relative mx-4 mb-4 shrink-0 overflow-hidden [@media(max-height:770px)]:hidden rounded-xl border border-outline bg-header/60 px-4 pt-4 pb-10">
            <div className="flex items-center gap-2 text-sm font-semibold text-brand"><Server size={17} /> 12 MW digital twin</div>
            <p className="mt-1 text-xs text-muted">AI data center simulation</p>
            <svg className="absolute inset-x-0 bottom-0 w-full" viewBox="0 0 200 38" fill="none" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <path key={i} d={`M-10 ${10 + 4 * i} C60 ${56 - i * 4}, 120 ${-30 + i * 9}, 210 ${20 + 3 * i}`}
                  stroke={i < 4 ? 'var(--color-water)' : 'var(--color-energy)'} opacity=".35" />
              ))}
            </svg>
          </div>
        )}
        {!mobile && !compact && (
          <button onClick={onToggleCollapse} className="flex shrink-0 items-center gap-3 border-t border-outline px-6 py-4 text-[13px] font-medium text-muted hover:bg-header">
            <PanelLeftClose size={17} /> Collapse sidebar
          </button>
        )}
      </div>
    );
  };

  return (
    <>
      <aside className={`hidden shrink-0 transition-[width] lg:block ${collapsed ? 'w-[72px]' : 'w-[232px] xl:w-[248px]'}`}>
        {content(false)}
      </aside>
      <dialog ref={drawer} aria-label="Navigation" className="m-0 h-dvh max-h-none w-[272px] rounded-none border-0"
        onCancel={onCloseMobile} onClick={(e) => { if (e.target === e.currentTarget) onCloseMobile(); }}>
        {mobileOpen && content(true)}
      </dialog>
    </>
  );
};
