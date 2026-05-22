#!/bin/sh
set -e

echo "Running database migrations..."
node src/migrations/migrate.js

echo "Starting application..."
exec node app.js
