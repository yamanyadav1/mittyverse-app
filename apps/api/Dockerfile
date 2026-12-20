# Production image for the Mittyverse API.
# Build:  docker build -t mittyverse-api apps/api
# Run:    docker run -p 4000:4000 --env-file apps/api/.env mittyverse-api
FROM node:22-slim AS build
# Prisma needs OpenSSL to talk to Postgres over TLS.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/assets ./assets
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/prisma.config.ts /app/package.json ./
RUN mkdir -p uploads && chown -R node:node /app
USER node
EXPOSE 4000
# Apply pending migrations, then start the server.
CMD ["sh", "-c", "npm run db:deploy && node dist/server.js"]
