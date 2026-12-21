import { handleDiagramKey } from '../../utils/diagram';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useThermoLoop } from '../../context/ThermoLoopContext';
import { reading, formatFlow, formatPowerFromKw, formatPowerFromMw, formatTemp } from '../../utils/units';

export const ScadaFlowDiagram: React.FC = () => {
  const { telemetry, controls, isRunning, units } = useThermoLoop();
  const navigate = useNavigate();

  const flowClassFast = isRunning ? 'animate-flow-fast' : '';
  const flowClassMed = isRunning ? 'animate-flow-medium' : '';
  const flowClassSlow = isRunning ? 'animate-flow-slow' : '';

  const supplyFmt = formatTemp(telemetry.cooling.supplyTempC, units);
  const returnFmt = formatTemp(telemetry.cooling.returnTempC, units);
  const flowFmt = formatFlow(telemetry.cooling.primaryFlowLpm, units);
  const itFmt = formatPowerFromMw(telemetry.power.itComputeLoadMw, units);
  const heatFmt = formatPowerFromMw(telemetry.energy.wasteHeatCapturedMw, units);
  const orcFmt = formatPowerFromKw(telemetry.energy.orcElectricOutputKw, units);
  const hpFmt = formatPowerFromMw(telemetry.energy.heatPumpExportMw, units);
  const waterRecFmt = formatFlow(telemetry.water.totalRecoveredLpm, units, 1);
  const makeupFmt = formatFlow(telemetry.water.rawMakeupLpm, units, 1);

  return (
    <div className="relative w-full overflow-x-auto rounded-lg border border-rule bg-header p-3 scada-grid-bg">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5 text-water-ink">
            <span className="h-2 w-4 rounded-full bg-water" /> Cold Supply / Reclaimed Water
          </span>
          <span className="flex items-center gap-1.5 text-thermal-ink">
            <span className="h-2 w-4 rounded-full bg-thermal" /> Hot Thermal / Waste Heat Loop
          </span>
          <span className="flex items-center gap-1.5 text-energy-ink">
            <span className="h-2 w-4 rounded-full bg-energy" /> Recovered Energy (ORC / District)
          </span>
          <span className="flex items-center gap-1.5 text-power-ink">
            <span className="h-2 w-4 rounded-full bg-power" /> Electrical Power Bus
          </span>
        </div>
        <span className="tabular-readout text-xs text-muted">
          CLICK ANY SUBSYSTEM NODE TO INSPECT · SIMULATED P&amp;ID
        </span>
      </div>

      <svg
        viewBox="0 0 1040 390"
        className="h-auto min-w-[760px] w-full select-none"
        role="group"
        aria-label="THERMOLOOP Integrated Water and Waste Heat Recovery P&ID Schematic"
      >
        <defs>
          <marker id="arrowCyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-ocean)" />
          </marker>
          <marker id="arrowOrange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-thermal)" />
          </marker>
          <marker id="arrowGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-energy)" />
          </marker>
          <marker id="arrowYellow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-power)" />
          </marker>
        </defs>

        {/* PIPELINE TRACKS (Background static pipes) */}
        {/* Power Bus to AI Pods */}
        <path d="M 110 65 L 110 115" stroke="var(--color-power-soft)" strokeWidth="5" fill="none" />
        <path d="M 110 65 L 110 115" stroke="var(--color-power)" strokeWidth="2.5" fill="none" className={flowClassFast} markerEnd="url(#arrowYellow)" />

        {/* CDU Cold Supply -> AI GPU Pods */}
        <path d="M 305 150 L 210 150" stroke="var(--color-water-soft)" strokeWidth="6" fill="none" />
        <path d="M 305 150 L 210 150" stroke="var(--color-ocean)" strokeWidth="3" fill="none" className={flowClassFast} markerEnd="url(#arrowCyan)" />

        {/* AI GPU Pods Hot Return -> Plate Heat Exchanger */}
        <path d="M 210 215 L 305 215" stroke="var(--color-copper)" strokeWidth="6" fill="none" />
        <path d="M 210 215 L 305 215" stroke="var(--color-thermal)" strokeWidth="3" fill="none" className={flowClassFast} markerEnd="url(#arrowOrange)" />

        {/* PHE -> 3-Way Valve -> Energy Recovery (ORC / Heat Pump) */}
        <path d="M 485 160 L 635 160 L 635 110 L 690 110" stroke="var(--color-copper)" strokeWidth="6" fill="none" />
        <path d="M 485 160 L 635 160 L 635 110 L 690 110" stroke="var(--color-thermal)" strokeWidth="3" fill="none" className={flowClassFast} markerEnd="url(#arrowOrange)" />

        {/* PHE -> Cooling Tower Loop */}
        <path d="M 485 215 L 555 215 L 555 280 L 690 280" stroke="var(--color-copper)" strokeWidth="5" fill="none" />
        <path d="M 485 215 L 555 215 L 555 280 L 690 280" stroke="var(--color-rust)" strokeWidth="2.5" fill="none" className={flowClassMed} markerEnd="url(#arrowOrange)" />

        {/* Cooling Tower -> Water Recovery (Condensate & Blowdown) */}
        <path d="M 690 320 L 485 320" stroke="var(--color-water-soft)" strokeWidth="5" fill="none" />
        <path d="M 690 320 L 485 320" stroke="var(--color-ocean)" strokeWidth="2.5" fill="none" className={flowClassMed} markerEnd="url(#arrowCyan)" />

        {/* Water Recovery -> Reclaimed Supply back to CDU/Tower */}
        <path d="M 395 275 L 395 248" stroke="var(--color-water-soft)" strokeWidth="5" fill="none" />
        <path d="M 395 275 L 395 248" stroke="var(--color-ocean)" strokeWidth="2.5" fill="none" className={flowClassMed} markerEnd="url(#arrowCyan)" />

        {/* ORC Electric Output -> Facility Power Bus (Feedback loop across top) */}
        <path d="M 880 75 L 940 75 L 940 30 L 207 30" stroke="var(--color-mint)" strokeWidth="5" fill="none" />
        <path
          d="M 880 75 L 940 75 L 940 30 L 207 30"
          stroke={telemetry.energy.orcElectricOutputKw > 0 ? 'var(--color-energy)' : 'var(--color-muted)'}
          strokeWidth="2.5"
          fill="none"
          className={telemetry.energy.orcElectricOutputKw > 0 ? flowClassFast : ''}
          markerEnd="url(#arrowGreen)"
        />

        {/* Heat Pump District Heat Export */}
        <path d="M 880 140 L 975 140" stroke="var(--color-mint)" strokeWidth="5" fill="none" />
        <path
          d="M 880 140 L 975 140"
          stroke={telemetry.energy.heatPumpExportMw > 0 ? 'var(--color-energy)' : 'var(--color-muted)'}
          strokeWidth="2.5"
          fill="none"
          className={telemetry.energy.heatPumpExportMw > 0 ? flowClassSlow : ''}
          markerEnd="url(#arrowGreen)"
        />

        {/* Raw City Makeup Pipe into Water Recovery */}
        <path d="M 190 320 L 305 320" stroke="var(--color-water-soft)" strokeWidth="4" fill="none" />
        <path d="M 190 320 L 305 320" stroke="var(--color-water)" strokeWidth="2" fill="none" className={flowClassSlow} markerEnd="url(#arrowCyan)" />

        {/* NODE 0: UTILITY POWER BUS */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open power consumption"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/power-consumption')}>
          <rect x="35" y="15" width="172" height="50" rx="8" fill="var(--color-surface)" stroke="var(--color-power)" strokeWidth="1.5" />
          <text x="47" y="34" fill="var(--color-power-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            KW-402 · POWER BUS
          </text>
          <text x="47" y="52" fill="var(--color-brand)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {formatPowerFromMw(telemetry.power.totalFacilityLoadMw, units).value} {units.power} · PUE {telemetry.power.pue.toFixed(2)}
          </text>
        </g>

        {/* NODE 1: AI GPU CLUSTER */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open live monitoring"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/live-monitoring')}>
          <rect x="30" y="115" width="180" height="130" rx="10" fill="var(--color-surface)" stroke="var(--color-thermal)" strokeWidth="1.75" />
          <rect x="30" y="115" width="180" height="24" rx="10" fill="var(--color-inset)" />
          <text x="42" y="131" fill="var(--color-thermal-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            AI GPU PODS A1–A4
          </text>
          <text x="42" y="158" fill="var(--color-muted)" fontSize="10">Compute IT Load</text>
          <text x="196" y="158" textAnchor="end" fill="var(--color-power-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {itFmt.value} {itFmt.unit}
          </text>
          <text x="42" y="180" fill="var(--color-muted)" fontSize="10">DLC Supply (TT-101)</text>
          <text x="196" y="180" textAnchor="end" fill="var(--color-ocean)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {supplyFmt.value}{supplyFmt.unit}
          </text>
          <text x="42" y="202" fill="var(--color-muted)" fontSize="10">Rack Return (TT-102)</text>
          <text x="196" y="202" textAnchor="end" fill="var(--color-thermal-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {returnFmt.value}{returnFmt.unit}
          </text>
          <text x="42" y="226" fill="var(--color-muted)" fontSize="10">Loop ΔT</text>
          <text x="196" y="226" textAnchor="end" fill="var(--color-brand)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.cooling.deltaTC.toFixed(1)} °C
          </text>
        </g>

        {/* NODE 2: CDU & PLATE HEAT EXCHANGER */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open cooling system"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/cooling-system')}>
          <rect x="305" y="120" width="180" height="128" rx="10" fill="var(--color-surface)" stroke="var(--color-ocean)" strokeWidth="1.75" />
          <rect x="305" y="120" width="180" height="24" rx="10" fill="var(--color-inset)" />
          <text x="317" y="136" fill="var(--color-ocean)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            CDU + PLATE HX-101
          </text>
          <text x="317" y="164" fill="var(--color-muted)" fontSize="10">Header Flow (FT-104)</text>
          <text x="472" y="164" textAnchor="end" fill="var(--color-ocean)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {flowFmt.value} {flowFmt.unit}
          </text>
          <text x="317" y="186" fill="var(--color-muted)" fontSize="10">Manifold Press (PT-105)</text>
          <text x="472" y="186" textAnchor="end" fill="var(--color-brand)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.cooling.cduPressureBar.toFixed(2)} bar
          </text>
          <text x="317" y="208" fill="var(--color-muted)" fontSize="10">HX Effectiveness</text>
          <text x="472" y="208" textAnchor="end" fill="var(--color-energy-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.cooling.heatExchangerEffPct.toFixed(1)}%
          </text>
          <text x="317" y="230" fill="var(--color-muted)" fontSize="10">VFDs</text>
          <text x="472" y="230" textAnchor="end" fill="var(--color-brand)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            P1: 78% · P2: {telemetry.cooling.pump2Pct.toFixed(0)}%
          </text>
        </g>

        {/* 3-WAY THERMAL RECOVERY VALVE */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open equipment control"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/equipment-control')}>
          <circle cx="575" cy="160" r="24" fill="var(--color-surface)" stroke="var(--color-thermal)" strokeWidth="1.75" />
          <text x="575" y="157" textAnchor="middle" fill="var(--color-thermal-ink)" fontSize="9" fontWeight="700" fontFamily="var(--font-sans)">
            VLV-301
          </text>
          <text x="575" y="170" textAnchor="middle" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {controls.recoveryBypassValvePct}%
          </text>
        </g>

        {/* NODE 3: ENERGY RECOVERY (ORC + HEAT PUMP) */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open energy recovery"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/energy-recovery')}>
          <rect x="690" y="55" width="190" height="125" rx="10" fill="var(--color-surface)" stroke="var(--color-energy)" strokeWidth="1.75" />
          <rect x="690" y="55" width="190" height="24" rx="10" fill="var(--color-energy-soft)" />
          <text x="702" y="71" fill="var(--color-energy-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            ENERGY RECOVERY LOOP
          </text>
          <text x="702" y="99" fill="var(--color-muted)" fontSize="10">Heat Captured (QT-301)</text>
          <text x="868" y="99" textAnchor="end" fill="var(--color-thermal-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {heatFmt.value} {heatFmt.unit}th
          </text>
          <text x="702" y="121" fill="var(--color-muted)" fontSize="10">ORC Output (KW-302)</text>
          <text x="868" y="121" textAnchor="end" fill="var(--color-energy-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {orcFmt.value} {orcFmt.unit}e
          </text>
          <text x="702" y="143" fill="var(--color-muted)" fontSize="10">District Export (QT-303)</text>
          <text x="868" y="143" textAnchor="end" fill="var(--color-energy-ink)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {hpFmt.value} {hpFmt.unit}th
          </text>
          <text x="702" y="165" fill="var(--color-muted)" fontSize="10">COP / Offset</text>
          <text x="868" y="165" textAnchor="end" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {reading(telemetry.energy.systemCop, 2)} · {telemetry.energy.dailyCo2AvoidedTons.toFixed(1)} t/d
          </text>
        </g>

        {/* DISTRICT EXPORT LABEL */}
        <text x="935" y="128" fill="var(--color-energy-ink)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-sans)">
          DISTRICT HEAT
        </text>
        <text x="935" y="156" fill="var(--color-muted)" fontSize="9.5" fontFamily="var(--font-sans)">
          {hpFmt.value} {hpFmt.unit}th
        </text>

        {/* ORC FEEDBACK LABEL */}
        <text x="560" y="22" textAnchor="middle" fill="var(--color-energy-ink)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-sans)">
          THEORETICAL ORC OFFSET: +{orcFmt.value} {orcFmt.unit}e
        </text>

        {/* NODE 4: HYBRID COOLING TOWER */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open cooling system"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/cooling-system')}>
          <rect x="690" y="232" width="190" height="122" rx="10" fill="var(--color-surface)" stroke="var(--color-rust)" strokeWidth="1.5" />
          <rect x="690" y="232" width="190" height="24" rx="10" fill="var(--color-thermal-soft)" />
          <text x="702" y="248" fill="var(--color-thermal-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            COOLING TOWER + PLUME
          </text>
          <text x="702" y="276" fill="var(--color-muted)" fontSize="10">Rejected Heat</text>
          <text x="868" y="276" textAnchor="end" fill="var(--color-thermal-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.cooling.heatRejectedMw.toFixed(2)} MWth
          </text>
          <text x="702" y="298" fill="var(--color-muted)" fontSize="10">Tower Approach</text>
          <text x="868" y="298" textAnchor="end" fill="var(--color-brand)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.cooling.towerApproachC.toFixed(1)} °C
          </text>
          <text x="702" y="320" fill="var(--color-muted)" fontSize="10">Evap / Plume Loss</text>
          <text x="868" y="320" textAnchor="end" fill="var(--color-water-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {formatFlow(telemetry.water.evaporationLossLpm, units, 1).value} {units.flow}
          </text>
          <text x="702" y="342" fill="var(--color-muted)" fontSize="10">Ambient Dry / Wet</text>
          <text x="868" y="342" textAnchor="end" fill="var(--color-muted)" fontSize="10" fontFamily="var(--font-sans)">
            {telemetry.ambientDryBulbC.toFixed(1)}° / {telemetry.ambientWetBulbC.toFixed(1)}°C
          </text>
        </g>

        {/* NODE 5: WATER RECOVERY SKID */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open water recovery"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/water-recovery')}>
          <rect x="305" y="275" width="180" height="98" rx="10" fill="var(--color-surface)" stroke="var(--color-ocean)" strokeWidth="1.75" />
          <rect x="305" y="275" width="180" height="24" rx="10" fill="var(--color-water-soft)" />
          <text x="317" y="291" fill="var(--color-ocean)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            WATER RECOVERY (RO/UF)
          </text>
          <text x="317" y="317" fill="var(--color-muted)" fontSize="10">Reclaimed Stream</text>
          <text x="472" y="317" textAnchor="end" fill="var(--color-ocean)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {waterRecFmt.value} {waterRecFmt.unit}
          </text>
          <text x="317" y="338" fill="var(--color-muted)" fontSize="10">Recovery Efficiency</text>
          <text x="472" y="338" textAnchor="end" fill="var(--color-energy-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.water.recoveryEfficiencyPct.toFixed(1)}%
          </text>
          <text x="317" y="359" fill="var(--color-muted)" fontSize="10">Tank / WUE</text>
          <text x="472" y="359" textAnchor="end" fill="var(--color-brand)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
            {telemetry.water.bufferTankLevelPct.toFixed(1)}% · {telemetry.water.wueLkWh.toFixed(2)}
          </text>
        </g>

        {/* RAW MUNICIPAL MAKEUP BOX */}
        <g className="cursor-pointer" role="button" tabIndex={0}
           aria-label="Open water recovery"
           onKeyDown={handleDiagramKey}
           onClick={() => navigate('/water-recovery')}>
          <rect x="35" y="295" width="155" height="52" rx="8" fill="var(--color-surface)" stroke="var(--color-water)" strokeWidth="1.2" strokeDasharray="4 2" />
          <text x="47" y="315" fill="var(--color-water-ink)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-sans)">
            MUNICIPAL MAKEUP
          </text>
          <text x="47" y="334" fill="var(--color-brand)" fontSize="11.5" fontWeight="700" fontFamily="var(--font-sans)">
            {makeupFmt.value} {makeupFmt.unit}
          </text>
        </g>
      </svg>
    </div>
  );
};
