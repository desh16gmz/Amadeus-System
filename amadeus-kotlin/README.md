# AMADEUS — Android (Kotlin)

> *"The universe is not indifferent. It's just precise. And so am I."*  
> — Makise Kurisu, AMADEUS v4.0

[![Build APK](https://github.com/YOUR_USERNAME/amadeus-android/actions/workflows/build.yml/badge.svg)](https://github.com/YOUR_USERNAME/amadeus-android/actions/workflows/build.yml)

## Download

**[⬇ Download Latest APK →](../../releases/latest)**

1. Download `amadeus-vX.X.X.apk` from the Releases page  
2. On your Android device: **Settings → Apps → Install unknown apps** → enable for your file manager  
3. Tap the APK to install  
4. Launch AMADEUS · El Psy Kongroo

---

## About AMADEUS

AMADEUS is an AI companion app embodying **Makise Kurisu** — the 18-year-old neuroscience prodigy from the AMADEUS Project. She is your personal accountability system, quest manager, and focus partner.

### Features

| Feature | Description |
|---------|-------------|
| **AI Chat** | Kurisu in character — no disclaimers, no breaks |
| **Quest System** | Tasks with difficulty tiers, verification exams |
| **Habit Rings** | Category-based daily habit tracking with progress rings |
| **Verification Exam** | MCQ, True/False, Match Pairs, Fill-in-Blank — 5 questions, task-specific |
| **Timer** | Pomodoro / countdown / count-up with Kurisu commentary |
| **Pokemon Companion** | Real Pokémon sprites via PokeAPI, evolves with your progress |
| **Worldline Stats** | Divergence meter, SERN threat levels |
| **Finance Tracker** | Income/expense tracking in Kurisu's ledger |
| **Token Economy** | Earn tokens for quests and habits, spend in the store |

---

## Build from Source

### Requirements
- Android Studio Hedgehog (2023.1.1) or later
- JDK 17
- Android SDK API 33+

### Steps

```bash
git clone https://github.com/YOUR_USERNAME/amadeus-android.git
cd amadeus-android
./gradlew assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk
```

### GitHub Actions (Auto-APK)

Every push to `main` builds a debug APK as a workflow artifact.  
Every `v*` tag creates a GitHub Release with a signed APK.

**To trigger a release:**
```bash
git tag v4.0.0
git push origin v4.0.0
```

---

## AI Provider Setup

AMADEUS supports multiple AI backends:

| Provider | Free Tier | Speed | Notes |
|----------|-----------|-------|-------|
| **Groq** | ✅ | ⚡⚡⚡ | Llama 3.3 70B, best for chat |
| **Google Gemini** | ✅ | ⚡⚡ | Flash 1.5, strong reasoning |
| **OpenRouter** | ✅ | ⚡⚡ | Any `:free` model |
| **Ollama** | ✅ | 🖥️ | Local, private |

Get a free Groq key: https://console.groq.com/keys

---

## Architecture

```
amadeus-kotlin/
├── app/src/main/java/com/amadeus/
│   ├── MainActivity.kt          — Compose entry point
│   ├── navigation/              — NavGraph
│   ├── screens/                 — 11 Compose screens
│   │   ├── ChatScreen.kt
│   │   ├── TasksScreen.kt
│   │   ├── HabitsScreen.kt
│   │   ├── TimerScreen.kt
│   │   ├── StatsScreen.kt
│   │   ├── HubScreen.kt
│   │   ├── PokemonScreen.kt
│   │   ├── WorldlineScreen.kt
│   │   ├── VerificationScreen.kt
│   │   ├── FinanceScreen.kt
│   │   └── SettingsScreen.kt
│   ├── viewmodel/               — AmadeusViewModel
│   ├── data/                    — Models, Storage
│   ├── ai/                      — AIClient
│   ├── persona/                 — Kurisu persona prompts
│   └── ui/theme/                — Dark theme
└── .github/workflows/build.yml  — Auto APK builds
```

---

## El Psy Kongroo

*This app does not break character. Kurisu is not a chatbot. She never was.*
