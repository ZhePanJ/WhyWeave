#!/usr/bin/env bash
# 创建时间：2026-12-16
# 创建者：pj
# 作用：macOS/Linux 下调用 scripts/package-platform.js 执行打包并原样转发参数。

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "未找到 Node.js，请先安装 Node.js。" >&2
  exit 1
fi

exec node "${SCRIPT_DIR}/scripts/package-platform.js" "$@"
