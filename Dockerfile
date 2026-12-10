# ==============================================================================
# BotLab — Dockerfile multi-stage optimisé (Node 22 Alpine)
# Sert l'API Express + le build statique Vite/React sur un seul port (3000)
# ==============================================================================

# --- Étape 1 : Build complet (Client React/Vite + Serveur TypeScript) ---
FROM node:22-alpine AS builder
WORKDIR /app

ARG APP_VERSION=""
ARG GIT_SHA=""

COPY package.json package-lock.json* tsconfig.base.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm install

COPY shared ./shared
COPY server ./server
COPY client ./client

ENV VITE_APP_VERSION=$APP_VERSION
ENV VITE_GIT_SHA=$GIT_SHA
RUN npm run build

# --- Étape 2 : Image de production légère ---
FROM node:22-alpine AS runner
WORKDIR /app

ARG APP_VERSION=""
ARG GIT_SHA=""

ENV NODE_ENV=production
ENV PORT=3000
ENV APP_VERSION=$APP_VERSION
ENV GIT_SHA=$GIT_SHA

COPY package.json package-lock.json* ./
COPY server/package.json ./server/

RUN npm install --omit=dev --workspace=server

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

USER node
CMD ["node", "server/dist/server/src/index.js"]
