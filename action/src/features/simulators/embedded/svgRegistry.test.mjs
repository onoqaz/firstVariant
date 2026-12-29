import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('svgReplacementRegistry disk check', () => {
  it('references only existing SVG files in курс по автоэлектрике/images/', () => {
    const regPath = path.resolve(
      process.cwd(),
      'src/features/simulators/embedded/svgReplacementRegistry.ts'
    );
    const regSource = fs.readFileSync(regPath, 'utf8');
    const keys = [...regSource.matchAll(/^\s*['"](\/course-images\/[^'"]+\.svg)['"]\s*:/gm)].map(
      (m) => m[1]
    );
    // R08 removes three misleading real-system substitutions. R12 removes the misleading starter overlay. Original source diagrams remain.
    expect(keys.length).toBeGreaterThanOrEqual(110);
    expect(keys.filter(k=>/\/module_(25|31|33|34|39)\//.test(k))).toEqual([]);
    expect(new Set(keys).size).toBe(keys.length);

    const imagesRoot = path.resolve(process.cwd(), '../курс по автоэлектрике/images');
    const missing = keys.filter(
      (k) => !fs.existsSync(path.join(imagesRoot, k.replace('/course-images/', '')))
    );
    expect(missing).toEqual([]);
  });
});
