import React from 'react';
import { Flame, ThermometerSnowflake, Zap } from 'lucide-react';
import { useThermoLoop } from '../../context/ThermoLoopContext';
import { reading, formatTemp } from '../../utils/units';

export const TegRecoveryVisual: React.FC = () => {
  const { telemetry, controls, isRunning, units } = useThermoLoop();
  const p = telemetry.proto;
  const hotFmt = formatTemp(p.tegHotTempC, units);
  const coldFmt = formatTemp(p.tegColdTempC, units);

  const tegActive = p.tegPowerW > 0;

  return (
    <div className="rounded-xl border border-energy/35 bg-header p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="tabular-readout rounded border border-energy/40 bg-energy-soft px-1.5 py-0.5 text-[11px] font-bold text-energy-ink">
              TEG-ARRAY-4X
            </span>
            <h3 className="text-sm font-bold text-brand">
              Thermoelectric generator
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            The temperature difference between the heat block and return plate generates DC power.
          </p>
        </div>

        <span
          className={`tabular-readout rounded-lg border px-2.5 py-1 text-xs font-bold ${
            tegActive
              ? 'border-energy/45 bg-energy-soft text-energy-ink'
              : 'border-outline bg-header text-muted'
          }`}
        >
          {tegActive ? `GENERATING · ${p.tegPowerW.toFixed(2)} W` : controls.tegEnabled ? 'STANDBY' : 'TEG LOAD DISCONNECTED'}
        </span>
      </div>

      {/* Visual Cross-Section Schematic */}
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 920 220"
          className="h-auto min-w-[660px] w-full select-none"
          role="img"
          aria-label="TEG Waste Heat Recovery Seebeck Module Visualization"
        >
          <defs>
            <marker id="arrowTegGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-energy)" />
            </marker>
          </defs>

          {/* Left Thermal Source Block */}
          <rect x="20" y="34" width="160" height="62" rx="8" fill="var(--color-thermal-soft)" stroke="var(--color-thermal)" strokeWidth="1.5" />
          <text x="100" y="55" textAnchor="middle" fill="var(--color-thermal-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            HOT-SIDE (TT-301)
          </text>
          <text x="100" y="79" textAnchor="middle" fill="var(--color-thermal-ink)" fontSize="17" fontWeight="700" fontFamily="var(--font-sans)">
            {hotFmt.value} {hotFmt.unit}
          </text>

          {/* Left Cold Return Plate */}
          <rect x="20" y="132" width="160" height="62" rx="8" fill="var(--color-water-soft)" stroke="var(--color-water)" strokeWidth="1.5" />
          <text x="100" y="153" textAnchor="middle" fill="var(--color-water-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            COLD-SIDE (TT-302)
          </text>
          <text x="100" y="177" textAnchor="middle" fill="var(--color-water-ink)" fontSize="17" fontWeight="700" fontFamily="var(--font-sans)">
            {coldFmt.value} {coldFmt.unit}
          </text>

          {/* Thermal Connections to TEG Sandwich */}
          <path d="M 180 65 L 235 65" stroke="var(--color-thermal)" strokeWidth="4" className={isRunning ? 'animate-flow-fast' : ''} />
          <path d="M 180 163 L 235 163" stroke="var(--color-water)" strokeWidth="4" className={isRunning ? 'animate-flow-fast' : ''} />

          {/* TEG Sandwich: Hot Ceramic -> P/N Thermocouple Pillars -> Cold Ceramic */}
          <rect x="235" y="45" width="320" height="26" rx="5" fill="var(--color-thermal-ink)" stroke="var(--color-thermal)" strokeWidth="1" />
          <text x="395" y="62" textAnchor="middle" fill="var(--color-surface)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            ALUMINA HOT PLATE · ΔT = {p.tegDeltaTC.toFixed(1)} °C
          </text>

          {/* P-type & N-type Semiconductor Couples */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const x = 250 + i * 38;
            const isP = i % 2 === 0;
            return (
              <g key={i}>
                <rect
                  x={x}
                  y="73"
                  width="22"
                  height="78"
                  rx="3"
                  fill={isP ? 'var(--color-rust)' : 'var(--color-ocean)'}
                  fillOpacity={0.25}
                  stroke={isP ? 'var(--color-thermal)' : 'var(--color-ocean)'}
                  strokeWidth="1.4"
                />
                <text
                  x={x + 11}
                  y="116"
                  textAnchor="middle"
                  fill={isP ? 'var(--color-thermal-ink)' : 'var(--color-ocean)'}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-sans)"
                >
                  {isP ? 'P' : 'N'}
                </text>
              </g>
            );
          })}

          <rect x="235" y="153" width="320" height="26" rx="5" fill="var(--color-water-ink)" stroke="var(--color-water)" strokeWidth="1" />
          <text x="395" y="170" textAnchor="middle" fill="var(--color-surface)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            WATER-COOLED COLD PLATE
          </text>

          {/* Output Electrical Bus to DC-DC Harvester & Energy Accumulator */}
          <path d="M 555 95 L 625 95" stroke="var(--color-mint)" strokeWidth="6" fill="none" />
          <path
            d="M 555 95 L 625 95"
            stroke={tegActive ? 'var(--color-energy)' : 'var(--color-muted)'}
            strokeWidth="3"
            fill="none"
            className={tegActive && isRunning ? 'animate-flow-fast' : ''}
            markerEnd="url(#arrowTegGreen)"
          />
          <path d="M 555 135 L 625 135" stroke="var(--color-mint)" strokeWidth="6" fill="none" />
          <path
            d="M 555 135 L 625 135"
            stroke={tegActive ? 'var(--color-energy)' : 'var(--color-muted)'}
            strokeWidth="3"
            fill="none"
            className={tegActive && isRunning ? 'animate-flow-fast' : ''}
            markerEnd="url(#arrowTegGreen)"
          />

          {/* DC Output & Energy Readout Panel */}
          <rect x="630" y="34" width="270" height="160" rx="10" fill="var(--color-surface)" stroke="var(--color-energy)" strokeWidth="1.75" />
          <rect x="630" y="34" width="270" height="24" rx="10" fill="var(--color-energy-soft)" />
          <text x="765" y="50" textAnchor="middle" fill="var(--color-energy-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            TEG ELECTRICAL HARVESTER
          </text>

          <text x="645" y="79" fill="var(--color-muted)" fontSize="10">Voltage (TEG-V)</text>
          <text x="886" y="79" textAnchor="end" fill="var(--color-energy-ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-sans)">
            {p.tegVoltageV.toFixed(2)} V
          </text>

          <text x="645" y="103" fill="var(--color-muted)" fontSize="10">Current (TEG-I)</text>
          <text x="886" y="103" textAnchor="end" fill="var(--color-energy-ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-sans)">
            {p.tegCurrentA.toFixed(3)} A
          </text>

          <text x="645" y="127" fill="var(--color-muted)" fontSize="10">Generated Power (TEG-P)</text>
          <text x="886" y="127" textAnchor="end" fill="var(--color-power-ink)" fontSize="12.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.tegPowerW.toFixed(2)} W
          </text>

          <text x="645" y="151" fill="var(--color-muted)" fontSize="10">Recovered Energy (EQ-301)</text>
          <text x="886" y="151" textAnchor="end" fill="var(--color-ocean)" fontSize="12" fontWeight="700" fontFamily="var(--font-sans)">
            {p.recoveredEnergyWh.toFixed(3)} Wh
          </text>

          <text x="645" y="176" fill="var(--color-muted)" fontSize="9.5" fontFamily="var(--font-sans)">
            Conv. Eff: {reading(p.tegEfficiencyPct, 2, '%')}
          </text>
          <text x="886" y="176" textAnchor="end" fill="var(--color-energy-ink)" fontSize="9.5" fontFamily="var(--font-sans)">
            SEEBECK DC BUS
          </text>
        </svg>
      </div>

      {/* Summary Strip */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-2 rounded-lg border border-rule bg-surface px-3 py-2">
          <Flame className="h-4 w-4 text-thermal-ink" />
          <div>
            <div className="text-xs text-muted">TEG Hot-Side</div>
            <div className="tabular-readout text-xs font-bold text-thermal-ink">
              {hotFmt.value} {hotFmt.unit}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-rule bg-surface px-3 py-2">
          <ThermometerSnowflake className="h-4 w-4 text-water-ink" />
          <div>
            <div className="text-xs text-muted">TEG Cold-Side</div>
            <div className="tabular-readout text-xs font-bold text-water-ink">
              {coldFmt.value} {coldFmt.unit}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-rule bg-surface px-3 py-2">
          <Zap className="h-4 w-4 text-energy-ink" />
          <div>
            <div className="text-xs text-muted">TEG Instant Power</div>
            <div className="tabular-readout text-xs font-bold text-energy-ink">
              {p.tegPowerW.toFixed(2)} W ({p.tegVoltageV.toFixed(2)}V · {p.tegCurrentA.toFixed(2)}A)
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-rule bg-surface px-3 py-2">
          <Zap className="h-4 w-4 text-water-ink" />
          <div>
            <div className="text-xs text-muted">Total Recovered Energy</div>
            <div className="tabular-readout text-xs font-bold text-water-ink">
              {p.recoveredEnergyWh.toFixed(3)} Wh
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
