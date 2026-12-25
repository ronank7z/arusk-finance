#!/bin/sh
set -e
DATA_DIR="${DATA_DIR:-/app/data}"
mkdir -p "$DATA_DIR"
if [ -f /app/arusk.db ] && [ ! -f "$DATA_DIR/arusk.db" ]; then
  cp /app/arusk.db "$DATA_DIR/arusk.db"
  echo "[entrypoint] arusk.db diimpor ke $DATA_DIR/arusk.db"
fi
exec "$@"
