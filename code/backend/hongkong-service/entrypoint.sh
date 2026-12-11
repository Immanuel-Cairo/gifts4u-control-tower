#!/bin/sh
set -eu

node scripts/prepare-database.js
./node_modules/.bin/prisma migrate deploy
exec node dist/server.js
