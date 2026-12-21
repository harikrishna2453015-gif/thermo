import './source-loader.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const {
  advanceBench, massFlowKgS, waterHeatW, wattHours, fraction, ratio, tegOutput,
  checkRatings, DEFAULT_RATINGS: ratings, TRIP_C, BLOCK_CAPACITY_J_K, WATER_CP,
} = await import('../src/simulation/engineering.ts');
const { createSession, reduceSession } = await import('../src/simulation/session.ts');
const { SCENARIO_PROFILES, DEFAULT_CONTROLS, generateHistoricalDataset } = await import('../src/simulation/plantEngine.ts');
const { reading, formatFlow, formatTemp, formatPowerFromMw, selectChartData } = await import('../src/utils/units.ts');

const profile = SCENARIO_PROFILES['nominal-training'];
const bench = (controls = {}, changes = {}) => ({
  ratings, profile, stopped: false, pumpFault: false, thermalFault: false,
  controls: { ...DEFAULT_CONTROLS, masterMode: 'MANUAL', ...controls }, ...changes,
});
function close(actual, expected, tolerance = 1e-8) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) < tolerance, actual + ' vs ' + expected);
}
const act = (session, type, params = {}) => reduceSession(session, { type, now: 1000, ...params });
const control = (session, key, value) => act(session, 'control', { change: { key, value }, tag: key, description: key });
const manual = () => control(createSession(0), 'masterMode', 'MANUAL');
const tick = (session, seconds) => act(session, 'tick', { seconds });

test('SI mass flow, signed calorimetry, watt-hours and presentation conversions', () => {
  close(massFlowKgS(1.5), 0.025);
  close(waterHeatW(1.5, 20, 22), 209.2);
  close(waterHeatW(1.5, 22, 20), -209.2);
  close(waterHeatW(0, 20, 30), 0);
  close(wattHours(120, 90), 3);
  assert.equal(formatFlow(3.785411784, { flow: 'GPM' }).value, '1.00');
  assert.equal(formatTemp(0, { temperature: 'F' }).value, '32.0');
  assert.equal(formatPowerFromMw(1.234, { power: 'kW' }).value, '1234');
});

test('Undefined ratios, zero load and invalid numeric inputs', () => {
  for (const value of [null, undefined, NaN, Infinity, ratio(1, 0), ratio(0, 0), ratio(3, Infinity)]) {
    assert.equal(reading(value), 'N/A');
  }
  assert.equal(reading(0), '0.0');
  assert.equal(fraction(130), 1);
  assert.equal(fraction(-5), 0);
  for (const value of [NaN, -1, Infinity]) {
    assert.throws(() => massFlowKgS(value), RangeError);
    assert.throws(() => wattHours(value, 1), RangeError);
    assert.throws(() => advanceBench(bench(), value), RangeError);
    assert.throws(() => checkRatings({ ...ratings, busV: value }), RangeError);
  }
  assert.throws(() => waterHeatW(1, 20, NaN), RangeError);
  assert.throws(() => checkRatings({ ...ratings, maxBusA: 5 }), RangeError);
  const { state } = advanceBench(bench(), 0);
  for (const change of [{ reservoirL: -1 }, { reservoirL: 5 }, { blockC: NaN }, { recoveredEnergyWh: 1 }, { waterRecoveredMl: 1 }]) {
    assert.throws(() => advanceBench(bench(), 1, { ...state, ...change }), RangeError);
  }
  const { proto } = advanceBench(bench({ coolingFan1Active: false, cduPump1Active: false }), 10);
  for (const key of ['coolingPerformanceRatio', 'waterRecoveryPct', 'tegEfficiencyPct']) assert.equal(proto[key], null);
  close(proto.smpsPowerW, 0);
});

test('Duty and cubic drives determine SMPS demand, current and cumulative DC energy', () => {
  const input = bench({ heaterDutyPct: 50, cduPump1VfdPct: 50, coolingFan1SpeedPct: 50 });
  const { proto: p } = advanceBench(input, 90);
  close(p.heaterPowerW, 100);
  close(p.cpuFanPowerW, 1.25);
  close(p.waterPumpPowerW, 2.625);
  close(p.totalCoolingPowerW, 3.875);
  close(p.smpsPowerW, 103.875);
  close(p.smpsVoltageV * p.smpsCurrentA, p.smpsPowerW);
  close(p.smpsEnergyWh, 103.875 / 40);
  close(p.heaterEnergyWh, 2.5);
  close(p.waterMassFlowKgS, 0.825 / 60);
  close(p.waterDeltaTC, p.waterOutletTempC - p.waterInletTempC);
  close(p.heatRemovedByWaterW, p.waterMassFlowKgS * 4184 * p.waterDeltaTC);
  close(p.coolingPerformanceRatio, p.heatRemovedByWaterW / p.totalCoolingPowerW);
});

test('Thermal storage, electrical output and reservoir balances close over each second', () => {
  const input = bench();
  let sample = advanceBench(input, 0);
  for (let second = 0; second < 900; second++) {
    const { proto: p, state } = sample;
    sample = advanceBench(input, 1, state);
    const next = sample.proto;
    const blockW = BLOCK_CAPACITY_J_K * (next.heatLoadTempC - p.heatLoadTempC);
    const tankW = p.reservoirVolumeL * WATER_CP * (next.waterInletTempC - p.waterInletTempC);
    close(blockW + tankW + p.towerRejectionW + p.heatToAirW + p.tegPowerW, p.heaterPowerW);
    assert.ok(Math.abs(next.heatLoadTempC - p.heatLoadTempC) < 0.5);
    close(next.recoveredEnergyWh - p.recoveredEnergyWh, p.tegPowerW / 3600);
    close(next.waterRecoveredMl - p.waterRecoveredMl, p.waterRecoveryRateMlMin / 60);
    close(next.evaporatedMl - p.evaporatedMl, p.evaporationRateMlMin / 60);
    close(next.reservoirVolumeL + next.netLossMl / 1000, 3.2);
    close(next.netLossMl + next.waterRecoveredMl, next.evaporatedMl);
    assert.ok(next.waterRecoveredMl <= next.evaporatedMl && next.reservoirVolumeL >= 0);
    assert.ok(next.recoveredEnergyWh <= next.tegThermalEnergyWh && next.tegThermalEnergyWh <= next.heaterEnergyWh);
  }
  const p = sample.proto;
  assert.ok(p.waterRecoveredMl > 0 && p.recoveredEnergyWh > 0);
  close(p.totalWaterCirculatedL, p.waterFlowLpm * 15);
  assert.ok(p.totalWaterCirculatedL > p.reservoirCapacityL);
  close(p.waterRecoveryPct, p.waterRecoveredMl * 100 / p.evaporatedMl);
});

test('TEG responds to gradient, thermal input and resistive load and obeys heat limits', () => {
  const output = (hot, cold, heat, load) => tegOutput(hot, cold, heat, load, ratings);
  const matched = output(60, 30, 50, 100);
  close(matched.tegPowerW, matched.tegCurrentA * matched.tegVoltageV);
  close(matched.tegCurrentA, 0.48);
  close(matched.tegVoltageV, 2.4);
  for (const args of [[60, 60, 50, 100], [60, 30, 0, 100], [60, 30, 50, 0], [30, 60, 50, 100]]) {
    close(output(...args).tegPowerW, 0);
  }
  for (const args of [[60, 40, 50, 100], [60, 30, 0.1, 100], [60, 30, 50, 25]]) {
    assert.ok(output(...args).tegPowerW < matched.tegPowerW);
  }
  for (const delta of [0, 1, 10, 50, 100]) {
    const p = output(25 + delta, 25, 0.2, 100);
    assert.ok(p.tegPowerW <= 0.2 * Math.min(0.065, 0.4 * delta / (298.15 + delta)) + 1e-12);
  }
});

test('Thermal response to duty, pump, fan, room and scenario changes', () => {
  const run = (controls, changes) => advanceBench(bench(controls, changes), 700).proto;
  const base = run({});
  assert.ok(run({ heaterDutyPct: 30 }).heatLoadTempC < base.heatLoadTempC);
  assert.ok(run({ cduPump1VfdPct: 100 }).heatLoadTempC < base.heatLoadTempC);
  assert.ok(run({ coolingFan1SpeedPct: 100 }).waterInletTempC < base.waterInletTempC);
  assert.ok(run({}, { profile: SCENARIO_PROFILES['hot-summer'] }).heatLoadTempC > base.heatLoadTempC);
  const hot = act(tick(createSession(0), 100), 'scenario', { scenario: 'hot-summer' });
  assert.ok(tick(hot, 1).state.ambientC - hot.state.ambientC < 0.2);
});

test('Manual commands apply immediately, including pump-off during a thermal fault', () => {
  let s = manual();
  const set = (key, value) => {
    s = control(s, key, value);
    return s.telemetry.proto;
  };
  close(set('coolingFan1Active', false).cpuFanPowerW, 0);
  assert.ok(set('coolingFan1Active', true).cpuFanPowerW > 0);
  close(set('coolingFan1SpeedPct', 100).cpuFanPowerW, ratings.fanW);
  close(set('heaterEnabled', false).heaterPowerW, 0);
  s = act(s, 'fault', { key: 'thermalSpikeFault' });
  close(tick(s, 1).telemetry.proto.heaterPowerW, 0);
  assert.ok(set('heaterEnabled', true).heaterPowerW > 0);
  close(set('heaterDutyPct', 35).heaterPowerW, 70);
  close(set('cduPump1Active', false).waterFlowLpm, 0);
  close(s.telemetry.proto.heaterPowerW, 0);
  close(s.telemetry.proto.waterPumpPowerW, 0);
  assert.ok(s.alarms.some(a => a.active && a.tagId === 'FT-101'));
  assert.ok(set('cduPump1Active', true).heaterPowerW > 0);
  assert.ok(!s.alarms.some(a => a.active && a.tagId === 'FT-101'));
  close(set('cduPump1VfdPct', 30).heaterPowerW, 0);
  close(set('cduPump1VfdPct', 100).waterFlowLpm, ratings.maxFlowLpm);
  s = act(s, 'fault', { key: 'cduPump2Fault' });
  close(s.telemetry.proto.heaterPowerW, 0);
  assert.equal(s.interlocks.find(i => i.id === 'INT-02').status, 'TRIPPED');
  assert.equal(s.history.length, 1);
  close(s.state.runtimeSeconds, 0);
});

test('Overtemperature trip and hysteresis, dry protection and flow boundary', () => {
  const input = bench();
  const { state } = advanceBench(input, 0);
  const sample = change => advanceBench(input, 0, { ...state, ...change }).proto;
  close(sample({ blockC: TRIP_C }).heaterPowerW, 0);
  close(sample({ blockC: 82, overTemp: true }).heaterPowerW, 0);
  assert.ok(advanceBench(input, 1, { ...state, blockC: 80, overTemp: true }).proto.heaterPowerW > 0);
  for (const reservoirL of [0, ratings.reservoirL * 0.1]) {
    const p = advanceBench(input, 100, { ...state, reservoirL }).proto;
    close(p.waterFlowLpm, 0);
    close(p.heaterPowerW, 0);
    close(p.reservoirVolumeL, reservoirL);
  }
  const pump = pct => advanceBench(bench({ cduPump1VfdPct: pct }, { ratings: { ...ratings, maxFlowLpm: 1 } }), 0).proto;
  close(pump(54).heaterPowerW, 0);
  assert.ok(pump(55).heaterPowerW > 0);
});

test('Automatic presets, workload selection and manual override', () => {
  const s = createSession(0);
  assert.equal(control(s, 'heaterDutyPct', 0), s);
  const peak = act(s, 'scenario', { scenario: 'peak-inference' });
  close(peak.telemetry.proto.heaterPowerW, 184);
  const m = control(manual(), 'heaterDutyPct', 25);
  const hot = act(m, 'scenario', { scenario: 'hot-summer' });
  close(hot.telemetry.proto.heaterPowerW, 50);
  close(control(hot, 'masterMode', 'AUTO').telemetry.proto.heaterPowerW, 156);
  close(act(peak, 'scenario', { scenario: 'pump-fault' }).telemetry.proto.heaterPowerW, 0);
});

test('Pause, resume, latched stop while paused and standby reset', () => {
  const paused = act(tick(createSession(0), 120), 'pause');
  assert.equal(tick(paused, 5), paused);
  close(tick(act(paused, 'pause'), 5).state.runtimeSeconds, 125);
  const stop = act(paused, 'stop');
  assert.equal(stop.stopped, true);
  for (const key of ['heaterPowerW', 'waterFlowLpm', 'cpuFanPowerW', 'tegPowerW', 'smpsPowerW', 'smpsVoltageV']) {
    close(stop.telemetry.proto[key], 0);
  }
  assert.deepEqual(stop.state, paused.state);
  for (const action of ['pause', 'defaults', 'tick']) assert.equal(act(stop, action), stop);
  assert.equal(control(stop, 'heaterEnabled', true), stop);
  const reset = act(stop, 'reset');
  assert.equal(reset.controls.masterMode, 'MANUAL');
  assert.equal(reset.isRunning, false);
  assert.equal(reset.stopped, false);
  close(reset.state.runtimeSeconds, 0);
  close(tick(act(reset, 'pause'), 1).telemetry.proto.smpsPowerW, 0);
});

test('Zero counters preserves inventory while reset and rating changes initialize a fresh tank', () => {
  const s = tick(createSession(0), 900);
  const zero = act(s, 'zero');
  close(zero.state.reservoirL, s.state.reservoirL);
  assert.ok(zero.state.reservoirL < 3.2);
  close(zero.state.waterRecoveredMl, 0);
  close(zero.state.recoveredEnergyWh, 0);
  close(act(zero, 'reset').state.reservoirL, 3.2);
  const next = act(s, 'ratings', { ratings: { ...ratings, reservoirL: 8, heaterW: 100, busV: 18 } });
  close(next.telemetry.proto.smpsVoltageV, 18);
  close(next.telemetry.proto.heaterPowerW, 72);
  close(next.state.reservoirL, 6.4);
});

test('Polling intervals integrate the same duration, with matching history and tag samples', () => {
  const reference = tick(createSession(0), 120);
  for (const interval of [1, 2, 5]) {
    let s = createSession(0);
    for (let i = 0; i < 120; i += interval) s = tick(s, interval);
    assert.deepEqual(s.state, reference.state);
    const series = selectChartData(s.history, s.hourlyHistory, '1M');
    assert.equal(series.length, 60 / interval);
    assert.equal(series.at(-1), s.point);
    for (const tag of s.telemetry.tags) close(s.point.tagValues[tag.tagId], tag.value);
    for (const [key, value] of Object.entries(s.telemetry.proto)) assert.equal(s.point[key], value);
    assert.equal(s.telemetry.proto.esp32Connected, false);
  }
});

test('Independent 12 MW projection closes electrical, heat, pod and makeup balances', () => {
  for (const scenario of Object.keys(SCENARIO_PROFILES)) {
    const s = tick(act(createSession(0), 'scenario', { scenario }), 300);
    const { power: p, water: w, cooling: c, energy: e, pods } = s.telemetry;
    assert.ok(p.itComputeLoadMw > 0 && p.itComputeLoadMw <= 12);
    close(pods.reduce((sum, pod) => sum + pod.itLoadMw, 0), p.itComputeLoadMw);
    close(pods.reduce((sum, pod) => sum + pod.flowLpm, 0), c.primaryFlowLpm);
    close(c.deltaTC * c.primaryFlowLpm / 60 * WATER_CP / 1e6, p.itComputeLoadMw * 0.85);
    close(p.totalFacilityLoadMw, p.itComputeLoadMw + (p.coolingAuxKw + p.waterTreatmentKw) / 1000);
    close(p.netGridDrawMw, p.totalFacilityLoadMw - e.orcElectricOutputKw / 1000);
    close(c.heatRejectedMw + e.heatPumpExportMw + e.netElectricSavingKw / 1000, p.itComputeLoadMw);
    assert.ok(e.wasteHeatCapturedMw <= p.itComputeLoadMw * 0.85);
    close(w.totalRecoveredLpm + w.rawMakeupLpm, w.evaporationLossLpm + w.blowdownLpm);
    close(w.wueLkWh, w.rawMakeupLpm * 60 / (p.itComputeLoadMw * 1000));
    close(w.dailyWaterSavedKl, w.totalRecoveredLpm * 1.44);
    assert.ok(w.recoveryEfficiencyPct <= 100 && w.rawMakeupLpm >= 0);
  }
  const s = tick(manual(), 300);
  const off = control(control(s, 'cduPump1Active', false), 'tegEnabled', false);
  for (const key of ['water', 'power', 'energy', 'cooling', 'pods']) assert.deepEqual(off.telemetry[key], s.telemetry[key]);
  const noOrc = control(s, 'orcGeneratorEnabled', false);
  assert.deepEqual(noOrc.telemetry.proto, s.telemetry.proto);
  close(noOrc.telemetry.energy.orcElectricOutputKw, 0);
  close(control(s, 'roSkidMode', 'BYPASS').telemetry.water.blowdownReclaimedLpm, 0);
  const noHP = control(s, 'heatPumpEnabled', false);
  close(noHP.telemetry.energy.compressorKw, 0);
  assert.equal(noHP.telemetry.energy.systemCop, null);
});

test('All historical ranges use representative interval durations, ratings and fault cutoffs', () => {
  for (const [range, count, hours] of [['24H', 24, 1], ['7D', 28, 6], ['30D', 30, 24]]) {
    const rows = generateHistoricalDataset(range, profile.id, ratings, 0);
    assert.equal(rows.length, count);
    close(rows[1].timestamp - rows[0].timestamp, hours * 3600000);
    for (const row of rows) {
      close(row.recoveredEnergyWh, row.tegPowerW * hours);
      close(row.recoveredEnergyMwh, row.orcOutputKw * hours / 1000);
      assert.ok(row.waterSavedKl >= 0 && row.netMakeupKl >= 0);
    }
  }
  const rows = generateHistoricalDataset('24H', 'pump-fault', { ...ratings, fanW: 5 });
  for (const row of rows) close(row.recoveredEnergyWh, 0);
});
