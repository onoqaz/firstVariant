FROM node:22-slim AS builder

WORKDIR /workspace/action

# Copy only package.json first so Linux native optional dependencies install cleanly
COPY action/package.json ./
RUN npm install --no-audit --no-fund

# Copy course Markdown/SVG sources read by scripts/sync-course.mjs
COPY ["курс по автоэлектрике", "/workspace/курс по автоэлектрике"]
COPY shared/ /workspace/shared/

# Copy web app source and build production bundle
COPY action/ ./
RUN npm run build

FROM nginx:1.27-alpine

COPY action/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /workspace/action/dist /usr/share/nginx/html

EXPOSE 80
