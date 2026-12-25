import { describe, expect, it } from 'vitest';
import { decodeWireCode } from './GarageToolsPage';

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
