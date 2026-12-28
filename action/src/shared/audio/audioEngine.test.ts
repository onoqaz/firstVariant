import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playTone, resetSharedAudioContextForTests } from './audioEngine';

describe('audioEngine', () => {
  beforeEach(() => {
    resetSharedAudioContextForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetSharedAudioContextForTests();
  });

  it('returns false safely when AudioContext is unavailable', () => {
    expect(playTone({ frequency: 2150, durationSec: 0.11, type: 'square', gain: 0.03 })).toBe(
      false
    );
  });

  it('creates oscillator with requested params and reuses shared AudioContext', () => {
    const start = vi.fn();
    const stop = vi.fn();
    const connect = vi.fn();
    const osc = {
      type: 'sine' as OscillatorType,
      frequency: { value: 0 },
      connect,
      start,
      stop,
    };
    const gainNode = {
      gain: { value: 0 },
      connect,
    };
    const resume = vi.fn().mockResolvedValue(undefined);
    const ctor = vi.fn(() => ({
      state: 'suspended',
      currentTime: 1.5,
      destination: {},
      resume,
      createOscillator: () => osc,
      createGain: () => gainNode,
    }));

    vi.stubGlobal('AudioContext', ctor);

    expect(playTone({ frequency: 2150, durationSec: 0.11, type: 'square', gain: 0.03 })).toBe(true);
    expect(playTone({ frequency: 880, durationSec: 0.05 })).toBe(true);

    expect(ctor).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalledTimes(2);
    expect(osc.frequency.value).toBe(880);
    expect(osc.type).toBe('sine');
    expect(start).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenNthCalledWith(1, 1.61);
    expect(stop).toHaveBeenNthCalledWith(2, 1.55);
  });
});
