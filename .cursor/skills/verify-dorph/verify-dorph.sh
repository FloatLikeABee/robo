#!/usr/bin/env bash
# Isolated Dorph AI + DorphNotes for verification. Never touches start-all's
# ports (9090/3031) or the shared ./data directories.
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SKILL_DIR/../../.." && pwd)"
RUN="$ROOT/.robo-dev/verify-dorph"
DATA="$RUN/data"
STATE="$RUN/state.env"
ARTIFACTS="$SKILL_DIR/artifacts"
API_PORT=19090
UI_PORT=13031
API_URL="http://127.0.0.1:${API_PORT}"
UI_URL="http://127.0.0.1:${UI_PORT}"

die() { printf 'verify-dorph: %s\n' "$*" >&2; exit 1; }

env_file_value() {
  local key="$1" line val
  [[ -f "$ROOT/.env" ]] || return 1
  while IFS= read -r line || [[ -n "$line" ]]; do
    [[ "$line" =~ ^[[:space:]]*# ]] && continue
    [[ "$line" == "${key}="* ]] || continue
    val="${line#"${key}="}"
    val="${val#"${val%%[![:space:]]*}"}"
    val="${val%"${val##*[![:space:]]}"}"
    if [[ "$val" == \"*\" && "$val" == *\" ]]; then
      val="${val:1:${#val}-2}"
    elif [[ "$val" == \'*\' && "$val" == *\' ]]; then
      val="${val:1:${#val}-2}"
    fi
    printf '%s' "$val"
    return 0
  done <"$ROOT/.env"
  return 1
}

# Same precedence as the API: process env, then repo-root .env, then the published local default.
# Match config.firstNonEmptyEnv: process env, then repo-root .env, then the published local default.
# BOOTSTRAP_* is the second key the API reads.
login_user() {
  if [[ -n "${ADMIN_USERNAME:-}" ]]; then
    printf '%s' "$ADMIN_USERNAME"
  elif env_file_value ADMIN_USERNAME; then
    :
  elif [[ -n "${BOOTSTRAP_ADMIN_USERNAME:-}" ]]; then
    printf '%s' "$BOOTSTRAP_ADMIN_USERNAME"
  elif env_file_value BOOTSTRAP_ADMIN_USERNAME; then
    :
  else
    printf '%s' 'dorphadmin'
  fi
}

login_password() {
  if [[ -n "${ADMIN_PASSWORD:-}" ]]; then
    printf '%s' "$ADMIN_PASSWORD"
  elif env_file_value ADMIN_PASSWORD; then
    :
  elif [[ -n "${BOOTSTRAP_ADMIN_PASSWORD:-}" ]]; then
    printf '%s' "$BOOTSTRAP_ADMIN_PASSWORD"
  elif env_file_value BOOTSTRAP_ADMIN_PASSWORD; then
    :
  else
    printf '%s' 'admin123'
  fi
}

pgid_of() {
  ps -o pgid= -p "$1" 2>/dev/null | tr -d '[:space:]'
}

listeners() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN -t 2>/dev/null | sort -u || true
}

port_is_ours() {
  local port="$1" pgid="$2" pid
  [[ -n "$pgid" && "$pgid" != "0" && "$pgid" != "1" ]] || return 1
  local found=0
  while IFS= read -r pid; do
    [[ -n "$pid" ]] || continue
    found=1
    [[ "$(pgid_of "$pid")" == "$pgid" ]] || return 1
  done < <(listeners "$port")
  [[ "$found" == "1" ]]
}

kill_group() {
  local pgid="$1"
  [[ "$pgid" =~ ^[0-9]+$ ]] || return 0
  [[ "$pgid" -gt 1 ]] || return 0
  kill -TERM -- "-$pgid" 2>/dev/null || true
  local i
  for i in 1 2 3 4 5; do
    if ! ps -o pid= -g "$pgid" >/dev/null 2>&1 || [[ -z "$(ps -o pid= -g "$pgid" 2>/dev/null | tr -d '[:space:]')" ]]; then
      return 0
    fi
    sleep 0.4
  done
  kill -KILL -- "-$pgid" 2>/dev/null || true
}

spawn_group() {
  local pidfile="$1" cwd="$2" logfile="$3"
  shift 3
  python3 - "$pidfile" "$cwd" "$logfile" "$@" <<'PY'
import subprocess, sys
pidfile, cwd, logfile, *cmd = sys.argv[1:]
log = open(logfile, "ab", buffering=0)
proc = subprocess.Popen(cmd, cwd=cwd, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
open(pidfile, "w").write(str(proc.pid))
print(proc.pid)
PY
}

write_state() {
  local api_pid="$1" api_pgid="$2" ui_pid="$3" ui_pgid="$4"
  mkdir -p "$RUN"
  cat >"$STATE" <<EOF
API_PORT=$API_PORT
UI_PORT=$UI_PORT
API_URL=$API_URL
UI_URL=$UI_URL
DATA_DIR=$DATA
API_PID=$api_pid
API_PGID=$api_pgid
UI_PID=$ui_pid
UI_PGID=$ui_pgid
EOF
}

load_state() {
  [[ -f "$STATE" ]] || { printf 'verify-dorph: no instance. run: %s launch\n' "$0" >&2; return 1; }
  # shellcheck disable=SC1090
  set -a
  # shellcheck disable=SC1090
  source "$STATE"
  set +a
  [[ "${API_PORT:-}" == "19090" && "${UI_PORT:-}" == "13031" ]] || { printf 'verify-dorph: state ports are not the verification ports\n' >&2; return 1; }
  case "${DATA_DIR:-}" in
    "$RUN/data") ;;
    *) printf 'verify-dorph: state data dir is not the verification data dir\n' >&2; return 1 ;;
  esac
}

cmd_stop() {
  if [[ ! -f "$STATE" ]]; then
    printf 'verify-dorph: stopped (no instance)\n'
    return 0
  fi
  load_state || return 1
  kill_group "${API_PGID:-}"
  kill_group "${UI_PGID:-}"
  local i
  for i in 1 2 3 4 5 6 7 8 9 10; do
    [[ -z "$(listeners "$API_PORT")" && -z "$(listeners "$UI_PORT")" ]] && break
    sleep 0.4
  done
  rm -rf "$RUN"
  mkdir -p "$ARTIFACTS"
  printf 'verify-dorph: stopped. evidence kept at %s\n' "$ARTIFACTS"
}

wait_api() {
  local i body
  for i in $(seq 1 90); do
    if body="$(curl -fsS "$API_URL/health" 2>/dev/null)" && python3 -c 'import json,sys; assert json.loads(sys.argv[1])["status"]=="healthy"' "$body"; then
      return 0
    fi
    if ! kill -0 "${API_PID:-0}" 2>/dev/null; then
      printf '--- api log ---\n' >&2
      tail -n 40 "$RUN/api.log" >&2 || true
      printf 'verify-dorph: api exited before /health\n' >&2
      return 1
    fi
    sleep 1
  done
  tail -n 40 "$RUN/api.log" >&2 || true
  printf 'verify-dorph: api did not become healthy at %s/health\n' "$API_URL" >&2
  return 1
}

wait_ui() {
  local i
  for i in $(seq 1 240); do
    if grep -q "Failed to compile" "$RUN/ui.log" 2>/dev/null; then
      tail -n 50 "$RUN/ui.log" >&2 || true
      printf 'verify-dorph: ui failed to compile\n' >&2
      return 1
    fi
    if grep -Eiq "Compiled successfully|Compiled with warnings|webpack compiled successfully" "$RUN/ui.log" 2>/dev/null \
      && curl -fsS -H 'Accept: text/html' "$UI_URL/login" | grep -q "<title>Dorph AI</title>"; then
      return 0
    fi
    if ! kill -0 "${UI_PID:-0}" 2>/dev/null; then
      tail -n 40 "$RUN/ui.log" >&2 || true
      printf 'verify-dorph: ui exited before it was ready\n' >&2
      return 1
    fi
    sleep 1
  done
  tail -n 40 "$RUN/ui.log" >&2 || true
  printf 'verify-dorph: ui did not compile at %s/login\n' "$UI_URL" >&2
  return 1
}

cmd_doctor() {
  load_state || return 1
  kill -0 "$API_PID" 2>/dev/null || { printf 'verify-dorph: api pid %s is not running\n' "$API_PID" >&2; return 1; }
  kill -0 "$UI_PID" 2>/dev/null || { printf 'verify-dorph: ui pid %s is not running\n' "$UI_PID" >&2; return 1; }
  port_is_ours "$API_PORT" "$API_PGID" || { printf 'verify-dorph: port %s is not owned by this instance\n' "$API_PORT" >&2; return 1; }
  port_is_ours "$UI_PORT" "$UI_PGID" || { printf 'verify-dorph: port %s is not owned by this instance\n' "$UI_PORT" >&2; return 1; }
  local body
  body="$(curl -fsS "$API_URL/health")" || { printf 'verify-dorph: health request failed\n' >&2; return 1; }
  python3 -c 'import json,sys; assert json.loads(sys.argv[1])["status"]=="healthy"' "$body" || { printf 'verify-dorph: health status is not healthy\n' >&2; return 1; }
  local user pass
  user="$(login_user)"
  pass="$(login_password)"
  VERIFY_LOGIN_PASSWORD="$pass" VERIFY_LOGIN_USER="$user" VERIFY_API_URL="$API_URL" python3 - <<'PY'
import json, os, urllib.request
url = os.environ["VERIFY_API_URL"] + "/api/auth/login"
req = urllib.request.Request(
    url,
    data=json.dumps({"email": os.environ["VERIFY_LOGIN_USER"], "password": os.environ["VERIFY_LOGIN_PASSWORD"]}).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req, timeout=10) as res:
    body = json.load(res)
token = body.get("token") or ""
username = (body.get("user") or {}).get("username") or ""
if not token or not username:
    raise SystemExit("login response missing token or username")
me = urllib.request.Request(os.environ["VERIFY_API_URL"] + "/api/auth/me", headers={"Authorization": "Bearer " + token})
with urllib.request.urlopen(me, timeout=10) as res:
    if res.status != 200:
        raise SystemExit("auth me failed")
print("login ok user=" + username)
PY
  curl -fsS -H 'Accept: text/html' "$UI_URL/login" | grep -q "<title>Dorph AI</title>" || { printf 'verify-dorph: ui login page is not Dorph AI\n' >&2; return 1; }
  printf 'verify-dorph: ok\n'
  printf 'api %s pid=%s pgid=%s\n' "$API_URL" "$API_PID" "$API_PGID"
  printf 'ui %s pid=%s pgid=%s\n' "$UI_URL" "$UI_PID" "$UI_PGID"
  printf 'data %s\n' "$DATA_DIR"
}

cmd_launch() {
  if [[ -f "$STATE" ]]; then
    if cmd_doctor; then
      return 0
    fi
    cmd_stop || true
  fi
  [[ -z "$(listeners "$API_PORT")" ]] || die "port $API_PORT is already in use"
  [[ -z "$(listeners "$UI_PORT")" ]] || die "port $UI_PORT is already in use"
  [[ -x "$ROOT/dorph/frontend/node_modules/.bin/craco" ]] || die "missing dorph/frontend deps. from the repo root: (cd dorph/frontend && npm ci)"
  command -v go >/dev/null || die "go is not installed"
  mkdir -p "$DATA/knowledge" "$DATA/uploads" "$RUN/cwd" "$ARTIFACTS"
  printf 'verify-dorph: building api\n'
  (cd "$ROOT/dorph" && go build -o "$RUN/dorph-server" .) || die "go build failed"
  : >"$RUN/api.log"
  : >"$RUN/ui.log"
  local api_pid ui_pid
  api_pid="$(spawn_group "$RUN/api.pid" "$RUN/cwd" "$RUN/api.log" \
    env \
    PORT="$API_PORT" \
    DORPH_ENV=development \
    DORPH_GRAPH_ENABLED=false \
    TRAN_SQLITE_PATH="$DATA/tran.sqlite" \
    DB_PATH="$DATA/badger" \
    ENTITY_DETAILS_BADGER="$DATA/entity_details" \
    TRAN_ENTITY_ATTACHMENT_DIR="$DATA/uploads" \
    DORPH_KNOWLEDGE_DIR="$DATA/knowledge" \
    STORAGE_BACKEND=embedded \
    "$RUN/dorph-server")"
  API_PID="$api_pid"
  local api_pgid
  api_pgid="$(pgid_of "$api_pid")"
  if ! wait_api; then
    kill_group "$api_pgid"
    die "api failed"
  fi
  ui_pid="$(spawn_group "$RUN/ui.pid" "$ROOT/dorph/frontend" "$RUN/ui.log" \
    env \
    PORT="$UI_PORT" \
    BROWSER=none \
    DORPH_API_PROXY="$API_URL" \
    WDS_SOCKET_HOST=127.0.0.1 \
    WDS_SOCKET_PORT="$UI_PORT" \
    WDS_SOCKET_PATH=/ws \
    node "$ROOT/scripts/with-root-env.cjs" ./node_modules/.bin/craco start)"
  UI_PID="$ui_pid"
  local ui_pgid
  ui_pgid="$(pgid_of "$ui_pid")"
  if ! wait_ui; then
    kill_group "$api_pgid"
    kill_group "$ui_pgid"
    die "ui failed"
  fi
  write_state "$api_pid" "$api_pgid" "$ui_pid" "$ui_pgid"
  cmd_doctor
}

usage() {
  cat <<EOF
usage: $0 launch|doctor|stop

launch  build and start an isolated Dorph API ($API_URL) and UI ($UI_URL)
doctor  read-only check that this instance is the one worth driving
stop    stop the processes this script started and delete its data dir

Evidence stays in $ARTIFACTS
EOF
}

case "${1:-}" in
  launch) cmd_launch ;;
  doctor) cmd_doctor ;;
  stop) cmd_stop ;;
  *) usage; exit 2 ;;
esac
