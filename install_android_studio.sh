#!/usr/bin/env bash
# ============================================================
# AMADEUS Kotlin Install Script — macOS / Linux
# Sets up Android Studio, JDK, and builds the APK
# ============================================================
set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}"
echo "╔══════════════════════════════════════╗"
echo "║   AMADEUS Kotlin Setup               ║"
echo "║   Android Studio + JDK 17            ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"

OS="$(uname -s)"

# --- JDK 17 ---
if java -version 2>&1 | grep -q "17\|21"; then
  echo -e "${GREEN}✓ JDK 17+ detected${NC}"
else
  echo -e "${YELLOW}Installing JDK 17...${NC}"
  if [[ "$OS" == "Darwin" ]]; then
    if command -v brew &>/dev/null; then
      brew install --cask temurin@17
    else
      echo -e "${RED}Homebrew not found. Install from https://brew.sh then re-run.${NC}"
      exit 1
    fi
  else
    sudo apt-get update -y
    sudo apt-get install -y openjdk-17-jdk
  fi
fi

# --- Android Studio (macOS only via brew cask) ---
if [[ "$OS" == "Darwin" ]]; then
  if [ ! -d "/Applications/Android Studio.app" ]; then
    echo -e "${YELLOW}Installing Android Studio via Homebrew Cask...${NC}"
    brew install --cask android-studio
  else
    echo -e "${GREEN}✓ Android Studio found${NC}"
  fi
elif [[ "$OS" == "Linux" ]]; then
  echo -e "${YELLOW}Linux: Download Android Studio from:${NC}"
  echo "  https://developer.android.com/studio"
  echo "Then install and set ANDROID_HOME in your shell profile."
fi

# --- Android SDK environment ---
if [[ "$OS" == "Darwin" ]]; then
  export ANDROID_HOME="$HOME/Library/Android/sdk"
elif [[ "$OS" == "Linux" ]]; then
  export ANDROID_HOME="$HOME/Android/Sdk"
fi
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/tools:$PATH"

echo "  ANDROID_HOME=$ANDROID_HOME"
grep -qxF "export ANDROID_HOME=$ANDROID_HOME" ~/.zshrc 2>/dev/null || echo "export ANDROID_HOME=$ANDROID_HOME" >> ~/.zshrc
grep -qxF 'export PATH="$ANDROID_HOME/platform-tools:$PATH"' ~/.zshrc 2>/dev/null || echo 'export PATH="$ANDROID_HOME/platform-tools:$PATH"' >> ~/.zshrc

# --- Build APK ---
if [ -d "amadeus-kotlin" ]; then
  echo -e "${CYAN}Building debug APK...${NC}"
  cd amadeus-kotlin
  chmod +x gradlew
  ./gradlew assembleDebug
  APK_PATH="app/build/outputs/apk/debug/app-debug.apk"
  if [ -f "$APK_PATH" ]; then
    echo -e "${GREEN}✓ APK built: amadeus-kotlin/$APK_PATH${NC}"
    echo ""
    echo "Install on device:"
    echo "  adb install $APK_PATH"
  fi
  cd ..
else
  echo -e "${YELLOW}amadeus-kotlin/ directory not found. Unzip amadeus-kotlin.zip first.${NC}"
fi

echo -e "${GREEN}"
echo "╔══════════════════════════════════════╗"
echo "║   Done! Open Android Studio and     ║"
echo "║   import amadeus-kotlin/ project.   ║"
echo "╚══════════════════════════════════════╝"
echo -e "${NC}"
echo -e "${CYAN}El Psy Kongroo.${NC}"
