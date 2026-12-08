#!/usr/bin/env bash
# Applies the migrations to a throwaway PostgreSQL database (with a minimal
# Supabase stand-in) and runs the RLS policy tests.
#   PGHOST/PGUSER/... as usual, or run as a user with createdb rights.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB="estate_studio_rls_test_$$"
PSQL=(psql -v ON_ERROR_STOP=1 -q -X -t)

createdb "$DB"
trap 'dropdb --if-exists "$DB" >/dev/null 2>&1 || true' EXIT

"${PSQL[@]}" -d "$DB" -f "$ROOT/supabase/tests/supabase_stub.sql"
for f in "$ROOT"/supabase/migrations/*.sql; do
  echo "applying $(basename "$f")"
  "${PSQL[@]}" -d "$DB" -f "$f"
done
"${PSQL[@]}" -d "$DB" -f "$ROOT/supabase/tests/rls_test.sql"
