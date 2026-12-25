export const PASS_MAX_MISTAKES = 2;

export function calculateStars(mistakes: number): 1 | 2 | 3 {
  if (mistakes === 0) return 3;
  if (mistakes <= PASS_MAX_MISTAKES) return 2;
  return 1;
}

export function isPassingStars(stars: 1 | 2 | 3): boolean {
  return stars >= 2;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  if (copy.length < 2) return copy;

  const isSameOrder = () => copy.every((item, idx) => item === items[idx]);

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  if (isSameOrder()) {
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
  }

  return copy;
}
