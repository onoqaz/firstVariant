import { describe, expect, it } from 'vitest';
import { measureMultimeter, REPAIR_MISSIONS, solveCarCircuit } from './circuitEngine';

describe('circuitEngine', () => {
  it('solves healthy initial state with finite voltages and currents', () => {
    const state = REPAIR_MISSIONS[0].initialState;
    const sol = solveCarCircuit(state);

    expect(Number.isFinite(sol.batteryVoltage)).toBe(true);
    expect(sol.batteryVoltage).toBeGreaterThan(12);
    expect(Number.isFinite(sol.currents.batteryTotalA)).toBe(true);
    expect(Number.isFinite(sol.nodeVoltages.TP_BAT_POS)).toBe(true);
  });

  it('measures battery voltage (~12.6 V) between TP_BAT_POS and TP_BAT_NEG', () => {
    const state = REPAIR_MISSIONS[0].initialState;
    const sol = solveCarCircuit(state);
    const reading = measureMultimeter(state, sol, 'VDC', 'TP_BAT_POS', 'TP_BAT_NEG');

    expect(reading.unit).toBe('В');
    expect(reading.value).toBeGreaterThan(12.2);
    expect(reading.value).toBeLessThan(13.0);
  });
});
