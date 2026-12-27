FROM mcr.microsoft.com/playwright:v1.51.1-noble
WORKDIR /workspace/game
COPY game/package.json game/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY game/ ./
WORKDIR /workspace/qa
RUN npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.51.1
COPY qa/e2e.mjs ./
CMD ["sh", "-c", "cd /workspace/game && npm run typecheck && npm test && cd /workspace/qa && node e2e.mjs"]
