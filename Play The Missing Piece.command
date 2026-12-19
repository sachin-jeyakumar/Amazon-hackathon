#!/bin/zsh
set -e
cd "${0:A:h}"
if ! command -v npm >/dev/null && [[ -s "$HOME/.nvm/nvm.sh" ]]; then
  source "$HOME/.nvm/nvm.sh"
fi
if curl -fsS http://127.0.0.1:4173/ 2>/dev/null | grep -q "The Missing Piece"; then
  open http://127.0.0.1:4173/
  exit
fi
[[ -d node_modules ]] || npm ci
npm run build
(sleep 2; open http://127.0.0.1:4173/) &
npm start
