#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
npm ci --prefix cloud --ignore-scripts --omit=dev
stage=$(mktemp -d)
mkdir -p "$stage"/{cloud,src,node_modules/@cedar-policy/cedar-wasm}
cp -R dist "$stage/"
cp game.js rules.cedar package.json "$stage/"
cp src/constellations.js "$stage/src/"
cp -R cloud/{handler.js,package.json,node_modules} "$stage/cloud/"
cp -R node_modules/@cedar-policy/cedar-wasm/{nodejs,package.json} "$stage/node_modules/@cedar-policy/cedar-wasm/"
out="$PWD/.build"
mkdir -p "$out"
(cd "$stage"; zip -q -r "$stage.zip" .)
mv "$stage.zip" "$out/game.zip"
cp cloud/{stack.yaml,deploy.sh} "$out/"
(cd "$out"; zip -q aws-release.zip game.zip stack.yaml deploy.sh)
echo "Deployment archive: $out/aws-release.zip"
