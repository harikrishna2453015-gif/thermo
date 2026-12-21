import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Layers, Menu, Pause, Play, Timer } from 'lucide-react';
import { NAV_ITEMS } from '../../config/navigation';
import { useThermoLoop } from '../../context/ThermoLoopContext';
import { SCENARIO_PROFILES } from '../../simulation/plantEngine';
import { ScenarioId } from '../../types/scada';
import { formatRuntime, formatTimeShort } from '../../utils/units';
import { Wordmark } from './Sidebar';

export const TopBar: React.FC<{ onOpenMobileSidebar: () => void }> = ({ onOpenMobileSidebar }) => {
  const navigate = useNavigate();
  const { isRunning, pollIntervalMs, alarms, nowClock } = useThermoLoop();
  const unackCount = alarms.filter((a) => a.active && !a.acknowledged).length;
  const critical = alarms.some((a) => a.active && a.severity === 'CRITICAL');

  return (
    <header className="flex min-h-[68px] shrink-0 items-center justify-between gap-2 border-b border-outline bg-header px-3 sm:min-h-[76px] sm:px-6 xl:px-8">
      <div className="flex min-w-0 items-center gap-1 sm:gap-3">
        <button onClick={onOpenMobileSidebar} className="icon-button lg:hidden" aria-label="Open navigation menu">
          <Menu size={21} />
        </button>
        <span className="flex scale-90 origin-left sm:hidden"><Wordmark /></span>
        <div className="hidden sm:block">
          <div className="text-base font-semibold tracking-[-.015em] text-brand xl:text-[17px]">Integrated Water &amp; Waste Heat Recovery</div>
          <p className="mt-0.5 text-[13px] text-muted">Engineering Proof of Concept for L&amp;T Vyoma</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-4">
        <span title={`Simulated data · Updated every ${pollIntervalMs / 1000}s · No connected hardware`}
          className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-semibold sm:px-3 ${isRunning ? 'bg-energy-soft text-energy-ink' : 'bg-power-soft text-power-ink'}`}>
          <span className={`size-2 rounded-full ${isRunning ? 'bg-energy' : 'bg-power'}`} />
          <span className="sm:hidden">{isRunning ? 'Sim' : 'Sim paused'}</span>
          <span className="hidden sm:inline">Simulation {isRunning ? 'mode' : 'paused'}</span>
        </span>
        <button onClick={() => navigate('/alerts-safety')} className="icon-button relative"
          aria-label={`Alerts and safety, ${unackCount} unacknowledged`} title="Alerts and safety">
          <Bell size={20} className={critical ? 'text-critical' : ''} />
          {unackCount > 0 && <span className="absolute -top-1 -right-1 rounded-full bg-critical px-1.5 py-0.5 text-[10px] font-bold text-surface">{unackCount}</span>}
        </button>
        <div className="hidden border-l border-outline pl-5 text-right md:block">
          <p className="text-sm font-semibold text-brand">{formatTimeShort(nowClock)}</p>
          <p className="text-xs text-muted">{new Date(nowClock).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
        </div>
      </div>
    </header>
  );
};

export function PageToolbar() {
  const { pathname } = useLocation();
  const page = NAV_ITEMS.find((item) => item.path === pathname) ?? NAV_ITEMS[0];
  const { telemetry, isRunning, toggleRunning, scenario, setScenario, pollIntervalMs, stopped, resetSimulation, emergencyStop } = useThermoLoop();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-.03em] text-brand xl:text-[29px]">{page.label}</h1>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted xl:text-[13px]" title="Simulation runtime">
          <Timer size={16} /> Runtime {formatRuntime(telemetry.proto.runtimeSeconds)}
        </span>
      </div>
      <div className="flex max-w-full flex-wrap items-center gap-2.5">
        <label className="toolbar-control relative max-w-full !p-0" title={SCENARIO_PROFILES[scenario].description}>
          <Layers className="pointer-events-none absolute left-3 text-water-ink" size={16} />
          <select className="min-h-9 max-w-full appearance-none rounded-lg bg-transparent pr-8 pl-9"
            disabled={stopped} aria-label="Simulation scenario" value={scenario}
            onChange={(e) => setScenario(e.target.value as ScenarioId)}>
            {Object.values(SCENARIO_PROFILES).map((profile) => (
              <option key={profile.id} value={profile.id}>{profile.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5" size={16} />
        </label>
        {stopped ? (
          <button className="toolbar-control text-critical-ink" onClick={resetSimulation}>Reset simulation</button>
        ) : (
          <button className="toolbar-control" onClick={toggleRunning}
          title={`${isRunning ? 'Pause' : 'Resume'} simulation · ${pollIntervalMs / 1000}s updates`}>
          {isRunning ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          {isRunning ? 'Pause' : 'Resume'}
          </button>
        )}
        {!stopped && <button onClick={emergencyStop} title="Immediately stop the simulated prototype"
          className="rounded-lg border border-critical/40 bg-critical-soft px-3 py-2 text-[13px] font-semibold text-critical-ink">
          Emergency stop
        </button>}
      </div>
      {stopped && <p role="alert" className="w-full text-sm font-semibold text-critical">
        Emergency stop latched. Prototype outputs are off and the twin is frozen. Reset to paused manual standby.
      </p>}
    </div>
  );
}
