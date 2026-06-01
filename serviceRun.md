# KubeTune — Development Server Run Guide

## Overview

KubeTune is a Kubernetes Design Lab & FinOps Simulator. It's a **Turborepo + pnpm** monorepo with:

| Package | Description |
|---|---|
| `apps/web` | TanStack Start web app (React 19, Vite, Tailwind v4) — **this is the main dev server** |
| `apps/cli` | CLI tool (`kubetune validate`) for CI/CD |
| `packages/core` | YAML parser, dependency graph, validation engine, blast radius |
| `packages/cost-engine` | Cloud cost estimation (AWS/GCP/Azure) |
| `packages/hpa-simulator` | HPA scaling simulation |

---

## Quick Start (minimum to run the web app)

```bash
# 1. Install dependencies (if not already done)
pnpm install

# 2. Build the workspace packages (core, cost-engine, hpa-simulator)
pnpm build --filter=@kubetune/core --filter=@kubetune/cost-engine --filter=@kubetune/hpa-simulator

# 3. Start everything in dev mode (packages in watch mode + web server)
pnpm dev
```

> ✅ The web app's **playground** (`/` route — YAML editor, graph, validation, cost estimator, HPA simulator) works **without any backend** — no PostgreSQL, no auth required.
>
> Monaco Editor loads from a CDN, so an internet connection is needed on first load.
>
> 💡 **`pnpm dev` runs turbo dev**, which starts all packages in watch mode + the web dev server in parallel. The web app opens at **http://localhost:3000**.

---

## Step-by-Step: Full Setup

### 1. Prerequisites

| Tool | Version | Check |
|---|---|---|
| **Node.js** | >= 20 | `node --version` |
| **pnpm** | >= 9 | `pnpm --version` |
| **PostgreSQL** | >= 14 | `psql --version` (only needed for auth/workspaces) |
| **Helm** | >= 3 | `helm version` (only needed for Helm renderer) |
| **kubectl** | >= 1.28 | `kubectl version --client` (only needed for Kustomize renderer) |

Current environment: **Node v22.12.0** · **pnpm 9.15.9** · **npm 10.9.0**

### 2. Install Dependencies

```bash
pnpm install
```

`pnpm-lock.yaml` already exists at the project root, so this will do a frozen install.

### 3. Build Workspace Packages

The packages need to be built before the web app can import them:

```bash
# Build all packages
pnpm build --filter=@kubetune/core --filter=@kubetune/cost-engine --filter=@kubetune/hpa-simulator

# Or build everything (including CLI, web app)
pnpm build
```

### 4. Set Up Environment Variables (optional — for auth/workspaces)

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
# ── Database (required for auth/workspaces) ──────────────────────────────────
DATABASE_URL="postgresql://user:password@localhost:5432/kubetune"

# ── Better Auth (required for auth/workspaces) ────────────────────────────────
BETTER_AUTH_SECRET="<run: openssl rand -base64 32>"
BETTER_AUTH_URL="http://localhost:3000"
GITHUB_CLIENT_ID="<your-github-oauth-app-client-id>"
GITHUB_CLIENT_SECRET="<your-github-oauth-app-client-secret>"
```

> **Without env vars:** The playground (`/`) still works fine — only `/workspace/*` routes and sign-in require PostgreSQL + GitHub OAuth.

### 5. Set Up PostgreSQL Database (optional — for auth/workspaces)

```bash
# Create the database
createdb kubetune

# Run Prisma migrations
cd apps/web
npx prisma migrate dev --name init
cd ../..
```

### 6. Start the Dev Server

#### Option A: From root (runs all workspaces in dev mode)

```bash
pnpm dev
```

This runs `turbo dev`, which starts all packages in watch mode simultaneously. The web app opens at **http://localhost:3000**.

#### Option B: Web app only (faster)

```bash
cd apps/web && pnpm dev
```

The dev server starts at **http://localhost:3000** with hot module replacement.

---

## Run Tests

```bash
# All packages
pnpm test

# Individual packages
pnpm --filter @kubetune/core test
pnpm --filter @kubetune/cost-engine test
pnpm --filter @kubetune/hpa-simulator test
```

---

## Type Check

```bash
pnpm typecheck
```

---

## Run the CLI

After building the packages:

```bash
cd apps/cli && pnpm build
node dist/index.js validate "k8s/**/*.yaml"
```

Or directly without building:

```bash
cd apps/cli && npx tsx src/index.ts validate "k8s/**/*.yaml"
```

---

## Build for Production

```bash
pnpm build
```

The web app's production output goes to `apps/web/.output/`.

---

## Project Architecture (Key Files)

```
kubetune/
├── apps/
│   ├── web/                         ← TanStack Start app (React 19)
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   │   ├── __root.tsx       ← Root layout (dark theme)
│   │   │   │   ├── index.tsx        ← / Playground (main page, no auth required)
│   │   │   │   ├── workspace/$slug  ← Saved workspaces (requires auth)
│   │   │   │   └── api/auth.$       ← Better Auth API endpoints
│   │   │   ├── components/
│   │   │   │   ├── editor/          ← Monaco YAML editor
│   │   │   │   ├── graph/           ← React Flow dependency graph
│   │   │   │   ├── validation/      ← Validation results panel
│   │   │   │   ├── finops/          ← Cost slider UI
│   │   │   │   ├── simulator/       ← HPA simulator chart
│   │   │   │   └── helm/            ← Helm renderer UI
│   │   │   ├── server/              ← Server-only code (auth, db, helm fn)
│   │   │   └── store/               ← Zustand store
│   │   └── prisma/schema.prisma     ← PostgreSQL schema
│   └── cli/                         ← CLI tool
├── packages/
│   ├── core/                        ← Parser, graph, validation, blast radius
│   ├── cost-engine/                 ← Pricing logic
│   └── hpa-simulator/              ← Scaling simulation
└── data/pricing/                    ← AWS, GCP, Azure JSON pricing files
```

---

## Common Issues & Fixes

| Issue | Fix |
|---|---|
| `Cannot find module '@kubetune/core'` | Run `pnpm build --filter=@kubetune/core` first |
| Port 3000 already in use | Kill existing process or change port in `apps/web/vite.config.ts` |
| Monaco Editor not loading | Internet required — Monaco loads from CDN |
| `prisma: command not found` | Run `cd apps/web && npx prisma` instead |
| PostgreSQL connection refused | Ensure PostgreSQL is running: `pg_isready` |
| `pnpm: command not found` | Install pnpm: `npm install -g pnpm` |
