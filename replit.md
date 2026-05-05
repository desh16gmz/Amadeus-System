# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## AMADEUS Round Notes

- Multi-session chat: `lib/types.ts ChatSession`, persisted at `KEY.sessions`/`KEY.currentSession`. Drawer in `app/(tabs)/index.tsx` (create/switch/rename/delete/clear). Auto-titles from first user message.
- Markdown streaming bubbles via `components/MarkdownText.tsx` (zero-dep RN renderer for headings/bold/italic/code/lists/blockquotes/links).
- Agent action protocol: model emits ```action {json}``` blocks. `lib/actions.ts parseActions()` strips fences; `AmadeusContext` auto-executes internal actions (create_task/quest/habit/expense/income); external actions (send_message/open_url) render via `components/ActionCard.tsx` with WhatsApp/SMS/Email/Share/Copy via `expo-linking` + `expo-clipboard`.
- Persona (`constants/persona.ts`) updated with INTERROGATION FIRST + AGENT ACTIONS protocol + supported schemas.

## AMADEUS v3.0 Features

### Rich Verification Exam (`app/verification-exam.tsx`)
- 6 question types: MCQ, fill-blank, match-pairs, order-sequence, true-false-fire, custom-answer (AI-graded)
- `lib/verification.ts`: scoring logic per type, `parseRichVerificationJSON`, `scoreQuestion`, `verdictMessage`
- Flow: tasks.tsx `handleVerify` → `beginRichVerification(taskId)` → AI generates JSON exam → navigate to `/verification-exam` → answers scored → worldline shift on pass
- Prompts: `VERIFICATION_RICH_PROMPT`, `CUSTOM_ANSWER_JUDGE` in `constants/persona.ts`

### Pokemon Companion (`app/pokemon.tsx`, `lib/pokemon.ts`)
- Species: pikachu/bulbasaur/charmander/squirtle; emoji-based art, 3 evolution stages
- Stats: hunger, affection, energy, XP, level; mood computed from stats
- Functions: `feedPokemon`, `petPokemon`, `unlockPokemon`, `addPokemonXP`; 10-min decay timer in context
- Gains XP on task completion; unlocked via context or debug button on screen

### Worldline Divergence (`app/worldline.tsx`, `lib/worldline.ts`)
- Divergence meter: default 0.337187 (α), target 1.048596 (Steins;Gate)
- Label computed by `labelFromDivergence`; milestones trigger SERN system messages
- Shifts on task pass/fail; `rankFromDifficulty` + `divergenceShiftForRank` compute amount

### Ring Clock Habits (`app/(tabs)/timeline.tsx`)
- 5-ring SVG clock: sleep/work/health/personal/custom; radii 58–138, width 16, cx/cy=170
- Animated arcs per category; `todayKey()` from `lib/economy` for completion tracking

### Skill Hologram + Stats (`app/(tabs)/stats.tsx`)
- Radial hologram SVG for skill ranks; worldline divergence widget; economy overview

### Hub (`app/(tabs)/hub.tsx`)
- Worldline + Pokemon widgets; SERN mode toggle; module navigation links

### Workspace Notes
- `WorkspaceNote` type; `addNote/editNote/deleteNote` in context; persisted at `KEY.notes`

### Persistence keys added
- `amadeus.pokemon.v1`, `amadeus.worldline.v1`, `amadeus.notes.v1`
