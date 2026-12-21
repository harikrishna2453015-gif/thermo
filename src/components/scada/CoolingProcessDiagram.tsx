import { handleDiagramKey } from '../../utils/diagram';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useThermoLoop } from '../../context/ThermoLoopContext';
import { formatTemp } from '../../utils/units';

export const CoolingProcessDiagram: React.FC = () => {
  const { telemetry, isRunning, units } = useThermoLoop();
  const navigate = useNavigate();
  const p = telemetry.proto;

  const coldFlowClass = isRunning && p.actualPumpPct > 0 ? 'animate-flow-fast' : '';
  const hotFlowClass = isRunning && p.actualPumpPct > 0 ? 'animate-flow-fast' : '';
  const dripFlowClass = isRunning && p.waterRecoveryRateMlMin > 0 ? 'animate-flow-slow' : '';

  const inletFmt = formatTemp(p.waterInletTempC, units);
  const outletFmt = formatTemp(p.waterOutletTempC, units);
  const heatLoadFmt = formatTemp(p.heatLoadTempC, units);
  const ambientFmt = formatTemp(p.ambientTempC, units);

  return (
    <div className="relative w-full overflow-x-auto rounded-lg border border-rule bg-header p-3 scada-grid-bg">
      {/* Legend Bar */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 text-water-ink">
            <span className="h-2 w-5 rounded-full bg-water" /> Cold Water Supply &amp; Return Path
          </span>
          <span className="flex items-center gap-1.5 text-thermal-ink">
            <span className="h-2 w-5 rounded-full bg-thermal" /> Hot Water Heated Loop
          </span>
          <span className="flex items-center gap-1.5 text-water-ink">
            <span className="h-2 w-5 rounded-full border border-dashed border-water" /> Condensed Water Recovery (mL)
          </span>
        </div>
        <span className="tabular-readout text-xs text-muted">
          ACTIVE CLOSED-LOOP COOLING SCHEMATIC · CLICK NODES TO INSPECT
        </span>
      </div>

      <svg
        viewBox="0 0 1060 360"
        className="h-auto min-w-[780px] w-full select-none"
        role="group"
        aria-label="Animated Cooling Process Diagram showing Water Reservoir, Pump, Flow Sensor, CPU Heat Load, Cooling Tower and Return Water Path"
      >
        <defs>
          <marker id="arrowBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-water)" />
          </marker>
          <marker id="arrowHot" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-thermal)" />
          </marker>
          <marker id="arrowMist" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-ocean)" />
          </marker>
          <linearGradient id="reservoirFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-water)" stopOpacity="0.6" />
            <stop offset="100%" stopColor="var(--color-water)" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="heatBlockGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--color-thermal)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-rust)" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* ============================================================
            FLOW LINES: BLUE FOR COLD WATER, ORANGE FOR HOT WATER
           ============================================================ */}
        {/* 1. Cold Water: Reservoir -> Water Pump */}
        <path d="M 190 120 L 250 120" stroke="var(--color-ice)" strokeWidth="8" fill="none" />
        <path d="M 190 120 L 250 120" stroke="var(--color-water)" strokeWidth="3.5" fill="none" className={coldFlowClass} markerEnd="url(#arrowBlue)" />

        {/* 2. Cold Water: Water Pump -> Flow Sensor */}
        <path d="M 410 120 L 470 120" stroke="var(--color-ice)" strokeWidth="8" fill="none" />
        <path d="M 410 120 L 470 120" stroke="var(--color-water)" strokeWidth="3.5" fill="none" className={coldFlowClass} markerEnd="url(#arrowBlue)" />

        {/* 3. Cold Water: Flow Sensor -> CPU Heat Load Inlet */}
        <path d="M 630 120 L 705 120" stroke="var(--color-ice)" strokeWidth="8" fill="none" />
        <path d="M 630 120 L 705 120" stroke="var(--color-water)" strokeWidth="3.5" fill="none" className={coldFlowClass} markerEnd="url(#arrowBlue)" />

        {/* 4. Hot Water: CPU Heat Load Outlet -> Cooling Tower */}
        <path d="M 905 120 L 965 120 L 965 268 L 895 268" stroke="var(--color-copper)" strokeWidth="8" fill="none" />
        <path d="M 905 120 L 965 120 L 965 268 L 895 268" stroke="var(--color-thermal)" strokeWidth="3.5" fill="none" className={hotFlowClass} markerEnd="url(#arrowHot)" />

        {/* 5. Cold Water Return Path: Cooling Tower -> Water Reservoir */}
        <path d="M 655 268 L 115 268 L 115 190" stroke="var(--color-ice)" strokeWidth="8" fill="none" />
        <path d="M 655 268 L 115 268 L 115 190" stroke="var(--color-water)" strokeWidth="3.5" fill="none" className={coldFlowClass} markerEnd="url(#arrowBlue)" />

        {/* 6. Condensed Mist Recovery Return: Cooling Tower Condenser -> Reservoir */}
        <path d="M 655 314 L 160 314 L 160 190" stroke="var(--color-ice)" strokeWidth="4" fill="none" />
        <path d="M 655 314 L 160 314 L 160 190" stroke="var(--color-ocean)" strokeWidth="2" fill="none" className={dripFlowClass} markerEnd="url(#arrowMist)" />

        {/* Pipeline Annotations */}
        <text x="665" y="106" textAnchor="middle" fill="var(--color-water-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
          INLET {inletFmt.value}{inletFmt.unit}
        </text>
        <text x="955" y="198" textAnchor="middle" fill="var(--color-thermal-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)" transform="rotate(-90 955 198)">
          HOT WATER {outletFmt.value}{outletFmt.unit}
        </text>
        <text x="385" y="255" textAnchor="middle" fill="var(--color-water-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
          COLD RETURN WATER PATH → WATER RESERVOIR ({inletFmt.value}{inletFmt.unit})
        </text>
        <text x="410" y="334" textAnchor="middle" fill="var(--color-ocean)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
          CONDENSER RECOVERY STREAM: +{p.waterRecoveryRateMlMin.toFixed(1)} mL/min ({p.waterRecoveredMl.toFixed(1)} mL RECOVERED)
        </text>

        {/* ============================================================
            NODE 1: WATER RESERVOIR
           ============================================================ */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open water recovery"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/water-recovery')}>
          <rect x="40" y="55" width="150" height="135" rx="10" fill="var(--color-surface)" stroke="var(--color-water)" strokeWidth="1.75" />
          <rect x="40" y="55" width="150" height="24" rx="10" fill="var(--color-water-soft)" />
          <text x="115" y="71" textAnchor="middle" fill="var(--color-water-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            WATER RESERVOIR
          </text>
          {/* Fluid Tank Bar inside node */}
          <rect x="52" y="88" width="28" height="86" rx="4" fill="var(--color-surface)" stroke="var(--color-ice)" strokeWidth="1.2" />
          <rect
            x="54"
            y={88 + 84 * (1 - p.reservoirLevelPct / 100)}
            width="24"
            height={Math.max(0, 84 * (p.reservoirLevelPct / 100))}
            rx="3"
            fill="url(#reservoirFill)"
          />
          <text x="90" y="106" fill="var(--color-muted)" fontSize="9.5">Level</text>
          <text x="180" y="106" textAnchor="end" fill="var(--color-water-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {p.reservoirLevelPct.toFixed(1)}%
          </text>
          <text x="90" y="130" fill="var(--color-muted)" fontSize="9.5">Circulated</text>
          <text x="180" y="130" textAnchor="end" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.totalWaterCirculatedL.toFixed(1)} L
          </text>
          <text x="90" y="154" fill="var(--color-muted)" fontSize="9.5">Recovered</text>
          <text x="180" y="154" textAnchor="end" fill="var(--color-ocean)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.waterRecoveredMl.toFixed(0)} mL
          </text>
          <text x="90" y="175" fill="var(--color-muted)" fontSize="9" fontFamily="var(--font-sans)">
            LT-101 / WQ-201
          </text>
        </g>

        {/* ============================================================
            NODE 2: WATER PUMP (PMP-101)
           ============================================================ */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open equipment control"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/equipment-control')}>
          <rect x="250" y="64" width="160" height="114" rx="10" fill="var(--color-surface)" stroke={p.actualPumpPct > 0 ? 'var(--color-water)' : 'var(--color-muted)'} strokeWidth="1.75" />
          <rect x="250" y="64" width="160" height="24" rx="10" fill="var(--color-water-soft)" />
          <text x="330" y="80" textAnchor="middle" fill="var(--color-water-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            WATER PUMP (PMP-101)
          </text>

          {/* Impeller symbol */}
          <circle cx="282" cy="128" r="18" fill="var(--color-surface)" stroke={p.actualPumpPct > 0 ? 'var(--color-water)' : 'var(--color-muted)'} strokeWidth="1.8" />
          <path d="M 274 128 L 290 128 M 282 120 L 282 136" stroke={p.actualPumpPct > 0 ? 'var(--color-water)' : 'var(--color-muted)'} strokeWidth="2.2" />

          <text x="310" y="112" fill="var(--color-muted)" fontSize="9.5">Status</text>
          <text x="400" y="112" textAnchor="end" fill={p.actualPumpPct > 0 ? 'var(--color-energy-ink)' : 'var(--color-critical-ink)'} fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.actualPumpPct > 0 ? 'RUN' : 'STOP'}
          </text>
          <text x="310" y="133" fill="var(--color-muted)" fontSize="9.5">PWM</text>
          <text x="400" y="133" textAnchor="end" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.actualPumpPct > 0 ? `${p.actualPumpPct.toFixed(0)}%` : '0%'}
          </text>
          <text x="310" y="155" fill="var(--color-muted)" fontSize="9.5">Power</text>
          <text x="400" y="155" textAnchor="end" fill="var(--color-power-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.waterPumpPowerW.toFixed(1)} W
          </text>
        </g>

        {/* ============================================================
            NODE 3: FLOW SENSOR (FT-101)
           ============================================================ */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open live monitoring"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/live-monitoring')}>
          <rect x="470" y="68" width="160" height="106" rx="10" fill="var(--color-surface)" stroke="var(--color-ocean)" strokeWidth="1.75" />
          <rect x="470" y="68" width="160" height="24" rx="10" fill="var(--color-water-soft)" />
          <text x="550" y="84" textAnchor="middle" fill="var(--color-ocean)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            FLOW SENSOR (FT-101)
          </text>
          <text x="550" y="118" textAnchor="middle" fill="var(--color-water-ink)" fontSize="18" fontWeight="700" fontFamily="var(--font-sans)">
            {p.waterFlowLpm.toFixed(2)} L/min
          </text>
          <text x="550" y="142" textAnchor="middle" fill="var(--color-muted)" fontSize="9.5" fontFamily="var(--font-sans)">
            Inlet Temp: {inletFmt.value} {inletFmt.unit}
          </text>
          <text x="550" y="160" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="var(--font-sans)">
            HALL PULSE → ESP32
          </text>
        </g>

        {/* ============================================================
            NODE 4: CPU HEAT LOAD (HTR-101)
           ============================================================ */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open cooling system"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/cooling-system')}>
          <rect x="705" y="45" width="200" height="150" rx="10" fill="url(#heatBlockGrad)" stroke="var(--color-thermal)" strokeWidth="2" />
          <rect x="705" y="45" width="200" height="25" rx="10" fill="var(--color-thermal-soft)" />
          <text x="805" y="61" textAnchor="middle" fill="var(--color-thermal-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            CPU HEAT LOAD (HTR-101)
          </text>

          <text x="718" y="92" fill="var(--color-ink)" fontSize="10">Surface Temp (TT-102)</text>
          <text x="893" y="92" textAnchor="end" fill="var(--color-thermal-ink)" fontSize="12" fontWeight="700" fontFamily="var(--font-sans)">
            {heatLoadFmt.value}{heatLoadFmt.unit}
          </text>

          <text x="718" y="115" fill="var(--color-ink)" fontSize="10">Heater Input Power</text>
          <text x="893" y="115" textAnchor="end" fill="var(--color-power-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.heaterPowerW.toFixed(1)} W
          </text>

          <text x="718" y="138" fill="var(--color-ink)" fontSize="10">Heat Removed by Water</text>
          <text x="893" y="138" textAnchor="end" fill="var(--color-energy-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.heatRemovedByWaterW.toFixed(1)} W
          </text>

          <text x="718" y="161" fill="var(--color-ink)" fontSize="10">Water In / Out</text>
          <text x="893" y="161" textAnchor="end" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {inletFmt.value}° → {outletFmt.value}°{units.temperature}
          </text>

          <text x="718" y="182" fill="var(--color-muted)" fontSize="9.5" fontFamily="var(--font-sans)">
            ΔT Water: +{p.waterDeltaTC.toFixed(2)} °C (TEG Coupled)
          </text>
        </g>

        {/* ============================================================
            NODE 5: COOLING TOWER & VAPOR RECOVERY
           ============================================================ */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open water recovery"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/water-recovery')}>
          <rect x="655" y="218" width="240" height="122" rx="10" fill="var(--color-surface)" stroke="var(--color-water)" strokeWidth="1.75" />
          <rect x="655" y="218" width="240" height="24" rx="10" fill="var(--color-inset)" />
          <text x="775" y="234" textAnchor="middle" fill="var(--color-water-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            COOLING TOWER + CPU FAN
          </text>

          <text x="668" y="262" fill="var(--color-muted)" fontSize="9.5">Ambient Temp (TT-001)</text>
          <text x="883" y="262" textAnchor="end" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {ambientFmt.value} {ambientFmt.unit}
          </text>

          <text x="668" y="282" fill="var(--color-muted)" fontSize="9.5">Inlet / Outlet RH</text>
          <text x="883" y="282" textAnchor="end" fill="var(--color-ocean)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.inletHumidityPct.toFixed(1)}% → {p.outletHumidityPct.toFixed(1)}%
          </text>

          <text x="668" y="302" fill="var(--color-muted)" fontSize="9.5">CPU Fan (KW-402)</text>
          <text x="883" y="302" textAnchor="end" fill="var(--color-power-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.actualFanPct > 0 ? `${p.actualFanPct.toFixed(0)}% · ${p.cpuFanPowerW.toFixed(1)} W` : 'OFF'}
          </text>

          <text x="668" y="324" fill="var(--color-muted)" fontSize="9.5">Cooling Power Total</text>
          <text x="883" y="324" textAnchor="end" fill="var(--color-energy-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {p.totalCoolingPowerW.toFixed(1)} W
          </text>
        </g>
      </svg>
    </div>
  );
};
