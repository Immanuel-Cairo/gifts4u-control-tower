#!/bin/sh
set -eu

echo "Applying DHL database migrations..."
node scripts/prepare-database.js
./node_modules/.bin/prisma migrate deploy
exec node dist/server.js
