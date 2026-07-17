# ── Backend: Node.js + Express + Socket.IO ─────────────────────────────────
FROM node:22-alpine

WORKDIR /app

# Install dependencies first (cached layer — rebuilds only when deps change)
COPY package*.json ./
RUN npm ci --omit=dev

# Application source
COPY . .

# Uploads live in a volume (see docker-compose.yml)
RUN mkdir -p uploads/avatars uploads/projects uploads/temp

ENV NODE_ENV=production
EXPOSE 3002

# busybox wget ships with alpine — used by the compose healthcheck too
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3002/api/health || exit 1

CMD ["node", "server.js"]
