FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build && mkdir -p data

ENV HOST=0.0.0.0 PORT=8787
EXPOSE 8787

# Bila arusk.db ikut di build context dan volume data masih kosong,
# entrypoint mengimpornya ke data/arusk.db (data lama tidak tertimpa pada restart).
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "server.mjs"]
