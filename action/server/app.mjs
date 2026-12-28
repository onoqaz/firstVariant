import { sanitizeState } from './sanitizeState.mjs';

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const VALID_PROFILE_RE = /^[a-zA-Z0-9_-]{1,32}$/;

function getProfileId(url) {
  const raw = url.searchParams.get('profile') || 'default';
  if (!VALID_PROFILE_RE.test(raw)) return null;
  return raw;
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        if (!text.trim()) {
          reject(Object.assign(new Error('Empty body'), { status: 400 }));
          return;
        }
        resolve(JSON.parse(text));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function createWriteRateLimiter(windowMs, maxWrites) {
  const hits = new Map();
  return function allow(key) {
    const now = Date.now();
    const cutoff = now - windowMs;
    const list = (hits.get(key) || []).filter((ts) => ts > cutoff);
    if (list.length >= maxWrites) {
      hits.set(key, list);
      return false;
    }
    list.push(now);
    hits.set(key, list);
    if (hits.size > 500) {
      for (const [k, v] of hits) {
        if (!v.some((ts) => ts > cutoff)) hits.delete(k);
      }
    }
    return true;
  };
}

export function createApiHandler({
  repo,
  rateLimitWindowMs = 10000,
  maxWritesPerWindow = 60,
}) {
  const allowWrite = createWriteRateLimiter(rateLimitWindowMs, maxWritesPerWindow);

  return async function handleRequest(req, res) {
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      const pathname = url.pathname;
      const method = (req.method || 'GET').toUpperCase();

      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          engine: 'sqlite3',
          nodeVersion: process.version,
        });
      }

      if (pathname === '/api/progress' || pathname === '/api/progress/export') {
        const profileId = getProfileId(url);
        if (!profileId) {
          return sendJson(res, 400, { ok: false, error: 'Invalid profile id' });
        }

        if (method === 'GET' && pathname === '/api/progress/export') {
          const data = repo.loadProgress(profileId);
          return sendJson(
            res,
            200,
            {
              exportedAt: new Date().toISOString(),
              profileId,
              ...data,
            },
            { 'Content-Disposition': 'attachment; filename="autoelectric-progress.json"' }
          );
        }

        if (method === 'GET' && pathname === '/api/progress') {
          return sendJson(res, 200, repo.loadProgress(profileId));
        }

        if ((method === 'PUT' || method === 'POST') && pathname === '/api/progress') {
          const clientKey = `${req.socket?.remoteAddress || 'local'}:${profileId}`;
          if (!allowWrite(clientKey)) {
            return sendJson(res, 429, { ok: false, error: 'Too many requests' });
          }
          const body = await readJsonBody(req);
          const sanitized = sanitizeState(body);
          const updatedAt = repo.saveProgress(profileId, sanitized);
          return sendJson(res, 200, { ok: true, updatedAt });
        }

        if (method === 'DELETE' && pathname === '/api/progress') {
          const updatedAt = repo.resetProgress(profileId);
          return sendJson(res, 200, { ok: true, updatedAt });
        }

        return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      }

      return sendJson(res, 404, { ok: false, error: 'Not found' });
    } catch (err) {
      const status = err && typeof err.status === 'number' ? err.status : 500;
      console.error('[sqlite-api] Error:', err);
      return sendJson(res, status, {
        ok: false,
        error: status === 500 ? 'Internal server error' : err.message,
      });
    }
  };
}
