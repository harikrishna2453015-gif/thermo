# THERMOLOOP Project Audit

Audit date: 2026-12-21. Scope: all files under `src/`, configuration, and the production-build command. No application source file was changed.

## Current architecture

| Layer | Implementation |
| --- | --- |
| Runtime | Vite 6, React 18, TypeScript 5.7, Tailwind CSS 4, React Router 7, Recharts, Lucide. |
| App shell | `main.tsx` mounts `App`; `App.tsx` applies `ThermoLoopProvider`, `BrowserRouter`, responsive layout, sidebar, and top bar. Unknown paths redirect home. |
| State | `ThermoLoopContext` owns telemetry, histories, controls, thresholds, units, faults, interlocks, audit log, scenario, run state, and polling. Units, limits, and polling persist in browser local storage. |
| Simulation | `simulation/plantEngine.ts` contains scenarios, defaults, simulation step calculations, alarm evaluation, interlocks, and generated historical data. It runs entirely client-side. |
| UI | Reusable SCADA panels, KPI cards, faceplates, tank gauges, tooltips, range selector, and animated cooling, flow, TEG, and electrical SVG diagrams. |

## Pages and routes

| Route | Current page |
| --- | --- |
| `/` | System Overview: prototype KPIs, diagrams, and live charts. |
| `/live-monitoring` | SCADA tag table/filtering, waveform inspector, pod telemetry. |
| `/cooling-system` | Liquid cooling loop, thermal/flow charts, actuator status. |
| `/water-recovery` | Recovery, tank, humidity, WUE, and chemistry views. |
| `/energy-recovery` | TEG views plus facility waste-heat/ORC/heat-pump projection. |
| `/power-consumption` | Electrical architecture, DC load mix, and trends. |
| `/equipment-control` | Simulated controls and command audit log. |
| `/historical-analytics` | Generated multi-period trends and browser CSV export. |
| `/alerts-safety` | Alarm console, interlocks, and fault injection. |
| `/settings` | Simulation, units, scenarios, thresholds, and POC scope. |

## Dashboard design and colour theme

The current system is a dark industrial SCADA design: navy backgrounds (`#060D1A`, `#0B1528`, `#081020`), grid texture, dense panels, monospace/tabular readings, and status pills. Domain colours are cyan/water, orange/thermal, emerald/energy, yellow/power, and red/critical. The layout is responsive, with a collapsible desktop sidebar and mobile drawer.

It is not the requested L&T Vyoma-inspired corporate light theme. The current hierarchy is reusable, so migrate design tokens/components incrementally rather than rebuild.

## Completed features

- Five scenarios: nominal training, peak inference, hot summer, maximum recovery, and pump degradation.
- Benchtop model: 12 V SMPS load/droop, heater, fan/pump power curves, pump-derived flow, cooling effectiveness, coolant temperatures, heat-load temperature, humidity, condensate, and cumulative counters.
- Calorimetry: heat removed uses `Q = mass-flow × cp × delta-T`, with `cp = 4184 J/kg-K`.
- TEG: hot/cold junction temperatures, delta-T, approximate Seebeck voltage/current, watts, efficiency, and accumulated Wh.
- Facility twin: four GPU pods, IT load, CDU flow/pressure, tower/chiller response, heat exchange, PUE/ERE, grid metrics, and CO2 projection.
- Water model: evaporation, condensate capture, RO blowdown recovery, makeup demand, recovery efficiency, WUE, tanks, conductivity, pH, and turbidity.
- Waste-heat model: captured heat, ORC offset, heat-pump COP/export, daily energy, and CO2 avoided.
- Functional controls: run/pause, 1/2/5-second cadence, scenario/unit/threshold settings, counter reset, and local preference persistence.
- Functional manual faceplates: heater, two pumps, fan, TEG/ORC dispatch, recovery valve, RO mode, heat pump, supply setpoint, with AUTO/MANUAL gating where relevant.
- Functional alarm acknowledgement/filtering/clearing, safety-interlock display, and simulated pump, RO-fouling, and thermal-spike faults.
- Interactive diagrams, Recharts visualizations, tank gauges, tag filtering/selection, and client-side CSV export.

## Partially completed features

- ESP32 readiness is representational: types, labels, diagrams, a simulated 115200-baud link, and virtual-stream status exist. There is no Web Serial, port discovery, parser, schema validation, reconnect flow, or command protocol.
- The industrial twin is a rich algebraic browser model with fixed coefficients and generated jitter; it has no calibration, persisted state, external data source, or physical validation.
- Historical analytics generates 24H/7D/30D records from the selected scenario during rendering. It is not a persistent historian and has no backend, scheduled reports, PDFs, or report templates.
- Water and energy recovery work as visual/control simulation; no treatment-train state machine, chemistry control, hardware interface, or physical feedback exists.
- The safety UI works, but there is no hard safety enforcement, authorization, sequencing, or physical safety integration.

## Missing features and placeholders

- No connected hardware, ESP32 firmware, USB serial implementation, backend, PLC/OPC-UA/MQTT adapter, sensor ingestion, or real command acknowledgement.
- No authentication/roles, API/database, durable audit/historian, deployment configuration, error boundary, test suite, or lint script.
- “PID” is presented in the UI but no real feedback PID controller/tuning exists; automatic behaviour is scenario/formula based.
- `targetRecoveryTempC` is defined but unused and is not operator exposed.
- `lowEnergyRecoveryEffPct` is configurable but unused by alarms/interlocks.
- Pump-fault copy references `FT-104`; the implemented low-flow alarm uses `FT-101`.
- `esp32Connected` and `smpsOnline` are always true and cannot represent offline states.
- Buttons reviewed are wired to navigation, local state, simulated controls, filtering, configuration, or CSV export. None appears inert, but all equipment actions are simulation-only.

## Existing errors and technical limitations

1. Build verification did not complete in this environment.
   - `npm run build` was blocked because PowerShell execution policy disallows `npm.ps1`.
   - `npm.cmd run build` invoked `tsc -b && vite build`, then Vite/esbuild failed with `Cannot read directory "../../..": Access is denied` and `Could not resolve ...\\vite.config.ts`.
   - This is an environment/workspace access issue during esbuild configuration bundling, not an application TypeScript diagnostic. A successful production bundle was therefore not confirmed.
2. User-visible source strings contain encoding corruption, including `Â°C`, `Â·`, `â†’`, and malformed delta/CO2/subscript characters. Normalize source files as UTF-8 before visual polish.
3. The simulation interval is recreated when controls, scenario, thresholds, faults, or cadence changes. It is acceptable for the POC but a reducer/tick loop or worker will scale better.
4. Formula/clamp-generated values are not physically validated and may mask invalid states. Calibrate before operational use.
5. Only preferences persist. Counters, alarms, controls, history, faults, and audit entries reset on refresh.
6. The inspected workspace is not a Git repository, so no source baseline/status could be established.

## Recommended implementation sequence

1. Resolve the build environment access block; add lint, unit/component tests, and a successful clean production-build gate. Normalize source text to UTF-8.
2. Retain the current route/component/simulation structure; create design tokens and migrate incrementally to the balanced L&T Vyoma-inspired corporate light theme.
3. Formalize equipment state/constraints; add genuine auto/PID behaviour, formula tests, alarm-transition tests, and clear prototype-versus-facility distinctions.
4. Use or remove the recovery-temperature setpoint; consume the recovery threshold; reconcile the pump alarm-tag mismatch.
5. Add a telemetry/command provider abstraction: simulation provider first, then a serial provider with typed JSON-line messages, quality/timestamp fields, connection/error states, reconnect, and command acknowledgement. Keep it disconnected/read-only by default.
6. When hardware is available, add explicit Web Serial connection and safe read-only telemetry. Enable physical writes only after interlocks, permissions, timeout, and acknowledgement design are complete.
7. Add a persistent historian/API and durable audit trail; make analytics query retained telemetry and produce reliable reports.
8. Validate accessibility and responsive layouts after the light-theme migration.

## Build record

Requested command: `npm run build`  
Outcome: not successfully verified because of the execution-policy and workspace/esbuild access restrictions above. No application source was modified.
