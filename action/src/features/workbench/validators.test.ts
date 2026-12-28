import { describe, expect, it } from 'vitest';
import {
  checkDeltaUFuse,
  checkDeltaUGnd,
  checkUDivider,
  checkULamp,
} from './model/workbenchModel';

describe('workbench validators', () => {
  it('validates U lamp measurements', () => {
    expect(checkULamp('').status).toBe('idle');
    expect(checkULamp('12.2').status).toBe('ok');
    expect(checkULamp('12,2').status).toBe('ok');
    expect(checkULamp('12200').status).toBe('warn');
    expect(checkULamp('0.4').status).toBe('warn');
    expect(checkULamp('5').status).toBe('err');
  });

  it('validates delta U ground measurements', () => {
    expect(checkDeltaUGnd('3.5').status).toBe('ok');
    expect(checkDeltaUGnd('12.2').status).toBe('warn');
    expect(checkDeltaUGnd('0.05').status).toBe('warn');
  });

  it('validates voltage divider measurements', () => {
    expect(checkUDivider('6.0').status).toBe('ok');
    expect(checkUDivider('2.5').status).toBe('ok');
    expect(checkUDivider('6000').status).toBe('warn');
  });

  it('validates fuse voltage drop measurements', () => {
    expect(checkDeltaUFuse('1.0').status).toBe('ok');
    expect(checkDeltaUFuse('0.001').status).toBe('warn');
    expect(checkDeltaUFuse('120').status).toBe('warn');
  });
});
