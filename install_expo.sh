#!/usr/bin/env bash
# ============================================================
# AMADEUS Expo Install Script — macOS / Linux
# Installs Node.js, pnpm, Expo CLI, and launches the app
# ============================================================
set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}"
echo "╔══════════════════════════════════════╗"
echo "║   AMADEUS — El Psy Kongroo          ║"
echo "║   Expo Setup Script                  ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

# --- Node.js ---
if ! command -v node &>/dev/null; then
  echo -e "${YELLOW}Node.js not found. Installing via nvm...${NC}"
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
  export NVM_DIR="$HOME/.nvm"
  # shellcheck disable=SC1091
  [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
  nvm install --lts
  nvm use --lts
else
  echo -e "${GREEN}✓ Node.js $(node -v) found${NC}"
fi

# --- pnpm ---
if ! command -v pnpm &>/dev/null; then
  echo -e "${YELLOW}Installing pnpm...${NC}"
  npm install -g pnpm@latest
else
  echo -e "${GREEN}✓ pnpm $(pnpm -v) found${NC}"
fi

# --- Expo CLI ---
if ! command -v expo &>/dev/null; then
  echo -e "${YELLOW}Installing Expo CLI...${NC}"
  pnpm add -g expo-cli @expo/cli
else
  echo -e "${GREEN}✓ Expo CLI found${NC}"
fi

# --- Install deps ---
echo -e "${CYAN}Installing workspace dependencies...${NC}"
pnpm install

# --- EAS CLI (optional, for building APKs) ---
if ! command -v eas &>/dev/null; then
  echo -e "${YELLOW}Installing EAS CLI (optional, for APK builds)...${NC}"
  pnpm add -g eas-cli || true
fi

echo -e "${GREEN}"
echo "╔══════════════════════════════════════╗"
echo "║   Setup complete!                    ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"
echo "Run the app:"
echo "  pnpm --filter @workspace/amadeus run dev"
echo ""
echo "Or open in Expo Go (scan QR code):"
echo "  cd artifacts/amadeus && npx expo start"
echo ""
echo -e "${CYAN}El Psy Kongroo.${NC}"
