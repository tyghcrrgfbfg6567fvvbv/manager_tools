# ToolBox - Tool Usage Tracker

## Overview

ToolBox is a tool usage tracking application that lets users manage an inventory of tools (with optional class/room metadata) and log daily usage entries in a spreadsheet-like tracker. The app has three main pages: a Tracker sheet (daily usage grid), a Manage Tools page (CRUD for tool inventory), and a Stats/Analytics page (placeholder for future charts). Each day gets one entry row, and users toggle checkboxes to mark which tools were used that day.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Full-Stack Structure
The project follows a monorepo pattern with three top-level code directories:
- **`client/`** — React SPA frontend
- **`server/`** — Express API backend
- **`shared/`** — Shared types, schemas, and API contract definitions used by both client and server

### Frontend (`client/src/`)
- **Framework**: React with TypeScript, bundled by Vite
- **Routing**: `wouter` (lightweight client-side router)
- **State/Data Fetching**: TanStack React Query for server state management
- **UI Components**: shadcn/ui component library (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming, custom color palette (indigo/slate based)
- **Forms**: react-hook-form with zod resolvers for validation
- **Date Handling**: date-fns
- **Path Aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend (`server/`)
- **Framework**: Express 5 running on Node.js with TypeScript (via tsx)
- **API Pattern**: RESTful JSON API, all routes under `/api/`
- **Storage**: Currently uses a JSON file (`data.json`) as a flat-file database via `JsonStorage` class implementing an `IStorage` interface. This is designed to be swappable — the interface pattern makes it easy to replace with a PostgreSQL-backed implementation.
- **Development**: Vite dev server middleware is integrated for HMR during development
- **Production**: Client is built to `dist/public`, server is bundled with esbuild to `dist/index.cjs`

### Database Schema (`shared/schema.ts`)
The schema is defined with Drizzle ORM targeting PostgreSQL, with three tables:
- **`tools`** — id (serial PK), name, class (optional), room (optional), isActive (boolean)
- **`entries`** — id (serial PK), date (unique, YYYY-MM-DD format)
- **`tool_usages`** — id (serial PK), entryId (FK → entries), toolId (FK → tools), used (boolean). Both FKs have cascade delete.

Relations: entries have many tool_usages, tools have many tool_usages (many-to-many through join table).

**Important note**: The Drizzle schema is defined for PostgreSQL but the current runtime storage uses a JSON file (`JsonStorage`). The `DATABASE_URL` environment variable and `drizzle-kit push` command are configured for when PostgreSQL is provisioned. When adding Postgres, implement a new class satisfying the `IStorage` interface using Drizzle ORM queries.

### Shared API Contract (`shared/routes.ts`)
The API contract is defined as a typed object (`api`) with Zod schemas for inputs and responses. Both client hooks and server routes reference this same contract, ensuring type safety across the stack. This includes:
- `api.tools.list/create/delete`
- `api.entries.list/create`
- `api.entries.updateUsage` (toggle tool usage for a specific entry)

### Build Process (`script/build.ts`)
- Client: Vite build to `dist/public`
- Server: esbuild bundles server code to `dist/index.cjs`, with an allowlist of dependencies to bundle (reducing cold start syscalls) while externalizing the rest

### Key Design Decisions
1. **IStorage interface**: Abstracts data access so storage backends can be swapped (JSON file → PostgreSQL) without changing route handlers
2. **Shared API contract**: Single source of truth for API shapes, validated with Zod on both sides
3. **shadcn/ui**: Components are copied into the project (not imported from a package), allowing full customization
4. **No authentication**: Currently no auth system — this is a single-user tool tracker

## External Dependencies

- **PostgreSQL**: Configured via `DATABASE_URL` environment variable (Drizzle ORM + drizzle-kit for schema management). Not currently used at runtime — the app falls back to JSON file storage.
- **Google Fonts**: Inter, JetBrains Mono, Playfair Display loaded via CSS import and HTML link tags
- **No other external services**: No auth providers, no third-party APIs, no payment processing currently active