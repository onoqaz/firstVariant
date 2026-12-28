// @vitest-environment node
import http from 'node:http';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiHandler } from './app.mjs';
import { openProgressDb } from './db.mjs';
import { createProgressRepo } from './progressRepo.mjs';

describe('progress API server (in-memory SQLite)', () => {
  let db;
  let server;
  let baseUrl;

  beforeEach(async () => {
    db = openProgressDb(':memory:');
    const repo = createProgressRepo(db);
    server = http.createServer(
      createApiHandler({ repo, rateLimitWindowMs: 10000, maxWritesPerWindow: 3 })
    );
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('serves /api/health without exposing dbPath', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.engine).toBe('sqlite3');
    expect(body).not.toHaveProperty('dbPath');
  });

  it('round-trips full progress state, exports, and resets cleanly', async () => {
    const initial = await (await fetch(`${baseUrl}/api/progress`)).json();
    expect(initial).toEqual({ exists: false, updatedAt: null, state: null });

    const sample = {
      theme: 'light',
      xp: 420,
      garageBalance: 57500,
      completedModules: ['01', '02'],
      completedChapters: { '01': ['01-ch-1', '01-ch-2'] },
      questionStats: { '01-q1': { rating: 'known', updatedAt: 1000 } },
      gameResults: { '01': { completed: true, stars: 3, mistakes: 0, updatedAt: 2000 } },
      solvedCases: { 'case-1': { solved: true, cleanFix: true, spent: 500 } },
      completedLabs: ['m21-lab-1'],
      completedMissions: ['xray-schools'],
      checklists: { winter: [true, false, true] },
    };

    const putRes = await fetch(`${baseUrl}/api/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sample),
    });
    expect(putRes.status).toBe(200);
    const putBody = await putRes.json();
    expect(putBody.ok).toBe(true);

    const loaded = await (await fetch(`${baseUrl}/api/progress`)).json();
    expect(loaded.exists).toBe(true);
    expect(loaded.state).toEqual(sample);

    const expRes = await fetch(`${baseUrl}/api/progress/export`);
    expect(expRes.status).toBe(200);
    expect(expRes.headers.get('content-disposition')).toContain('attachment');
    const expBody = await expRes.json();
    expect(expBody.state.xp).toBe(420);

    const delRes = await fetch(`${baseUrl}/api/progress`, { method: 'DELETE' });
    expect(delRes.status).toBe(200);
    const afterDel = await (await fetch(`${baseUrl}/api/progress`)).json();
    expect(afterDel.exists).toBe(false);
  });

  it('rejects invalid profiles, unknown routes, and rate-limits excessive writes', async () => {
    const badProfile = await fetch(`${baseUrl}/api/progress?profile=../bad`);
    expect(badProfile.status).toBe(400);

    const notFound = await fetch(`${baseUrl}/api/unknown`);
    expect(notFound.status).toBe(404);

    const payload = JSON.stringify({ xp: 10 });
    for (let i = 0; i < 3; i++) {
      const res = await fetch(`${baseUrl}/api/progress`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      expect(res.status).toBe(200);
    }

    const limited = await fetch(`${baseUrl}/api/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
    });
    expect(limited.status).toBe(429);
  });
});
