#!/usr/bin/env bash
set -euo pipefail
umask 077
command -v pg_dump >/dev/null
command -v pg_restore >/dev/null
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Choose an encrypted directory outside a repository." >&2
  exit 1
fi
read -rp "External database host: " PGHOST
read -rp "Database name: " PGDATABASE
read -rp "Database username: " PGUSER
: "${PGHOST:?}" "${PGDATABASE:?}" "${PGUSER:?}"
export PGHOST PGDATABASE PGUSER PGSSLMODE=verify-full PGPORT=5432
if [[ -f /etc/ssl/certs/ca-certificates.crt ]]; then
  export PGSSLROOTCERT="${PGSSLROOTCERT:-/etc/ssl/certs/ca-certificates.crt}"
fi
archive=$(mktemp "hireai-$(date -u +%Y%m%dT%H%M%SZ)-XXXXXXXX")
trap 'rm -f "$archive"' EXIT
pg_dump -W --format=custom --no-owner --no-acl --file="$archive"
pg_restore --list "$archive" >/dev/null
mv "$archive" "$archive.dump"
echo "Archive saved to $archive.dump. Test a restore before relying on it."
