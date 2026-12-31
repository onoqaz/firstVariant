FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e AS build
WORKDIR /workspace/android-vr/game
COPY android-vr/game/package.json android-vr/game/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY android-vr/game/ ./
COPY shared/ /workspace/shared/
COPY ["курс по автоэлектрике/Module_*.md", "/workspace/курс по автоэлектрике/"]
COPY ["курс по автоэлектрике/metadata/", "/workspace/курс по автоэлектрике/metadata/"]
COPY ["курс по автоэлектрике/images/", "/workspace/курс по автоэлектрике/images/"]
RUN npm run build

FROM nginx:alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8 AS web
COPY --from=build /workspace/android-vr/game/dist /usr/share/nginx/html
COPY android-vr/game/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
