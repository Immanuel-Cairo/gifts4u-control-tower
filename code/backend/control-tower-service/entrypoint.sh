#!/bin/sh
set -eu

echo "Applying Control Tower database migrations..."
node scripts/prepare-database.js
./node_modules/.bin/prisma migrate deploy

# Opt-in: ensure the three demo orders exist on every start.
if [ "$SEED_DATABASE" = "true" ]; then
  echo "Seeding demo orders..."
  ./node_modules/.bin/tsx prisma/seed.ts
fi

exec node dist/server.js
