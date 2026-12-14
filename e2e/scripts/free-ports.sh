#!/usr/bin/env bash
# Stops whatever is listening on the ports the E2E servers need (usually your dev servers),
# so Playwright can start fresh ones against the local Supabase.
set -euo pipefail

PORTS=(3000 5173)

for port in "${PORTS[@]}"; do
  pids=$(lsof -ti "tcp:$port" -sTCP:LISTEN || true)
  if [ -n "$pids" ]; then
    echo "Stopping process(es) on port $port: $pids"
    kill $pids
  fi
done

# Wait up to 10s for the ports to be released; force-kill anything still holding on.
for port in "${PORTS[@]}"; do
  for _ in $(seq 1 20); do
    lsof -ti "tcp:$port" -sTCP:LISTEN >/dev/null || break
    sleep 0.5
  done
  pids=$(lsof -ti "tcp:$port" -sTCP:LISTEN || true)
  if [ -n "$pids" ]; then
    echo "Force-stopping process(es) on port $port: $pids"
    kill -9 $pids
  fi
done
