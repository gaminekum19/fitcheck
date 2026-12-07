#!/usr/bin/env bash
# Runs the migration + RLS tests against a throwaway local Postgres 16.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
dir="$(mktemp -d)"
PG=/usr/lib/postgresql/16/bin
"$PG/initdb" -D "$dir" -U postgres >/dev/null
"$PG/pg_ctl" -D "$dir" -o "-p 55432 -k $dir" -l "$dir/log" start >/dev/null
trap '"$PG/pg_ctl" -D "$dir" stop >/dev/null; rm -rf "$dir"' EXIT
psql=(psql -h "$dir" -p 55432 -U postgres -v ON_ERROR_STOP=1 -q)
"${psql[@]}" -c 'create database t'
"${psql[@]}" -d t -f "$here/supabase_stub.sql"
for f in "$here"/../migrations/*.sql; do "${psql[@]}" -d t -f "$f"; done
"${psql[@]}" -d t -f "$here/rls_test.sql"
