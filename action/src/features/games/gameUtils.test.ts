import { describe, expect, it } from 'vitest';
import { calculateStars, isPassingStars, PASS_MAX_MISTAKES, shuffleArray } from './gameUtils';

describe('gameUtils', () => {
  it('calculates stars according to mistake count', () => {
    expect(PASS_MAX_MISTAKES).toBe(2);
    expect(calculateStars(0)).toBe(3);
    expect(calculateStars(1)).toBe(2);
    expect(calculateStars(2)).toBe(2);
    expect(calculateStars(3)).toBe(1);
    expect(calculateStars(10)).toBe(1);
  });

  it('checks passing threshold (>= 2 stars)', () => {
    expect(isPassingStars(3)).toBe(true);
    expect(isPassingStars(2)).toBe(true);
    expect(isPassingStars(1)).toBe(false);
  });

  it('shuffleArray preserves elements and avoids identity order for >= 2 distinct items', () => {
    expect(shuffleArray([])).toEqual([]);
    expect(shuffleArray(['only'])).toEqual(['only']);

    const input = ['a', 'b', 'c', 'd'];
    const shuffled = shuffleArray(input);
    expect(shuffled).toHaveLength(input.length);
    expect([...shuffled].sort()).toEqual([...input].sort());
    expect(shuffled).not.toEqual(input);
    // Does not mutate original array
    expect(input).toEqual(['a', 'b', 'c', 'd']);
  });
});
