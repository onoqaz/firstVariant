FROM mcr.microsoft.com/playwright:v1.51.1-noble
WORKDIR /workspace/android-vr/game
COPY android-vr/game/package.json android-vr/game/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY android-vr/game/ ./
COPY shared/ /workspace/shared/
COPY ["курс по автоэлектрике/Module_*.md", "/workspace/курс по автоэлектрике/"]
COPY ["курс по автоэлектрике/metadata/", "/workspace/курс по автоэлектрике/metadata/"]
WORKDIR /workspace/android-vr/qa
RUN npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.51.1 @playwright/test@1.51.1 @axe-core/playwright@4.10.2
COPY android-vr/qa/e2e.mjs android-vr/qa/smoke.config.mjs android-vr/qa/smoke.spec.mjs ./
CMD ["sh", "-c", "cd /workspace/android-vr/game && npm run typecheck && cd /workspace/android-vr/qa && node e2e.mjs"]
