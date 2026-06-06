---
name: AMADEUS web conventions
description: Key decisions made when porting the AMADEUS Expo app to a React+Vite web app.
---

# AMADEUS Web Conventions

**Why:** Porting from Expo required several non-obvious adaptations.

## Router
- Use `wouter` (already in catalog/package.json). Do NOT add react-router-dom.
- `<Router base={BASE}>` where BASE = `import.meta.env.BASE_URL` with trailing slash stripped.
- NavLink equivalent: use `useLocation()` hook from wouter and compute `isActive` manually.

## Storage
- `AsyncStorage` → `localStorage` with sync wrappers in `src/lib/storage.ts`.

## AI Streaming
- `expo/fetch` → native browser `fetch` (works identically).
- All providers (Groq, Gemini, OpenRouter, Portkey, Ollama, Custom) stream via SSE in `src/lib/ai/router.ts`.

## Actions
- `buildMessageUrl` must be exported from `src/lib/actions.ts` for ActionCard.tsx to import.
- Internal actions auto-execute via useEffect on chat changes.
- External actions (send_message, open_url) show confirmation buttons.

## CSS / Theme
- Pure CSS variables + Tailwind v4. No shadcn components needed.
- Custom classes: `.bubble-user`, `.bubble-kurisu`, `.bubble-system`, `.nav-active`, `.divergence-bar`, `.scanlines`.

## Zip / Launch
- `amadeus-web.zip` (145KB) created with Python zipfile module (zip command not available in Nix).
- `launch_amadeus_web.sh` and `launch_amadeus_web.bat` in workspace root.
- Local launch: `PORT=5173 BASE_PATH=/ pnpm run dev` inside `artifacts/amadeus-web/`.
