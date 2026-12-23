#!/usr/bin/env bash
set -euo pipefail

npm run compile
npm run build
npm run build:firefox
npm run build:edge
npm run zip
npm run zip:firefox
npm run zip:edge
echo "All browser builds and ZIP packages generated in .output/"
