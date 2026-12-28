import { describe, expect, it } from 'vitest';
import { calculateCanLin } from './CanLinSimulator';
import { calculateChargingBattery } from './ChargingBatterySimulator';
import { calculateIgnitionLab } from './IgnitionLabSimulator';
import { calculatePwmHBridge } from './PwmHBridgeSimulator';
import { calculateSensorDivider } from './SensorDividerSimulator';
import { calculateVacuumBoost } from './VacuumBoostSimulator';
import { calculateFluidPressure } from './embedded/FluidPressureViewer';
import { evaluateHotspotPick } from './embedded/HotspotSvgViewer';
import { calculateScopeMetrics } from './embedded/MiniScopeViewer';
import { calculateProbeTrace } from './embedded/ProbeTraceViewer';
import { SVG_REPLACEMENT_REGISTRY } from './embedded/svgReplacementRegistry';

describe('new interactive simulator calculation engines', () => {
  it('calculateCanLin handles CAN terminators, shorts, and LIN mode', () => {
    const ok = calculateCanLin({ busMode: 'can-hs', terminators: 2, fault: 'none', busLoadPct: 30 });
    expect(ok.resistanceOhm).toBe(60);
    expect(ok.diffV).toBe(2);
    expect(ok.status).toBe('ok');

    const oneTerm = calculateCanLin({ busMode: 'can-hs', terminators: 1, fault: 'none', busLoadPct: 30 });
    expect(oneTerm.resistanceOhm).toBe(120);
    expect(oneTerm.status).toBe('warn');

    const shortHL = calculateCanLin({ busMode: 'can-hs', terminators: 2, fault: 'short-h-l', busLoadPct: 30 });
    expect(shortHL.diffV).toBe(0);
    expect(shortHL.status).toBe('fault');

    const lin = calculateCanLin({ busMode: 'lin', terminators: 0, fault: 'none', busLoadPct: 20 });
    expect(lin.resistanceOhm).toBeNull();
    expect(lin.status).toBe('ok');
  });

  it('calculateVacuumBoost models NA idle, intake leak, booster tear, and turbo P0299', () => {
    const idleOk = calculateVacuumBoost({
      engineType: 'na',
      throttlePct: 0,
      fault: 'none',
      smokeTestOn: false,
      mityvacTest: false,
    });
    expect(idleOk.mapKpa).toBeGreaterThanOrEqual(28);
    expect(idleOk.mapKpa).toBeLessThanOrEqual(38);
    expect(idleOk.status).toBe('ok');

    const leak = calculateVacuumBoost({
      engineType: 'na',
      throttlePct: 0,
      fault: 'intake-leak',
      smokeTestOn: true,
      mityvacTest: false,
    });
    expect(leak.mapKpa).toBeGreaterThan(50);
    expect(leak.stftPct).toBeGreaterThan(15);
    expect(leak.smokeLocation).toBeTruthy();

    const booster = calculateVacuumBoost({
      engineType: 'na',
      throttlePct: 0,
      fault: 'booster-torn',
      smokeTestOn: false,
      mityvacTest: true,
    });
    expect(booster.mityvacHolds).toBe(false);
    expect(booster.smokeLocation).toBeNull();
    expect(booster.diagnosis).toContain('Остановить эксплуатацию');
    expect(idleOk.vacuumInHg).toBeCloseTo((101.3-idleOk.mapKpa)*0.2953,1);

    const p0299 = calculateVacuumBoost({
      engineType: 'turbo',
      throttlePct: 80,
      fault: 'vnt-stuck-open',
      smokeTestOn: false,
      mityvacTest: true,
    });
    expect(p0299.status).toBe('fault');
    expect(p0299.statusLabel).toContain('P0299');
  });

  it('calculateSensorDivider simulates NTC, TPS, and MAP faults', () => {
    const ntcOk = calculateSensorDivider({
      sensorType: 'ntc',
      physicalValue: 85,
      vrefV: 5,
      pullUpOhm: 2200,
      fault: 'none',
    });
    expect(ntcOk.status).toBe('ok');
    expect(ntcOk.signalV).toBeGreaterThan(0.2);
    expect(ntcOk.signalV).toBeLessThan(4.8);

    const ntcOpen = calculateSensorDivider({
      sensorType: 'ntc',
      physicalValue: 85,
      vrefV: 5,
      pullUpOhm: 2200,
      fault: 'open-ground',
    });
    expect(ntcOpen.ecuReading).toContain('-40'.replace('-', '−'));
    expect(ntcOpen.dtc).toContain('P0118');

    const tpsShort = calculateSensorDivider({
      sensorType: 'tps',
      physicalValue: 30,
      vrefV: 5,
      pullUpOhm: 2200,
      fault: 'short-sig-gnd',
    });
    expect(tpsShort.dtc).toContain('P0122');

    const mapSag = calculateSensorDivider({
      sensorType: 'map',
      physicalValue: 33,
      vrefV: 5,
      pullUpOhm: 2200,
      fault: 'vref-sag',
    });
    expect(mapSag.dtc).toContain('P0641');
  });

  it('calculateChargingBattery detects diode ripple, parasitic draw, and 24V imbalance', () => {
    const diode = calculateChargingBattery({
      systemV: '12v',
      engineRunning: true,
      socPct: 80,
      tempC: 20,
      loadA: 15,
      fuseRatingA: 10,
      fault: 'diode-short',
    });
    expect(diode.acRippleMv).toBeGreaterThan(250);
    expect(diode.status).toBe('fault');

    const leak = calculateChargingBattery({
      systemV: '12v',
      engineRunning: false,
      socPct: 80,
      tempC: 20,
      loadA: 0,
      fuseRatingA: 10,
      fault: 'parasitic-bcm',
    });
    expect(leak.parasiticMa).toBe(180);
    expect(leak.fuseDropMv).toBeGreaterThan(1.0);

    const truck = calculateChargingBattery({
      systemV: '24v',
      engineRunning: false,
      socPct: 80,
      tempC: 20,
      loadA: 0,
      fuseRatingA: 10,
      fault: '24v-imbalance',
    });
    expect(truck.batteryAV).toBe(11.4);
    expect(truck.batteryBV).toBe(13.8);
    expect(truck.status).toBe('fault');
  });

  it('charging model keeps battery diagram and measured total consistent in changed regimes', () => {
    const base = {systemV: '12v' as const, engineRunning: true, socPct: 80, tempC: 20, loadA: 15, fuseRatingA: 10 as const};
    for (const fault of ['diode-short','worn-brushes','oxidized-bplus','none'] as const) {
      const data=calculateChargingBattery({...base,fault});
      expect(data.batteryAV).toBe(data.batteryVoltageV);
    }
    const heavy=calculateChargingBattery({...base,loadA:65,fault:'none'});
    expect(heavy.chargeCurrentA).toBeLessThan(0);
    const imbalance=calculateChargingBattery({...base,systemV:'24v',fault:'24v-imbalance'});
    expect(imbalance.batteryAV+(imbalance.batteryBV||0)).toBe(imbalance.batteryVoltageV);
    const sleepy=calculateChargingBattery({...base,engineRunning:false,fault:'parasitic-bcm'});
    expect(sleepy.fuseDropMv).toBe(1.53);
  });

  it('probe trace blocks resistance exercise while powered', () => {
    expect(calculateProbeTrace('half-split','open-mid',true,'OHM').readings.every(v=>v==='СТОП')).toBe(true);
    expect(calculateProbeTrace('half-split','open-mid',false,'OHM').readings[3]).toBe('СТОП');
    expect(calculateProbeTrace('half-split','open-mid',false,'OHM',true).readings[3]).toContain('OL');
  });

  it('calculateIgnitionLab flags boot short, open HV, and shorted turns', () => {
    const ok = calculateIgnitionLab({
      topology: 'cop-3pin',
      dwellMs: 3,
      sparkGapMm: 1,
      rpm: 900,
      fault: 'none',
    });
    expect(ok.status).toBe('ok');
    expect(ok.dampingCycles).toBeGreaterThanOrEqual(3);

    const openHv = calculateIgnitionLab({
      topology: 'cop-3pin',
      dwellMs: 3,
      sparkGapMm: 1,
      rpm: 900,
      fault: 'open-hv',
    });
    expect(openHv.breakdownKv).toBeGreaterThan(25);
    expect(openHv.burnKv).toBe(0);

    const turns = calculateIgnitionLab({
      topology: 'cop-3pin',
      dwellMs: 3,
      sparkGapMm: 1,
      rpm: 900,
      fault: 'shorted-turns',
    });
    expect(turns.dampingCycles).toBe(0);
  });

  it('calculatePwmHBridge calculates duty voltage, OCP jam, and open MOSFET', () => {
    const fwd = calculatePwmHBridge({
      dutyPct: 50,
      freqHz: 500,
      command: 'forward',
      supplyV: 12,
      loadOhm: 3,
      fault: 'none',
    });
    expect(fwd.avgVoltageV).toBe(6);
    expect(fwd.avgCurrentA).toBe(2);
    expect(fwd.activeFets).toEqual(['Q1', 'Q4']);

    const jam = calculatePwmHBridge({
      dutyPct: 100,
      freqHz: 500,
      command: 'forward',
      supplyV: 12.6,
      loadOhm: 3,
      fault: 'mechanical-jam',
    });
    expect(jam.ocpTripped).toBe(true);
    expect(jam.status).toBe('fault');

    const openQ2 = calculatePwmHBridge({
      dutyPct: 70,
      freqHz: 500,
      command: 'reverse',
      supplyV: 12.6,
      loadOhm: 3,
      fault: 'mosfet-open',
    });
    expect(openQ2.avgCurrentA).toBe(0);
    expect(openQ2.status).toBe('fault');
  });

  it('calculateScopeMetrics models CKP/CMP shift, P0420 catalyst, and relative compression', () => {
    const syncOk = calculateScopeMetrics('ckp-cmp', 0);
    expect(syncOk.status).toBe('ok');
    const syncBad = calculateScopeMetrics('ckp-cmp', 90);
    expect(syncBad.status).toBe('fault');
    expect(syncBad.metricB).toContain('P0016');

    const catBad = calculateScopeMetrics('cat-p0420', 85);
    expect(catBad.status).toBe('fault');
    expect(catBad.statusLabel).toContain('P0420');

    const relComp = calculateScopeMetrics('rel-compression', 65);
    expect(relComp.status).toBe('fault');
  });

  it('evaluateHotspotPick scores target clicks accurately', () => {
    expect(evaluateHotspotPick('obd2-pinout', 'pin6', 'pin6').correct).toBe(true);
    expect(evaluateHotspotPick('obd2-pinout', 'pin6', 'pin16').correct).toBe(false);
    expect(evaluateHotspotPick('iso7638-ebs', 'pin6', 'pin6').correct).toBe(true);
  });

  it('calculateProbeTrace handles VDC, mV drop, OHM, and MOST optical ring', () => {
    const vdcOpen = calculateProbeTrace('half-split', 'open-mid', true, 'VDC');
    expect(vdcOpen.isFaulty[3]).toBe(true);

    const mvBad = calculateProbeTrace('shared-ground', 'bad-ground', true, 'mV');
    expect(mvBad.readings[4]).toContain('3100');

    const most = calculateProbeTrace('most-ring', 'open-mid', true, 'VDC');
    expect(most.readings[2]).toBe('НЕТ СВЕТА');
  });

  it('calculateFluidPressure models A/C, Common Rail, EVAP/EGR, and air suspension', () => {
    const acLow = calculateFluidPressure({ mode: 'ac', loadPct: 50, fault: 'fault-a' });
    expect(acLow.status).toBe('fault');

    const crLeak = calculateFluidPressure({ mode: 'common-rail', loadPct: 10, fault: 'fault-a' });
    expect(crLeak.extra).toContain('разрешение пуска не моделируется');
    expect(crLeak.extra).toContain('430 бар');
    expect(crLeak.gaugeA.value).toBe('181 бар');
    expect(crLeak.gaugeB.value).toBe('85 мл/мин');
    const crOk = calculateFluidPressure({ mode:'common-rail', loadPct:10, fault:'none' });
    expect(crOk.gaugeA.value).toBe('430 бар');
    expect(crOk.extra).toContain('разрешение пуска не моделируется');

    const evap = calculateFluidPressure({ mode: 'evap-pcv-egr', loadPct: 30, fault: 'fault-a' });
    expect(evap.statusLabel).toContain('непредусмотренный поток EVAP');

    const air = calculateFluidPressure({ mode: 'air-susp', loadPct: 50, fault: 'fault-a' });
    expect(air.status).toBe('fault');
  });

  it('SVG_REPLACEMENT_REGISTRY contains valid entries with /course-images/ keys', () => {
    const keys = Object.keys(SVG_REPLACEMENT_REGISTRY);
    // R08/R09: misleading M31/M33/M34 substitutions removed; original diagrams are retained.
    expect(keys.length).toBeGreaterThanOrEqual(116);
    expect(keys.filter(k=>/\/module_(31|33|34)\//.test(k))).toEqual([]);
    for (const k of keys) {
      expect(k.startsWith('/course-images/module_')).toBe(true);
      expect(k.endsWith('.svg')).toBe(true);
      expect(SVG_REPLACEMENT_REGISTRY[k].engine).toBeTruthy();
    }
  });
});
