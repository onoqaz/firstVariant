FROM mcr.microsoft.com/playwright:v1.51.1-noble@sha256:146d046a8d79a1b3a87596c4457b0b1c47f811bf4fc2cc1b99e873ae7f1cbbbd
WORKDIR /workspace/android-vr/game
COPY android-vr/game/package.json android-vr/game/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY android-vr/game/ ./
COPY shared/ /workspace/shared/
COPY ["курс по автоэлектрике/Module_*.md", "/workspace/курс по автоэлектрике/"]
COPY ["курс по автоэлектрике/metadata/", "/workspace/курс по автоэлектрике/metadata/"]
WORKDIR /workspace/android-vr/qa
RUN npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.51.1 @playwright/test@1.51.1 @axe-core/playwright@4.10.2
COPY android-vr/qa/e2e.mjs android-vr/qa/smoke.config.mjs android-vr/qa/smoke.spec.mjs android-vr/qa/family.config.mjs ./
COPY android-vr/qa/family/ ./family/
COPY android-vr/qa/system.config.mjs ./
COPY android-vr/qa/system/ ./system/
CMD ["sh", "-c", "cd /workspace/android-vr/game && npm run typecheck && cd /workspace/android-vr/qa && node e2e.mjs"]
