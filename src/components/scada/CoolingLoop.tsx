import { Link } from 'react-router-dom';
import { ArrowUpRight, Droplet } from 'lucide-react';
import { useThermoLoop } from '../../context/ThermoLoopContext';
import { formatFlow, formatTemp } from '../../utils/units';

// Compact process view. The detailed instrument schematic remains on Cooling System.
function Pipe({ d, running, color, reverse = false }: {
  d: string; running: boolean; color: 'water' | 'thermal'; reverse?: boolean;
}) {
  return (
    <g fill="none" strokeLinejoin="round" stroke={`var(--color-${color})`} opacity={running ? 1 : .52}>
      <path d={d} strokeWidth="9" opacity=".25" />
      <path d={d} strokeWidth="5" />
      {running && <path d={d} className="animate-flow-medium" stroke="var(--color-surface)" strokeWidth="1.5"
        opacity=".7" style={{ animationDirection: reverse ? 'reverse' : 'normal' }} />}
    </g>
  );
}

function Reservoir({ level }: { level: number }) {
  const top = 150 - .74 * level;
  return (
    <g stroke="var(--color-water)" strokeWidth="1.4">
      <ellipse cx="77" cy="163" rx="49" ry="9" fill="var(--color-outline)" stroke="none" opacity=".55" />
      <path d="M36 72v79a41 10 0 0 0 82 0V72" fill="var(--color-water-soft)" />
      <path d={`M38 ${top}V150a39 9 0 0 0 78 0V${top}`} fill="var(--color-water)" opacity=".62" stroke="none" />
      <ellipse cx="77" cy={top} rx="39" ry="9" fill="var(--color-ice)" />
      <path d="M46 79v71m6-69v72" stroke="var(--color-surface)" strokeWidth="3" opacity=".6" />
      <path d="M105 80v70" strokeWidth="9" opacity=".18" />
      <path d="M34 68v6a43 10 0 0 0 86 0v-6" fill="var(--color-outline)" />
      <ellipse cx="77" cy="68" rx="43" ry="11" fill="var(--color-header)" />
      <ellipse cx="77" cy="68" rx="35" ry="7" fill="var(--color-inset)" stroke="var(--color-steel)" />
      <path d="M71 61v7q6 4 12 0v-7z" fill="var(--color-water)" />
      <path d="M35 145a42 10 0 0 0 84 0v7a42 10 0 0 1-84 0z" fill="var(--color-outline)" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M107 ${91 + i * 8}h${i % 2 ? -6 : -11}`} stroke="var(--color-brand)" />)}
    </g>
  );
}

function Pump({ active }: { active: boolean }) {
  return (
    <g stroke="var(--color-brand)" strokeWidth="1.6" strokeLinejoin="round">
      <ellipse cx="236" cy="160" rx="56" ry="7" fill="var(--color-outline)" stroke="none" opacity=".6" />
      <path d="M192 148h90l8 5v6h-98z" fill="var(--color-steel)" />
      <path d="M202 148v-15h70v15" fill="var(--color-water-ink)" />
      <rect x="218" y="93" width="64" height="49" rx="10" fill="var(--color-water)" />
      <path d="M230 97h41v42h-41" fill="var(--color-water-ink)" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M233 ${100 + 6 * i}h36`} stroke="var(--color-ice)" />)}
      <path d="M276 99v36M282 106v24" />
      <rect x="241" y="82" width="25" height="12" rx="2" fill="var(--color-ice)" />
      <path d="M213 114V86h-11v-8h34v8h-8v28" fill="var(--color-water)" />
      <circle cx="211" cy="120" r="29" fill="var(--color-water)" />
      <circle cx="207" cy="120" r="24" fill="var(--color-ice)" />
      <circle cx="207" cy="120" r="18" fill="var(--color-surface)" />
      <g className={active ? 'rotor' : ''}>
        {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a} 207 120)`}
          d="M207 120q-14-6-4-15q-1 8 8 13z" fill="var(--color-water)" stroke="none" />)}
      </g>
      <circle cx="207" cy="120" r="5" fill="var(--color-water-ink)" />
    </g>
  );
}

function HeatBlock() {
  return (
    <g stroke="var(--color-thermal-ink)" strokeWidth="1.4" strokeLinejoin="round">
      <ellipse cx="433" cy="159" rx="65" ry="9" fill="var(--color-outline)" stroke="none" opacity=".6" />
      <path d="M374 118l54-23 64 21v19l-53 25-65-22z" fill="var(--color-steel)" stroke="var(--color-brand)" />
      {[0, 1, 2].map((i) => (
        <g transform={`translate(0 ${-10 * i})`} key={i}>
          <path d="M378 117l60 21 51-23v10l-51 23-60-21z" fill="var(--color-thermal)" />
          <path d="M378 117l52-22 59 20-51 23z" fill="var(--color-copper)" />
          <path d="M438 138v10" />
        </g>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`translate(${i * 6} ${i * 2.1})`}>
          <path d="M386 97V78l43-18v19z" fill="var(--color-thermal)" />
          <path d="M386 78l43-18 4 1-43 19v18l-4-1z" fill="var(--color-thermal-soft)" strokeWidth=".95" />
        </g>
      ))}
      <path d="M379 118l59 21v6l-59-20z" fill="var(--color-thermal-soft)" />
    </g>
  );
}

function Tower({ active }: { active: boolean }) {
  return (
    <g stroke="var(--color-brand)" strokeWidth="1.35" strokeLinejoin="round">
      <ellipse cx="663" cy="160" rx="67" ry="9" fill="var(--color-outline)" stroke="none" opacity=".55" />
      <path d="M610 82l30-16 75 7v72l-30 17-75-9z" fill="var(--color-rail)" />
      <path d="M685 90l30-17v72l-30 17z" fill="var(--color-steel)" />
      <path d="M610 82l75 8 30-17-75-7z" fill="var(--color-surface)" />
      <path d="M608 142l77 9 32-17v10l-32 18-77-9z" fill="var(--color-water)" />
      <path d="M617 96l61 6v41l-61-7z" fill="var(--color-brand)" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M618 ${98 + i * 5}l59 6m14 0 18-10`} stroke="var(--color-outline)" strokeWidth="2" />
      ))}
      <path d="M647 97v45m50-51v51" stroke="var(--color-steel)" strokeWidth="4" />
      {[643, 680].map((x, i) => (
        <g key={x} transform={`translate(${x} ${72 + i * 4})`}>
          <path d="M-17-6v8a17 7 0 0 0 34 0v-8" fill="var(--color-outline)" />
          <ellipse cy="-6" rx="17" ry="7" fill="var(--color-header)" />
          <g transform="translate(0 -6) scale(1 .38)">
            <g className={active ? 'rotor' : ''}>
              {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0q-12-12-1-14l4 13z" fill="var(--color-axis)" />)}
            </g>
          </g>
          <path d="M-6-19q-5-4 0-10t0-11M4-18q-5-4 0-10t0-11" fill="none" stroke="var(--color-steel)" opacity={active ? 1 : 0} />
        </g>
      ))}
    </g>
  );
}

export function CoolingLoop() {
  const { telemetry: { proto: p }, units, isRunning } = useThermoLoop();
  const circulating = isRunning && p.actualPumpPct > 0;
  const water = formatFlow(p.waterFlowLpm, units);
  const temp = (c: number) => {
    const { value, unit } = formatTemp(c, units);
    return value + unit;
  };

  return (
    <section className="panel flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule px-5 py-4">
        <h2 className="panel-title">Cooling loop</h2>
        <Link className="flex items-center gap-1 text-[13px] font-semibold text-water-ink hover:underline" to="/cooling-system">
          View schematic <ArrowUpRight size={15} />
        </Link>
      </div>
      <div className="scada-grid-bg flex flex-1 items-center overflow-x-auto px-2 py-3" tabIndex={0} role="region" aria-label="Cooling loop illustration">
        <svg viewBox="0 0 744 264" role="img" className="mx-auto w-full max-w-[960px] min-w-[620px] text-[13px] font-semibold"
          aria-label="Simulated flow from the reservoir through a pump and heat block to the cooling tower. Cooled and recovered water return to the reservoir.">
          <Pipe d="M108 119H400" running={circulating} color="water" />
          <Pipe d="M483 119H640" running={circulating} color="thermal" />
          <Pipe d="M41 130H19V242H725V130H703" running={circulating} color="water" reverse />
          <path d="M621 82V26H77V66" stroke="var(--color-energy)" className={isRunning && p.waterRecoveryRateMlMin > 0 ? 'animate-flow-slow' : ''}
            strokeDasharray="6 4" strokeWidth="2.5" strokeLinejoin="round" fill="none" />
          <path d="M183 20l-11 6 11 6zM500 20l-11 6 11 6z" fill="var(--color-energy)" />
          <rect x="236" y="10" width="229" height="32" rx="16" fill="var(--color-energy-soft)" />
          <Droplet x="248" y="18" width="16" height="16" className="text-energy-ink" />
          <text x="273" y="31" fill="var(--color-energy-ink)">Water recovery · {p.waterRecoveryRateMlMin.toFixed(2)} mL/min</text>
          <path d="M143 111l14 8-14 8zM325 111l14 8-14 8zM161 234l-14 8 14 8zM588 234l-14 8 14 8z" fill="var(--color-water)" />
          <path d="M542 111l14 8-14 8z" fill="var(--color-thermal)" />
          <Reservoir level={p.reservoirLevelPct} />
          <Pump active={circulating} />
          <HeatBlock />
          <Tower active={isRunning && p.actualFanPct > 0} />
          <g textAnchor="middle">
            <text x="330" y="99" fill="var(--color-water-ink)">{temp(p.waterInletTempC)}</text>
            <text x="548" y="99" fill="var(--color-thermal-ink)">{temp(p.waterOutletTempC)}</text>
            {[
              { x: 77, name: 'Reservoir', reading: `${p.reservoirLevelPct.toFixed(1)}% full` },
              { x: 232, name: 'Water pump', reading: `${water.value} ${water.unit}` },
              { x: 433, name: 'CPU heat load', reading: `${p.heaterPowerW.toFixed(1)} W` },
              { x: 663, name: 'Cooling tower', reading: p.actualFanPct > 0 ? `Fan at ${p.actualFanPct.toFixed(0)}%` : 'Fan off' },
            ].map(({ x, name, reading }) => (
              <g key={name}>
                <text x={x} y="188" fontSize="15" fill="var(--color-brand)">{name}</text>
                <text x={x} y="208" fontWeight="500" fill="var(--color-muted)">{reading}</text>
              </g>
            ))}
            <rect x="313" y="229" width="118" height="26" rx="13" fill="var(--color-water-soft)" />
            <text x="372" y="247" fill="var(--color-water-ink)">Cold return</text>
          </g>
        </svg>
      </div>
      <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-rule px-3 py-3 text-xs font-medium text-muted">
        <span className="flex items-center gap-2"><i className="h-[3px] w-5 rounded bg-water" />Cooling water</span>
        <span className="flex items-center gap-2"><i className="h-[3px] w-5 rounded bg-thermal" />Heated water</span>
        <span className="flex items-center gap-2"><i className="w-5 border-t-2 border-dashed border-energy" />Recovered water</span>
      </div>
    </section>
  );
}
