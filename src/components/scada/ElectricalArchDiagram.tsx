import { handleDiagramKey } from '../../utils/diagram';
import React, { useState } from 'react';
import { useThermoLoop } from '../../context/ThermoLoopContext';

type ArchNodeId =
  | 'ac-mains'
  | 'smps'
  | 'cpu-fan'
  | 'pump'
  | 'heat-load'
  | 'laptop-usb'
  | 'esp32'
  | 'power-sensor'
  | 'flow-sensor'
  | 'temp-sensors'
  | 'humidity-sensors'
  | 'dashboard';

export const ElectricalArchDiagram: React.FC = () => {
  const { telemetry, isRunning } = useThermoLoop();
  const [selectedNode, setSelectedNode] = useState<ArchNodeId>('esp32');
  const p = telemetry.proto;

  const powerAnim = isRunning ? 'animate-flow-fast' : '';
  const dataAnim = isRunning ? 'animate-flow-medium' : '';
  const ctrlAnim = isRunning ? 'animate-flow-slow' : '';

  const nodeDetails: Record<
    ArchNodeId,
    { title: string; role: string; electrical: string; interface: string; status: string }
  > = {
    'ac-mains': {
      title: '230 V AC Mains Input',
      role: 'Primary laboratory / facility AC supply feeding the SMPS',
      electrical: 'Design: 230 V AC · 50 Hz · AC power N/A',
      interface: 'Fused IEC Mains Breaker + Surge Guard',
      status: 'DESIGN INPUT',
    },
    smps: {
      title: 'Simulated SMPS',
      role: 'Steps down 230 V AC to regulated DC power rail for loads',
      electrical: `${p.smpsVoltageV.toFixed(2)} V DC · ${p.smpsCurrentA.toFixed(2)} A · ${p.smpsPowerW.toFixed(1)} W`,
      interface: 'Power Rail Bus → Fan, Pump & Heat Load',
      status: p.smpsOnline ? 'REGULATED ONLINE' : 'OFFLINE',
    },
    'cpu-fan': {
      title: 'Cooling Tower / CPU Fan (KW-402)',
      role: 'Forced airflow across cooling tower radiator / cold plate',
      electrical: `${p.smpsVoltageV.toFixed(1)} V DC · ${p.cpuFanPowerW.toFixed(2)} W (${p.actualFanPct.toFixed(0)}% PWM)`,
      interface: 'DC power from SMPS + 25 kHz PWM Control from ESP32 GPIO',
      status: p.actualFanPct > 0 ? 'RUNNING' : 'STOPPED',
    },
    pump: {
      title: 'DC Water Circulation Pump (KW-403)',
      role: 'Circulates coolant through flow sensor and CPU heat block',
      electrical: `${p.smpsVoltageV.toFixed(1)} V DC · ${p.waterPumpPowerW.toFixed(2)} W (${p.waterFlowLpm.toFixed(2)} L/min)`,
      interface: 'DC power from SMPS + MOSFET PWM Control from ESP32 GPIO',
      status: p.actualPumpPct > 0 ? 'RUNNING' : 'STOPPED',
    },
    'heat-load': {
      title: 'CPU Heat Load Cartridge Heater (KW-401)',
      role: 'Simulates high-density AI processor thermal dissipation',
      electrical: `${p.smpsVoltageV.toFixed(1)} V DC · ${p.heaterPowerW.toFixed(1)} W · Surface ${p.heatLoadTempC.toFixed(1)} °C`,
      interface: 'SMPS High-Current Feed + SSR/MOSFET Duty Control from ESP32',
      status: p.heaterPowerW > 0 ? 'HEATING ACTIVE' : 'HEATER OFF',
    },
    'laptop-usb': {
      title: 'Host Workstation / Laptop USB Port',
      role: 'Supplies 5 V USB logic power to ESP32 and receives serial telemetry',
      electrical: 'USB voltage and current N/A',
      interface: 'USB-CDC Serial Bridge (115200 baud)',
      status: 'HARDWARE N/A',
    },
    esp32: {
      title: 'ESP32 IoT Microcontroller Hub',
      role: 'Acquires all sensor streams, generates PWM/SSR controls & streams JSON over USB Serial',
      electrical: '3.3 V Logic Core (Powered via Laptop USB 5V)',
      interface: 'I2C (INA219), 1-Wire (DS18B20), Pulse ISR (Flow), Single-Bus (DHT22), USB UART',
      status: `VIRTUAL @ ${p.usbSerialBaud} BAUD`,
    },
    'power-sensor': {
      title: 'DC Power & Current Sensor (INA219 / ACS712)',
      role: 'Measures SMPS DC bus voltage, total current & load power',
      electrical: `${p.smpsVoltageV.toFixed(2)} V · ${p.smpsCurrentA.toFixed(2)} A · ${p.smpsPowerW.toFixed(1)} W`,
      interface: 'I2C Data Bus (SDA/SCL) → ESP32',
      status: 'SAMPLING',
    },
    'flow-sensor': {
      title: 'Hall-Effect Water Flow Sensor (FT-101)',
      role: 'Counts turbine pulse frequency proportional to coolant L/min',
      electrical: `${p.waterFlowLpm.toFixed(2)} L/min · Total ${p.totalWaterCirculatedL.toFixed(1)} L`,
      interface: 'Digital Pulse Interrupt → ESP32 GPIO',
      status: 'PULSING',
    },
    'temp-sensors': {
      title: 'Thermal Sensor Array (TT-001, TT-101..103, TT-301..302)',
      role: 'Monitors Heat Load, Water Inlet/Outlet, Ambient & TEG Hot/Cold temperatures',
      electrical: `Load ${p.heatLoadTempC.toFixed(1)}°C | In ${p.waterInletTempC.toFixed(1)}°C | Out ${p.waterOutletTempC.toFixed(1)}°C`,
      interface: '1-Wire / ADC Data Bus → ESP32',
      status: '6 SIMULATED CHANNELS',
    },
    'humidity-sensors': {
      title: 'Inlet & Outlet Humidity Sensors (RH-201, RH-202)',
      role: 'Tracks cooling tower air moisture pickup for condensate recovery calculation',
      electrical: `Inlet ${p.inletHumidityPct.toFixed(1)}% RH → Outlet ${p.outletHumidityPct.toFixed(1)}% RH`,
      interface: 'Digital Single-Wire → ESP32 GPIO',
      status: '2 SIMULATED CHANNELS',
    },
    dashboard: {
      title: 'THERMOLOOP Web Dashboard (React + SCADA UI)',
      role: 'Parses simulated ESP32 telemetry stream, updates KPIs, SVG twins & alarms',
      electrical: `Runtime: ${Math.floor(p.runtimeSeconds / 60)}m ${Math.floor(p.runtimeSeconds % 60)}s`,
      interface: 'Receives ESP32 → USB Serial Telemetry Stream',
      status: isRunning ? 'LIVE RENDERING' : 'PAUSED',
    },
  };

  const activeInfo = nodeDetails[selectedNode];

  const boxStroke = (id: ArchNodeId, defaultColor: string) =>
    selectedNode === id ? 'var(--color-brand)' : defaultColor;

  return (
    <div className="rounded-xl border border-outline bg-header p-4">
      {/* Signal Separation Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 font-semibold text-power-ink">
            <span className="h-1 w-6 bg-power" /> Power Connections (230V AC / DC / 5V USB)
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-water-ink">
            <span className="h-1 w-6 border-b-2 border-dotted border-water" /> Data &amp; Sensor Telemetry / USB Serial
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-energy-ink">
            <span className="h-1 w-6 border-b-2 border-dashed border-energy" /> PWM / Relay Control Signals
          </span>
        </div>
        <span className="tabular-readout text-xs text-muted">
          CLICK ANY COMPONENT TO INSPECT ELECTRICAL &amp; SIGNAL DETAILS
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 1080 420"
          className="h-auto min-w-[820px] w-full select-none"
          role="group"
          aria-label="Interactive Electrical Architecture Diagram separating Power, Data, and Control connections"
        >
          <defs>
            <marker id="arrPower" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-power)" />
            </marker>
            <marker id="arrData" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-ocean)" />
            </marker>
            <marker id="arrCtrl" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-energy)" />
            </marker>
          </defs>

          {/* ZONE BACKGROUNDS */}
          <rect x="16" y="12" width="1048" height="156" rx="12" fill="var(--color-power-soft)" fillOpacity="0.28" stroke="var(--color-power)" strokeOpacity="0.25" />
          <text x="30" y="30" fill="var(--color-power-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            HIGH-POWER ACTUATION RAIL (230 V AC → SMPS DC)
          </text>

          <rect x="16" y="182" width="1048" height="226" rx="12" fill="var(--color-water-soft)" fillOpacity="0.35" stroke="var(--color-ocean)" strokeOpacity="0.25" />
          <text x="30" y="200" fill="var(--color-ocean)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            EMBEDDED DATA &amp; CONTROL RAIL (LAPTOP USB → ESP32 → SENSORS → USB SERIAL → WEBSITE DASHBOARD)
          </text>

          {/* ============================================================
              1. POWER CONNECTIONS (YELLOW SOLID / FLOWING)
             ============================================================ */}
          {/* 230V AC -> SMPS */}
          <path d="M 185 95 L 260 95" stroke="var(--color-power)" strokeWidth="4" fill="none" markerEnd="url(#arrPower)" />
          <text x="222" y="85" textAnchor="middle" fill="var(--color-power-ink)" fontSize="9.5" fontFamily="var(--font-sans)">230V AC</text>

          {/* SMPS -> Power Distribution Bus */}
          <path d="M 455 95 L 555 95" stroke="var(--color-power)" strokeWidth="4" fill="none" className={powerAnim} />
          <path d="M 555 58 L 555 138" stroke="var(--color-power)" strokeWidth="3.5" fill="none" />
          {/* Bus branches to CPU Fan, Pump, Heat Load */}
          <path d="M 555 58 L 645 58" stroke="var(--color-power)" strokeWidth="3" fill="none" className={powerAnim} markerEnd="url(#arrPower)" />
          <path d="M 555 98 L 645 98" stroke="var(--color-power)" strokeWidth="3" fill="none" className={powerAnim} markerEnd="url(#arrPower)" />
          <path d="M 555 138 L 645 138" stroke="var(--color-power)" strokeWidth="3" fill="none" className={powerAnim} markerEnd="url(#arrPower)" />
          <text x="505" y="84" textAnchor="middle" fill="var(--color-power-ink)" fontSize="9.5" fontFamily="var(--font-sans)">
            {p.smpsVoltageV.toFixed(1)}V DC
          </text>

          {/* Laptop USB 5V Power -> ESP32 */}
          <path d="M 190 278 L 285 278" stroke="var(--color-power)" strokeWidth="3" fill="none" markerEnd="url(#arrPower)" />
          <text x="237" y="268" textAnchor="middle" fill="var(--color-power-ink)" fontSize="9" fontFamily="var(--font-sans)">
            USB 5V PWR
          </text>

          {/* ============================================================
              2. DATA CONNECTIONS (CYAN DOTTED / FLOWING)
             ============================================================ */}
          {/* Sensors -> ESP32 */}
          <path d="M 645 225 L 545 225 L 545 270 L 490 270" stroke="var(--color-ocean)" strokeWidth="2.4" strokeDasharray="3 4" fill="none" markerEnd="url(#arrData)" />
          <path d="M 645 270 L 490 270" stroke="var(--color-ocean)" strokeWidth="2.4" strokeDasharray="3 4" fill="none" markerEnd="url(#arrData)" />
          <path d="M 645 315 L 545 315 L 545 284 L 490 284" stroke="var(--color-ocean)" strokeWidth="2.4" strokeDasharray="3 4" fill="none" markerEnd="url(#arrData)" />
          <path d="M 645 360 L 560 360 L 560 295 L 490 295" stroke="var(--color-ocean)" strokeWidth="2.4" strokeDasharray="3 4" fill="none" markerEnd="url(#arrData)" />

          {/* ESP32 -> USB Serial -> Website Dashboard */}
          <path d="M 385 322 L 385 372 L 855 372 L 855 348" stroke="var(--color-water-soft)" strokeWidth="5" fill="none" />
          <path d="M 385 322 L 385 372 L 855 372 L 855 348" stroke="var(--color-ocean)" strokeWidth="2.8" fill="none" className={dataAnim} markerEnd="url(#arrData)" />
          <text x="615" y="392" textAnchor="middle" fill="var(--color-ocean)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">
            VIRTUAL ESP32 → USB SERIAL ({p.usbSerialBaud} BAUD JSON TELEMETRY) → WEBSITE DASHBOARD
          </text>

          {/* ============================================================
              3. CONTROL SIGNALS (EMERALD DASHED)
             ============================================================ */}
          <path d="M 435 245 L 435 162 L 735 162 L 735 154" stroke="var(--color-energy)" strokeWidth="2.2" strokeDasharray="6 4" fill="none" className={ctrlAnim} markerEnd="url(#arrCtrl)" />
          <path d="M 435 162 L 895 162 L 895 112 L 840 112" stroke="var(--color-energy)" strokeWidth="2" strokeDasharray="6 4" fill="none" />
          <path d="M 895 112 L 895 58 L 840 58" stroke="var(--color-energy)" strokeWidth="2" strokeDasharray="6 4" fill="none" markerEnd="url(#arrCtrl)" />
          <text x="595" y="176" textAnchor="middle" fill="var(--color-energy-ink)" fontSize="9.5" fontWeight="700" fontFamily="var(--font-sans)">
            ESP32 PWM / MOSFET CONTROL SIGNALS
          </text>

          {/* ============================================================
              COMPONENTS (CLICKABLE)
             ============================================================ */}
          {/* 230V AC Mains */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect ac mains"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('ac-mains')}>
            <rect x="35" y="55" width="150" height="80" rx="8" fill="var(--color-surface)" stroke={boxStroke('ac-mains', 'var(--color-power)')} strokeWidth="2" />
            <text x="110" y="79" textAnchor="middle" fill="var(--color-power-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">230 V AC MAINS</text>
            <text x="110" y="100" textAnchor="middle" fill="var(--color-brand)" fontSize="10" fontFamily="var(--font-sans)">AC power N/A</text>
            <text x="110" y="119" textAnchor="middle" fill="var(--color-muted)" fontSize="9.5" fontFamily="var(--font-sans)">Breaker + Surge</text>
          </g>

          {/* SMPS */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect smps"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('smps')}>
            <rect x="265" y="50" width="190" height="90" rx="8" fill="var(--color-surface)" stroke={boxStroke('smps', 'var(--color-power)')} strokeWidth="2" />
            <text x="360" y="73" textAnchor="middle" fill="var(--color-power-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">SMPS (AC → DC)</text>
            <text x="360" y="96" textAnchor="middle" fill="var(--color-brand)" fontSize="12" fontWeight="700" fontFamily="var(--font-sans)">
              {p.smpsVoltageV.toFixed(2)}V · {p.smpsCurrentA.toFixed(2)}A
            </text>
            <text x="360" y="117" textAnchor="middle" fill="var(--color-power-ink)" fontSize="10.5" fontFamily="var(--font-sans)">
              Output: {p.smpsPowerW.toFixed(1)} W
            </text>
          </g>

          {/* Loads: CPU Fan, Water Pump, Heat Load */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect cpu fan"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('cpu-fan')}>
            <rect x="650" y="40" width="188" height="34" rx="6" fill="var(--color-surface)" stroke={boxStroke('cpu-fan', 'var(--color-water)')} strokeWidth="1.6" />
            <text x="662" y="61" fill="var(--color-water-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">CPU FAN</text>
            <text x="826" y="61" textAnchor="end" fill="var(--color-power-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
              {p.cpuFanPowerW.toFixed(1)} W ({p.actualFanPct > 0 ? `${p.actualFanPct.toFixed(0)}%` : 'OFF'})
            </text>
          </g>

          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect pump"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('pump')}>
            <rect x="650" y="81" width="188" height="34" rx="6" fill="var(--color-surface)" stroke={boxStroke('pump', 'var(--color-water)')} strokeWidth="1.6" />
            <text x="662" y="102" fill="var(--color-water-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">MOTOR / PUMP</text>
            <text x="826" y="102" textAnchor="end" fill="var(--color-power-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
              {p.waterPumpPowerW.toFixed(1)} W ({p.actualPumpPct > 0 ? `${p.actualPumpPct.toFixed(0)}%` : 'OFF'})
            </text>
          </g>

          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect heat load"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('heat-load')}>
            <rect x="650" y="122" width="188" height="34" rx="6" fill="var(--color-surface)" stroke={boxStroke('heat-load', 'var(--color-thermal)')} strokeWidth="1.6" />
            <text x="662" y="143" fill="var(--color-thermal-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">HEAT LOAD</text>
            <text x="826" y="143" textAnchor="end" fill="var(--color-power-ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-sans)">
              {p.heaterPowerW.toFixed(1)} W ({p.heatLoadTempC.toFixed(1)}°C)
            </text>
          </g>

          {/* Laptop USB */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect laptop usb"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('laptop-usb')}>
            <rect x="35" y="242" width="155" height="72" rx="8" fill="var(--color-surface)" stroke={boxStroke('laptop-usb', 'var(--color-water)')} strokeWidth="1.8" />
            <text x="112" y="268" textAnchor="middle" fill="var(--color-ocean)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">LAPTOP USB</text>
            <text x="112" y="288" textAnchor="middle" fill="var(--color-brand)" fontSize="10" fontFamily="var(--font-sans)">5V Logic Supply</text>
            <text x="112" y="303" textAnchor="middle" fill="var(--color-muted)" fontSize="9" fontFamily="var(--font-sans)">+ USB-CDC Host</text>
          </g>

          {/* ESP32 Hub */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect esp32"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('esp32')}>
            <rect x="290" y="244" width="200" height="78" rx="8" fill="var(--color-water-soft)" stroke={boxStroke('esp32', 'var(--color-ocean)')} strokeWidth="2.2" />
            <text x="390" y="269" textAnchor="middle" fill="var(--color-ocean)" fontSize="12" fontWeight="700" fontFamily="var(--font-sans)">ESP32 MCU HUB</text>
            <text x="390" y="290" textAnchor="middle" fill="var(--color-energy-ink)" fontSize="10" fontFamily="var(--font-sans)">3.3V · Wi-Fi/USB-UART</text>
            <text x="390" y="308" textAnchor="middle" fill="var(--color-ink)" fontSize="9.5" fontFamily="var(--font-sans)">I2C · 1-Wire · PWM · ISR</text>
          </g>

          {/* Sensors Column */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect power sensor"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('power-sensor')}>
            <rect x="650" y="208" width="195" height="33" rx="6" fill="var(--color-surface)" stroke={boxStroke('power-sensor', 'var(--color-power)')} strokeWidth="1.6" />
            <text x="662" y="229" fill="var(--color-power-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">POWER SENSOR</text>
            <text x="835" y="229" textAnchor="end" fill="var(--color-brand)" fontSize="9.5" fontFamily="var(--font-sans)">
              {p.smpsVoltageV.toFixed(1)}V / {p.smpsCurrentA.toFixed(1)}A
            </text>
          </g>

          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect flow sensor"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('flow-sensor')}>
            <rect x="650" y="252" width="195" height="33" rx="6" fill="var(--color-surface)" stroke={boxStroke('flow-sensor', 'var(--color-ocean)')} strokeWidth="1.6" />
            <text x="662" y="273" fill="var(--color-ocean)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">FLOW SENSOR</text>
            <text x="835" y="273" textAnchor="end" fill="var(--color-brand)" fontSize="9.5" fontFamily="var(--font-sans)">
              {p.waterFlowLpm.toFixed(2)} L/min
            </text>
          </g>

          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect temp sensors"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('temp-sensors')}>
            <rect x="650" y="296" width="195" height="33" rx="6" fill="var(--color-surface)" stroke={boxStroke('temp-sensors', 'var(--color-thermal)')} strokeWidth="1.6" />
            <text x="662" y="317" fill="var(--color-thermal-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">TEMP SENSORS</text>
            <text x="835" y="317" textAnchor="end" fill="var(--color-brand)" fontSize="9.5" fontFamily="var(--font-sans)">
              {p.heatLoadTempC.toFixed(1)}° / {p.waterInletTempC.toFixed(1)}°C
            </text>
          </g>

          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect humidity sensors"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('humidity-sensors')}>
            <rect x="650" y="340" width="195" height="33" rx="6" fill="var(--color-surface)" stroke={boxStroke('humidity-sensors', 'var(--color-water)')} strokeWidth="1.6" />
            <text x="662" y="361" fill="var(--color-water-ink)" fontSize="10" fontWeight="700" fontFamily="var(--font-sans)">HUMIDITY SENSORS</text>
            <text x="835" y="361" textAnchor="end" fill="var(--color-brand)" fontSize="9.5" fontFamily="var(--font-sans)">
              {p.inletHumidityPct.toFixed(0)}% → {p.outletHumidityPct.toFixed(0)}%
            </text>
          </g>

          {/* Website Dashboard Terminal Node */}
          <g className="cursor-pointer" role="button" tabIndex={0}
             aria-label="Inspect dashboard"
             onKeyDown={handleDiagramKey}
             onClick={() => setSelectedNode('dashboard')}>
            <rect x="880" y="236" width="165" height="110" rx="10" fill="var(--color-water-soft)" stroke={boxStroke('dashboard', 'var(--color-energy)')} strokeWidth="2" />
            <text x="962" y="264" textAnchor="middle" fill="var(--color-energy-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">WEBSITE</text>
            <text x="962" y="280" textAnchor="middle" fill="var(--color-energy-ink)" fontSize="11" fontWeight="700" fontFamily="var(--font-sans)">DASHBOARD</text>
            <text x="962" y="305" textAnchor="middle" fill="var(--color-brand)" fontSize="10" fontFamily="var(--font-sans)">THERMOLOOP UI</text>
            <text x="962" y="328" textAnchor="middle" fill="var(--color-ocean)" fontSize="9.5" fontFamily="var(--font-sans)">
              {isRunning ? 'SERIAL STREAM OK' : 'PAUSED'}
            </text>
          </g>
        </svg>
      </div>

      {/* Interactive Node Inspector Bar */}
      <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-water/30 bg-surface p-3.5 md:grid-cols-4">
        <div>
          <div className="text-xs font-semibold tracking-wide text-water-ink">
            Selected Node
          </div>
          <div className="mt-0.5 text-sm font-bold text-brand">{activeInfo.title}</div>
          <div className="mt-0.5 text-xs text-muted">{activeInfo.role}</div>
        </div>
        <div>
          <div className="text-xs font-semibold tracking-wide text-power-ink">
            Live Electrical / Sensor Readout
          </div>
          <div className="tabular-readout mt-1 text-xs font-semibold text-brand">
            {activeInfo.electrical}
          </div>
        </div>
        <div>
          <div className="text-xs font-semibold tracking-wide text-energy-ink">
            Signal &amp; Bus Interface
          </div>
          <div className="mt-1 text-xs text-brand">{activeInfo.interface}</div>
        </div>
        <div>
          <div className="text-xs font-semibold tracking-wide text-muted">
            Operating Status
          </div>
          <div className="tabular-readout mt-1 inline-block rounded border border-energy/40 bg-energy-soft px-2 py-0.5 text-xs font-bold text-energy-ink">
            {activeInfo.status}
          </div>
        </div>
      </div>
    </div>
  );
};
