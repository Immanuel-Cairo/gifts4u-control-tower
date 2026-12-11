FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build

WORKDIR /app
COPY package*.json prisma.config.ts database-url.js ./
COPY prisma/ ./prisma/
RUN npm ci
COPY tsconfig.json ./
COPY database-url.d.ts ./
COPY src/ ./src/
COPY scripts/ ./scripts/
RUN npm run build && npm prune --omit=dev --ignore-scripts

FROM base

WORKDIR /app
ENV NODE_ENV=production PORT=4004 DATABASE_URL=file:/data/database.sqlite

COPY --from=build /app/package.json /app/prisma.config.ts /app/database-url.js ./
COPY --from=build /app/node_modules ./node_modules/
COPY --from=build /app/prisma ./prisma/
COPY --from=build /app/dist ./dist/
COPY --from=build /app/scripts ./scripts/
COPY entrypoint.sh ./

RUN chmod +x entrypoint.sh && mkdir -p /data && chown node:node /data
USER node
EXPOSE 4004
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then(r => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1))"
ENTRYPOINT ["./entrypoint.sh"]
