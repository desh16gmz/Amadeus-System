#!/usr/bin/env bash
set -e

# AMADEUS Web — Local Launch Script
# Requirements: Node.js 18+, pnpm (npm install -g pnpm)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WEB_DIR="$SCRIPT_DIR/artifacts/amadeus-web"

echo "================================================"
echo "  AMADEUS Web — Starting local dev server"
echo "  El Psy Kongroo."
echo "================================================"

if ! command -v node &> /dev/null; then
  echo "ERROR: Node.js not found. Install from https://nodejs.org"
  exit 1
fi

if ! command -v pnpm &> /dev/null; then
  echo "pnpm not found, installing..."
  npm install -g pnpm
fi

echo "Installing dependencies..."
cd "$SCRIPT_DIR"
pnpm install

echo "Starting AMADEUS Web on port 5173..."
cd "$WEB_DIR"
PORT=5173 BASE_PATH=/ pnpm run dev
