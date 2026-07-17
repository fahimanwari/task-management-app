# ── Frontend: Vite build → nginx ────────────────────────────────────────────
# Stage 1: build the static bundle
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# No VITE_* env vars on purpose: the app then talks same-origin and nginx
# proxies /api, /uploads and /socket.io to the backend container.
RUN npm run build

# Stage 2: serve with nginx (also the reverse proxy to the backend)
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
