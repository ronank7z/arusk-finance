FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Cache-buster: pastikan layer COPY terbaru ikut terbit tiap perubahan source/asset
ARG BUILD_REV=latest
COPY . .
RUN npm run build && mkdir -p data

ENV HOST=0.0.0.0 PORT=8787
EXPOSE 8787

# Bila arusk.db ikut di build context dan volume data masih kosong,
# entrypoint mengimpornya ke data/arusk.db (data lama tidak tertimpa pada restart).
ENTRYPOINT ["/app/docker-entrypoint.sh"]
CMD ["node", "server.mjs"]
