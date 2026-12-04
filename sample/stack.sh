#!/usr/bin/env bash
# Builds and serves the app as upstream's CI does (yarn build:ci, then yarn start:ci),
# or stops it. Usage: sample/stack.sh start | stop | restart
# The server log goes to .sample/server.log (git-ignored).
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .sample

stop() {
  for port in 3000 3001; do
    pids=$(lsof -ti "tcp:$port" || true)
    if [ -n "$pids" ]; then kill $pids 2>/dev/null || true; fi
  done
  for _ in $(seq 1 20); do
    if ! lsof -ti tcp:3000 >/dev/null && ! lsof -ti tcp:3001 >/dev/null; then return 0; fi
    sleep 0.5
  done
  echo "stack.sh: ports 3000/3001 still in use" >&2
  return 1
}

start() {
  yarn build:ci > .sample/build.log 2>&1
  nohup yarn start:ci > .sample/server.log 2>&1 &
  npx wait-on --timeout 120000 http://localhost:3000 http://localhost:3001/testData/users
}

case "${1:-}" in
  start) start ;;
  stop) stop ;;
  restart) stop && start ;;
  *) echo "usage: sample/stack.sh start|stop|restart" >&2; exit 2 ;;
esac
