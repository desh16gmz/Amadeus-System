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
