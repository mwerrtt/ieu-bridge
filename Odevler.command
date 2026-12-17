#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "Node.js 24 veya üstü gerekli."
  exit 1
fi
if [[ ! -d node_modules/@modelcontextprotocol/sdk || ! -d node_modules/playwright-core ]]; then
  npm ci --omit=dev --ignore-scripts --no-audit --no-fund || exit 1
fi
exec node app.ts start
