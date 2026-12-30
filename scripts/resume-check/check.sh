#!/bin/sh
set -eu
export PATH="/opt/java/openjdk/bin:/usr/lib/postgresql/16/bin:$PATH"
export HOME=/tmp PGDATA=/tmp/hireai-test
initdb -A trust -U postgres --no-locale --encoding=UTF8 >/dev/null
pg_ctl -o "-F -k /tmp -h 127.0.0.1" -w start >/dev/null
trap 'pg_ctl -m immediate stop >/dev/null; rm -rf "$PGDATA"' EXIT
export DATABASE_URL=jdbc:postgresql://127.0.0.1:5432/postgres DATABASE_USERNAME=postgres DATABASE_PASSWORD=''
export JWT_SECRET="$(node -p 'require("crypto").randomBytes(48).toString("hex")')"
export PORT=8080 FRONTEND_ORIGIN=http://127.0.0.1:8080
java -XX:TieredStopAtLevel=1 -Xmx320m -XX:ActiveProcessorCount=2 -jar /app.jar >/tmp/app.log 2>&1 &
pid=$!
if ! node check.mjs; then
  grep -E 'Caused by:|ERROR|Exception:|APPLICATION FAILED' /tmp/app.log | tail -15
  exit 1
fi
kill "$pid"
wait "$pid" || true
rm -f /tmp/app.log
