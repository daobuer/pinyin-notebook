#!/bin/bash
set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd -P)"
PORT="${DEPLOY_RUN_PORT:-5000}"

cd "${PROJECT_ROOT}"
exec pnpm vite --host 0.0.0.0 --port "${PORT}"
