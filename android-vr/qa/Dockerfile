FROM mcr.microsoft.com/playwright:v1.51.1-noble@sha256:146d046a8d79a1b3a87596c4457b0b1c47f811bf4fc2cc1b99e873ae7f1cbbbd
WORKDIR /workspace/android-vr/game
COPY android-vr/game/package.json android-vr/game/package-lock.json ./
RUN npm ci --no-audit --no-fund
WORKDIR /workspace/android-vr/qa
COPY android-vr/qa/package.json android-vr/qa/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY android-vr/game/ /workspace/android-vr/game/
COPY shared/ /workspace/shared/
COPY ["курс по автоэлектрике/Module_*.md", "/workspace/курс по автоэлектрике/"]
COPY ["курс по автоэлектрике/metadata/", "/workspace/курс по автоэлектрике/metadata/"]
COPY ["курс по автоэлектрике/images/", "/workspace/курс по автоэлектрике/images/"]
COPY android-vr/qa/e2e.mjs android-vr/qa/smoke.config.mjs android-vr/qa/smoke.spec.mjs android-vr/qa/family.config.mjs ./
COPY android-vr/qa/family/ ./family/
COPY android-vr/tools/action_log_report.mjs /workspace/android-vr/tools/action_log_report.mjs
COPY android-vr/qa/system.config.mjs ./
COPY android-vr/qa/system/ ./system/
CMD ["sh", "-c", "cd /workspace/android-vr/qa && ./node_modules/.bin/playwright test --config smoke.config.mjs"]
