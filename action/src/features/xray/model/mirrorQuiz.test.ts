import { describe, expect, it } from 'vitest';
import { generateMirrorQuestion, getPinNumberAt } from './mirrorQuiz';

describe('mirrorQuiz', () => {
  it('maps pin numbers left-to-right on terminal side and mirrored on wire side', () => {
    // 6-pin (3x2)
    expect(getPinNumberAt(3, 0, 0, 'terminal')).toBe(1);
    expect(getPinNumberAt(3, 0, 2, 'terminal')).toBe(3);
    expect(getPinNumberAt(3, 1, 0, 'terminal')).toBe(4);
    expect(getPinNumberAt(3, 0, 0, 'wire')).toBe(3);
    expect(getPinNumberAt(3, 0, 2, 'wire')).toBe(1);
    expect(getPinNumberAt(3, 1, 0, 'wire')).toBe(6);

    // 8-pin (4x2)
    expect(getPinNumberAt(4, 0, 0, 'terminal')).toBe(1);
    expect(getPinNumberAt(4, 0, 0, 'wire')).toBe(4);
    expect(getPinNumberAt(4, 1, 3, 'wire')).toBe(5);

    // OBD-16 (8x2)
    expect(getPinNumberAt(8, 0, 0, 'terminal')).toBe(1);
    expect(getPinNumberAt(8, 0, 7, 'terminal')).toBe(8);
    expect(getPinNumberAt(8, 0, 0, 'wire')).toBe(8);
    expect(getPinNumberAt(8, 1, 0, 'wire')).toBe(16);
  });

  it('never picks the center column on odd-width 6-pin connector and flips sides', () => {
    for (let i = 0; i < 40; i++) {
      const q = generateMirrorQuestion('6pin', () => (i * 0.137) % 1);
      expect([1, 3, 4, 6]).toContain(q.targetPin);
      expect(q.schemeSide).not.toBe(q.viewSide);
    }

    const qWireScheme = generateMirrorQuestion('obd16', () => 0.9);
    expect(qWireScheme.schemeSide).toBe('wire');
    expect(qWireScheme.viewSide).toBe('terminal');

    const qTermScheme = generateMirrorQuestion('8pin', () => 0.1);
    expect(qTermScheme.schemeSide).toBe('terminal');
    expect(qTermScheme.viewSide).toBe('wire');
  });
});
