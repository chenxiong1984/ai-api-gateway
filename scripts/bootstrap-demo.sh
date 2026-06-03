#!/usr/bin/env bash
set -euo pipefail

BOOTSTRAP_MODE="${BOOTSTRAP_MODE:-local}"
ENV_FILE="${ENV_FILE:-.env.production}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
WEB_BASE_URL="${WEB_BASE_URL:-http://localhost:3000}"

required() {
  local name="$1"
  if [ -z "${!name:-}" ]; then
    echo "[ERROR] $name is required. Export it before running this script." >&2
    exit 1
  fi
}

required ADMIN_EMAIL
required ADMIN_PASSWORD
required ADMIN_NAME

run_local() {
  echo '[1/3] Applying database migrations...'
  npm run prisma:migrate:deploy
  echo '[2/3] Seeding demo providers, models, channels, and settings...'
  npm run prisma:seed
  echo '[3/3] Creating or updating the administrator...'
  npm run admin:create
}

run_docker() {
  if [ ! -f "$ENV_FILE" ]; then
    echo "[ERROR] Docker mode requires $ENV_FILE. Copy .env.production.example and fill in its placeholders first." >&2
    exit 1
  fi
  local -a compose=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")
  echo '[1/3] Applying database migrations in the API container...'
  "${compose[@]}" run --rm --entrypoint sh api -c 'cd /app && npm run prisma:migrate:deploy'
  echo '[2/3] Seeding demo providers, models, channels, and settings in the API container...'
  "${compose[@]}" run --rm --entrypoint sh api -c 'cd /app && npm run prisma:seed'
  echo '[3/3] Creating or updating the administrator in the API container...'
  "${compose[@]}" run --rm \
    -e ADMIN_EMAIL="$ADMIN_EMAIL" \
    -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
    -e ADMIN_NAME="$ADMIN_NAME" \
    --entrypoint sh api -c 'cd /app && npm run admin:create'
}

case "$BOOTSTRAP_MODE" in
  local) run_local ;;
  docker) run_docker ;;
  *)
    echo '[ERROR] BOOTSTRAP_MODE must be either local or docker.' >&2
    exit 1
    ;;
esac

cat <<EOF_MESSAGE

Demo bootstrap completed.
Admin sign-in page: ${WEB_BASE_URL%/}/sign-in

Next steps:
1. Sign in with the administrator account supplied through ADMIN_EMAIL and ADMIN_PASSWORD.
2. Review the demo Provider, model, and Channel; replace demo values with a real OpenAI-compatible Provider configuration when needed.
3. Create or register a normal user, add a small manual test balance, and create a platform API key.
4. Run scripts/smoke-test.sh with API_BASE_URL, PLATFORM_API_KEY, TEST_MODEL, and optionally TEST_PROMPT.
5. Do not commit .env files, administrator passwords, platform API keys, or Provider keys.
EOF_MESSAGE
