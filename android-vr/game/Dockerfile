FROM node:22-bookworm-slim AS build
WORKDIR /workspace/android-vr/game
COPY android-vr/game/package.json android-vr/game/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY android-vr/game/ ./
COPY shared/ /workspace/shared/
COPY ["курс по автоэлектрике/Module_*.md", "/workspace/курс по автоэлектрике/"]
COPY ["курс по автоэлектрике/metadata/", "/workspace/курс по автоэлектрике/metadata/"]
RUN npm run build

FROM nginx:alpine AS web
COPY --from=build /workspace/android-vr/game/dist /usr/share/nginx/html
COPY android-vr/game/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
