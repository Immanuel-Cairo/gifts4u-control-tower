#!/bin/sh
set -eu

echo "Applying DHL database migrations..."
node scripts/prepare-database.js
./node_modules/.bin/prisma migrate deploy

# Opt-in: ensure the two demo shipments exist on every start.
if [ "$SEED_DATABASE" = "true" ]; then
  echo "Seeding demo shipments..."
  ./node_modules/.bin/tsx prisma/seed.ts
fi

exec node dist/server.js
