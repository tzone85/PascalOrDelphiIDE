FROM node:20-alpine

RUN apk add --no-cache fpc bash

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY public ./public

RUN addgroup -S pholani && adduser -S pholani -G pholani \
 && mkdir -p /app/temp/uploads /app/temp/compile \
 && chown -R pholani:pholani /app

USER pholani
EXPOSE 3000

ENV NODE_ENV=production \
    PHOLANI_TEMP_DIR=/app/temp \
    PHOLANI_FPC_BIN=/usr/bin/fpc \
    PHOLANI_CORS_ORIGINS=http://localhost:3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1

CMD ["node", "src/server.js"]
