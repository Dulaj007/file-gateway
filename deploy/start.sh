#!/bin/sh
# Start of the container: brings the database up to date, creates the admin account
# if there is none yet, and hands over to the server.
set -e
node_modules/.bin/prisma migrate deploy
node_modules/.bin/tsx scripts/seed-admin.ts
exec node_modules/.bin/next start --hostname 0.0.0.0 --port 3000
