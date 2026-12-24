#!/bin/sh
set -e
mkdir -p /app/data
if [ -f /app/arusk.db ] && [ ! -f /app/data/arusk.db ]; then
  cp /app/arusk.db /app/data/arusk.db
  echo "[entrypoint] arusk.db diimpor ke /app/data/arusk.db"
fi
exec "$@"
