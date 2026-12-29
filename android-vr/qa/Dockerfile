FROM mcr.microsoft.com/playwright:v1.51.1-noble@sha256:146d046a8d79a1b3a87596c4457b0b1c47f811bf4fc2cc1b99e873ae7f1cbbbd
WORKDIR /workspace/game
COPY game/package.json game/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY game/ ./
WORKDIR /workspace/qa
RUN npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.51.1 @playwright/test@1.51.1 @axe-core/playwright@4.10.2
COPY qa/e2e.mjs qa/smoke.config.mjs qa/smoke.spec.mjs ./
CMD ["sh", "-c", "cd /workspace/game && npm run typecheck && cd /workspace/qa && node e2e.mjs"]
