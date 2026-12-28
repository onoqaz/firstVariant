import { describe, expect, it } from 'vitest';
import {
  calculateFuseLeak,
  calculateWireAndFuse,
  decodeWireCode,
} from './model/wireDecoder';

describe('decodeWireCode', () => {
  it('decodes DIN/VAG wire codes (SW/GE = black + yellow)', () => {
    const result = decodeWireCode('SW/GE', 'DIN/VAG');
    expect(result).toHaveLength(1);
    expect(result[0].school).toBe('DIN/VAG');
    expect(result[0].base.ru.toLowerCase()).toContain('чёрн');
    expect(result[0].stripe?.ru.toLowerCase()).toContain('жёлт');
  });

  it('decodes Toyota/Hyundai ground trap wire (W-B)', () => {
    const result = decodeWireCode('W-B', 'Toyota/Hyundai');
    expect(result).toHaveLength(1);
    expect(result[0].school).toBe('Toyota/Hyundai');
    expect(result[0].note).toContain('W-B');
  });

  it('returns empty array for empty or whitespace input', () => {
    expect(decodeWireCode('', 'all')).toEqual([]);
    expect(decodeWireCode('   ', 'DIN/VAG')).toEqual([]);
  });
});

describe('tools calculators', () => {
  it('classifies fuse mV leakage into sleep, border, and leak', () => {
    const sleep = calculateFuseLeak('ATO', 10, '0.1');
    expect(sleep.verdict).toBe('sleep');
    expect(sleep.currentMa).toBeLessThan(30);

    const leak = calculateFuseLeak('ATO', 10, '1.0');
    expect(leak.verdict).toBe('leak');
    expect(leak.currentMa).toBeGreaterThan(50);
    expect(leak.daysToDrain60Ah).toBeGreaterThan(0);

    const comma = calculateFuseLeak('ATO', 10, '0,35');
    expect(comma.verdict).toBe('border');
  });

  it('sizes fuse and copper cross-section for 12V and 24V circuits', () => {
    const c12 = calculateWireAndFuse({
      systemVoltage: 12,
      inputMode: 'watts',
      wattsRaw: '120',
      ampsRaw: '10',
      wireLengthRaw: '4.5',
      twoWires: false,
    });
    const c24 = calculateWireAndFuse({
      systemVoltage: 24,
      inputMode: 'watts',
      wattsRaw: '120',
      ampsRaw: '5',
      wireLengthRaw: '4.5',
      twoWires: false,
    });
    expect(c12.currentA).toBe(10);
    expect(c24.currentA).toBe(5);
    expect(c12.recFuse).toBeGreaterThanOrEqual(c24.recFuse);
    expect(c12.recSection).toBeGreaterThanOrEqual(c24.recSection);
    expect(c12.voltageDrop).toBeLessThanOrEqual(0.5);
  });
});
