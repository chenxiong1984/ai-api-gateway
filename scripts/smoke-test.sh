#!/usr/bin/env bash
set -u

API_BASE_URL="${API_BASE_URL:-http://localhost:4000}"
PLATFORM_API_KEY="${PLATFORM_API_KEY:-}"
TEST_MODEL="${TEST_MODEL:-gpt-4o-mini}"
TEST_PROMPT="${TEST_PROMPT:-Reply with a short smoke-test confirmation.}"
API_BASE_URL="${API_BASE_URL%/}"

if ! command -v curl >/dev/null 2>&1; then
  echo "[ERROR] curl is required to run the smoke test." >&2
  exit 1
fi

if [ -z "$PLATFORM_API_KEY" ]; then
  echo "[ERROR] PLATFORM_API_KEY is required. Create a platform API key first, then export it before running this script." >&2
  exit 1
fi

json_string() {
  if command -v python3 >/dev/null 2>&1; then
    python3 -c 'import json, sys; print(json.dumps(sys.argv[1]))' "$1"
  elif command -v node >/dev/null 2>&1; then
    node -e 'process.stdout.write(JSON.stringify(process.argv[1]))' "$1"
  else
    case "$1" in
      *$'\n'*|*$'\r'*)
        echo "[ERROR] python3 or node is required when TEST_MODEL or TEST_PROMPT contains a newline." >&2
        exit 1
        ;;
    esac
    printf '"%s"' "$(printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g')"
  fi
}

MODEL_JSON="$(json_string "$TEST_MODEL")"
PROMPT_JSON="$(json_string "$TEST_PROMPT")"
CHAT_BODY="{\"model\":${MODEL_JSON},\"messages\":[{\"role\":\"user\",\"content\":${PROMPT_JSON}}]}"
RESPONSE_FILE="$(mktemp)"
trap 'rm -f "$RESPONSE_FILE"' EXIT
FAILURES=0

run_check() {
  local label="$1"
  local path="$2"
  shift 2

  printf '[....] %s\n' "$label"
  if curl --silent --show-error --fail-with-body --output "$RESPONSE_FILE" "$API_BASE_URL$path" "$@"; then
    printf '[PASS] %s\n' "$label"
  else
    printf '[FAIL] %s\n' "$label" >&2
    if [ -s "$RESPONSE_FILE" ]; then
      printf '       Response: ' >&2
      cat "$RESPONSE_FILE" >&2
      printf '\n' >&2
    fi
    FAILURES=$((FAILURES + 1))
  fi
  : > "$RESPONSE_FILE"
}

echo "Running AI API Gateway smoke test against $API_BASE_URL"
run_check 'GET /health' '/health'
run_check 'GET /health/db' '/health/db'
run_check 'GET /health/redis' '/health/redis'
run_check 'GET /v1/models' '/v1/models' \
  -H "Authorization: Bearer $PLATFORM_API_KEY"
run_check 'POST /v1/chat/completions' '/v1/chat/completions' \
  -X POST \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $PLATFORM_API_KEY" \
  --data "$CHAT_BODY"

if [ "$FAILURES" -eq 0 ]; then
  echo 'Smoke test passed: all checks succeeded.'
  exit 0
fi

echo "Smoke test failed: $FAILURES check(s) failed." >&2
exit 1
