#!/bin/sh
# One-time PostgreSQL 17 -> 18 data migration for the compose `db` service.
# Dumps the stashless database from the old data dir with a temporary postgres:17 and restores it
# into the new postgres:18 data dir. Old dir is never modified (rollback: point compose back at it).
# No-op when the new dir is already initialized or there is no old data.
# Usage (repo root, .env present): conf/upgrade-postgres-18.sh [old-dir] [new-dir]
set -eu
OLD=${1:-/var/stashless/db}
NEW=${2:-/var/stashless/db18}
. ./.env

exists() { docker run --rm -v "$1:/d" postgres:18 test -e "/d/$2"; }
wait_ready() { until docker exec "$1" pg_isready -q -h 127.0.0.1 -U "$DB_USER"; do sleep 1; done; }

if exists "$NEW" 18/docker/PG_VERSION; then echo "PostgreSQL 18 data already present"; exit 0; fi
if ! exists "$OLD" PG_VERSION; then echo "No PostgreSQL 17 data to migrate"; exit 0; fi

docker compose stop api auth db
trap 'docker rm -f stashless-pg17 stashless-pg18 >/dev/null 2>&1 || true' EXIT

docker run -d --name stashless-pg17 -v "$OLD:/var/lib/postgresql/data" postgres:17 >/dev/null
wait_ready stashless-pg17
docker exec stashless-pg17 pg_dump -U "$DB_USER" -Fc stashless > stashless-pg17.dump
docker rm -f stashless-pg17 >/dev/null

docker run -d --name stashless-pg18 -v "$NEW:/var/lib/postgresql" \
  -e POSTGRES_DB=stashless -e POSTGRES_USER="$DB_USER" -e POSTGRES_PASSWORD="$DB_PASSWORD" \
  postgres:18 >/dev/null
# The entrypoint's init server only listens on the socket; wait for the real (TCP) one.
wait_ready stashless-pg18
docker exec -i stashless-pg18 pg_restore -U "$DB_USER" -d stashless --no-owner --exit-on-error < stashless-pg17.dump
docker rm -f stashless-pg18 >/dev/null
echo "Migrated stashless to PostgreSQL 18 (dump kept in stashless-pg17.dump)"
