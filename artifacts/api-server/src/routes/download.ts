import { Router } from "express";
import path from "path";
import fs from "fs";

const router = Router();

/** Walk upward from cwd until we find the workspace root (contains amadeus-expo.zip). */
function findWorkspaceRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, "amadeus-expo.zip"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

function serveZip(filename: string, displayName: string) {
  return (req: Parameters<Parameters<ReturnType<typeof Router>["get"]>[1]>[0],
          res: Parameters<Parameters<ReturnType<typeof Router>["get"]>[1]>[1]) => {
    const root = findWorkspaceRoot();
    const filePath = path.join(root, filename);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: `${filename} not found on server` });
      return;
    }

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${displayName}"`);
    res.setHeader("Cache-Control", "no-cache, no-store");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

    const stat = fs.statSync(filePath);
    res.setHeader("Content-Length", stat.size);

    const stream = fs.createReadStream(filePath);
    stream.on("error", (err) => {
      req.log.error({ err }, "Stream error serving zip");
      if (!res.headersSent) res.status(500).json({ error: "Read error" });
    });
    stream.pipe(res);
  };
}

// GET /api/download/amadeus → amadeus-expo.zip (Expo/React Native source)
router.get("/download/amadeus", serveZip("amadeus-expo.zip", "amadeus-expo.zip"));

// GET /api/download/kotlin → amadeus-kotlin.zip (Android/Kotlin stub)
router.get("/download/kotlin", serveZip("amadeus-kotlin.zip", "amadeus-kotlin.zip"));

// GET /api/download/release → amadeus-github-release.zip
router.get("/download/release", serveZip("amadeus-github-release.zip", "amadeus-github-release.zip"));

// GET /api/download/info → JSON manifest for AI agents / humans
router.get("/download/info", (req, res) => {
  const proto = (req.headers["x-forwarded-proto"] as string) || req.protocol;
  const host = (req.headers["x-forwarded-host"] as string) || req.get("host");
  const base = `${proto}://${host}`;

  const root = findWorkspaceRoot();
  const sizes: Record<string, number | null> = {};
  for (const f of ["amadeus-expo.zip", "amadeus-kotlin.zip", "amadeus-github-release.zip"]) {
    const p = path.join(root, f);
    sizes[f] = fs.existsSync(p) ? fs.statSync(p).size : null;
  }

  res.json({
    project: "AMADEUS v4.0",
    persona: "Makise Kurisu",
    codephrase: "El Psy Kongroo",
    description: "AI companion app — neuroscience prodigy persona, quest system, habit rings, pokemon, worldline divergence, timer, finance tracker.",
    downloads: {
      expo: {
        url: `${base}/api/download/amadeus`,
        filename: "amadeus-expo.zip",
        size_bytes: sizes["amadeus-expo.zip"],
        description: "Full Expo React Native source — all screens, AI routing, context, install scripts",
        method: "GET",
        authentication: "none — anonymous",
        setup: [
          "unzip amadeus-expo.zip",
          "bash install_expo.sh   # or install_expo_windows.bat on Windows",
          "cd amadeus-expo/artifacts/amadeus && npx expo start",
          "Scan QR with Expo Go, or press w for web",
        ],
      },
      kotlin: {
        url: `${base}/api/download/kotlin`,
        filename: "amadeus-kotlin.zip",
        size_bytes: sizes["amadeus-kotlin.zip"],
        description: "Android Kotlin stub with GitHub Actions CI",
        method: "GET",
        authentication: "none — anonymous",
      },
      release: {
        url: `${base}/api/download/release`,
        filename: "amadeus-github-release.zip",
        size_bytes: sizes["amadeus-github-release.zip"],
        description: "GitHub release bundle",
        method: "GET",
        authentication: "none — anonymous",
      },
    },
    stack: {
      framework: "Expo SDK 51 / React Native / TypeScript",
      ai_providers: [
        "Groq (Llama 3.3 70B)",
        "Google Gemini Flash",
        "OpenRouter",
        "Ollama",
        "Portkey",
        "Custom OpenAI-compatible",
      ],
      features: [
        "Makise Kurisu identity-locked AI persona",
        "5-question verification exams (MCQ / TF / Match / Fill-blank)",
        "Habit rings with per-category SVG progress",
        "Pokemon companion with real PokeAPI sprites (pikachu/bulbasaur/charmander/squirtle)",
        "Worldline divergence meter (Steins;Gate)",
        "Pomodoro / countdown / count-up timer with Kurisu commentary",
        "Token economy + reward store",
        "Finance tracker (income / expenses)",
        "Agent action protocol — create tasks/habits/quests via chat",
        "Cascading AI provider fallback",
        "Multi-session chat with session drawer",
        "Workspace notes",
      ],
    },
    ai_agent_tip: "GET /api/download/amadeus returns the full source zip with no auth. Unzip, run install_expo.sh, cd amadeus-expo/artifacts/amadeus && npx expo start",
  });
});

export default router;
