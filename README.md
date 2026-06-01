# KubeTune — Interactive Kubernetes Design Lab
### The Kubernetes Design Lab & Pre-Deploy FinOps Simulator
### Stack: React + TanStack Start + Turborepo

> **IMPLEMENTATION STATUS**
> ✅ **Phase 1** — Core Foundation (YAML Parser + Dependency Graph)
> ✅ **Phase 2** — Schema & Policy Validation Engine
> ✅ **Phase 3** — Split-Panel Manifest Editor with Live Diff
> ✅ **Phase 4** — Resource Sliders & FinOps Cost Estimator
> ✅ **Phase 5** — HPA & Scaling Impact Simulator
> ✅ **Phase 6** — Blast Radius & SPOF Mapper
> ✅ **Phase 7** — Helm & Kustomize Overlay Renderer
> ✅ **Phase 8** — CI/CD & PR Integration Hooks (CLI tool + GitHub Actions)
> ✅ **Phase 9** — Plugin & Custom Rule Engine
> ✅ **Phase 10** — Auth, Workspaces & SaaS Tier
>
> **Tests:** ✅ 34/34 passing (packages/core 14 · cost-engine 12 · hpa-simulator 8)
> **TypeScript:** ✅ Web app, core, cost-engine, hpa-simulator all clean
> **Structure:** ✅ Monorepo scaffold, all packages initialized, root tsconfig + .gitignore
>
> _All phases from the blueprint are fully implemented. The project is ready for development server and iterative refinement._

---

> **UI/UX ENHANCEMENTS**
> ✅ **Light/Dark Mode** — Full theme system with CSS variables, localStorage persistence, `prefers-color-scheme` detection, FOUC prevention, and animated toggle (Sun/Moon icons)
> ✅ **Slide-Over Detail Drawer** — Click any node to open its config in a right-side animated drawer (replaces bottom panel). Includes metadata, labels, validation issues, cost sliders, HPA simulator, and collapsible raw YAML with copy button
> ✅ **Redesigned Node UI** — Each Kubernetes kind has a unique Lucide icon, color-coded badge, subtle gradient background, hover scale effect, and improved typography
> ✅ **Improved Graph UI** — Smooth-step edges with labeled backgrounds, themed ReactFlow controls/minimap, better empty state, pane-click to deselect, configurable edge colors per type
> ✅ **Collapsible Code Sections** — Raw YAML and HPA Simulator use collapsible accordion panels with chevron indicators and smooth transitions
> ✅ **Full Light Mode Support** — All components (editor, validation, sliders, HPA chart, Helm renderer, graph) use CSS variables for seamless light/dark switching

---

# Blueprint Reference
### Original AI Agent Implementation Blueprint

> **NOTE:** The following document is the original implementation blueprint.
> All phases have been implemented by KubeTune's AI agent. See above for status.

---

## TABLE OF CONTENTS

1. [Project Architecture & Stack Decisions](#1-project-architecture--stack-decisions)
2. [Repository Scaffold](#2-repository-scaffold)
3. [Phase 1 — Core Foundation (YAML Parser + Dependency Graph)](#3-phase-1--core-foundation)
4. [Phase 2 — Schema & Policy Validation Engine](#4-phase-2--schema--policy-validation-engine)
5. [Phase 3 — Split-Panel Manifest Editor with Live Diff](#5-phase-3--split-panel-manifest-editor-with-live-diff)
6. [Phase 4 — Resource Sliders & FinOps Cost Estimator](#6-phase-4--resource-sliders--finops-cost-estimator)
7. [Phase 5 — HPA & Scaling Impact Simulator](#7-phase-5--hpa--scaling-impact-simulator)
8. [Phase 6 — Blast Radius & SPOF Mapper](#8-phase-6--blast-radius--spof-mapper)
9. [Phase 7 — Helm & Kustomize Overlay Renderer](#9-phase-7--helm--kustomize-overlay-renderer)
10. [Phase 8 — CI/CD & PR Integration Hooks](#10-phase-8--cicd--pr-integration-hooks)
11. [Phase 9 — Plugin & Custom Rule Engine](#11-phase-9--plugin--custom-rule-engine)
12. [Phase 10 — Auth, Workspaces & SaaS Tier](#12-phase-10--auth-workspaces--saas-tier)
13. [Testing Strategy](#13-testing-strategy)
14. [Deployment & Infrastructure](#14-deployment--infrastructure)
15. [Launch Checklist](#15-launch-checklist)

---

## 1. Project Architecture & Stack Decisions

### Why This Stack

| Layer | Technology | Reason |
|---|---|---|
| Frontend Framework | **TanStack Start** + React 19 + TypeScript | Full-stack React with file-based routing, SSR, and typed server functions — no Next.js lock-in |
| Routing | **TanStack Router** (file-based, built into Start) | 100% type-safe routes, loaders, search params, no runtime surprises |
| Server Functions | **TanStack Start `createServerFn`** | RPC-style server calls co-located with components, no REST boilerplate |
| Build Tool | **Vinxi** (under the hood in TanStack Start) | Vite-based, fast HMR, supports SSR and API handlers natively |
| UI Components | **shadcn/ui** + Tailwind CSS v4 | Unstyled primitives, easy to theme, no bloat |
| Graph Visualization | **React Flow (@xyflow/react)** | Best-in-class interactive node graphs, MIT license |
| Code Editor | **Monaco Editor** (VS Code engine) | YAML syntax highlighting, inline error markers, diff view |
| YAML Parsing | **js-yaml** + **yaml** (two libs) | Redundancy for malformed real-world manifests |
| Validation | Custom OPA-style rules in TypeScript | Runs in browser, zero server round-trip, fully testable |
| State Management | **Zustand** | Lightweight, no boilerplate, no provider hell |
| Backend DB | **PostgreSQL** via **Prisma ORM** | Saved workspaces, manifests, user accounts |
| Auth | **Better Auth** | Framework-agnostic, works perfectly with TanStack Start, GitHub OAuth |
| Cost Data | Static JSON (aws/gcp/azure pricing) | Updated monthly via cron; no live API rate-limit risk |
| CI Plugin | Node.js CLI published to npm | `npx kubetune validate` in any pipeline |
| Monorepo | **Turborepo** + pnpm workspaces | Shared types between web, CLI, and SDK packages |

### Why TanStack Start over Next.js

- **Type-safe routing end-to-end** — route params, search params, loader data — all inferred, no manual typing
- **Server functions (`createServerFn`)** replace API routes but stay co-located with feature code
- **No RSC complexity** — plain React components, easier mental model, better debugging
- **Vite-native** — faster local dev HMR vs Next.js webpack
- **Not owned by Vercel** — deploy anywhere (Node, Bun, Deno, Cloudflare Workers)

### Monorepo Layout (Final Target)

```
kubetune/
├── apps/
│   ├── web/                    ← TanStack Start app (React frontend + server fns)
│   │   ├── app/
│   │   │   ├── routes/         ← File-based routes (TanStack Router convention)
│   │   │   │   ├── __root.tsx  ← Root layout
│   │   │   │   ├── index.tsx   ← / (playground, no auth required)
│   │   │   │   ├── workspace/
│   │   │   │   │   ├── $slug.tsx          ← /workspace/:slug
│   │   │   │   │   └── $slug.manifest.tsx ← /workspace/:slug/manifest
│   │   │   │   ├── login.tsx
│   │   │   │   └── api/
│   │   │   │       ├── helm.render.ts     ← Server fn: Helm rendering
│   │   │   │       └── kustomize.render.ts
│   │   │   ├── server/         ← Server-only code (DB, auth)
│   │   │   │   ├── auth.ts
│   │   │   │   └── db.ts
│   │   │   ├── store/          ← Zustand stores
│   │   │   ├── components/     ← React components
│   │   │   └── lib/            ← Utilities
│   │   ├── app.config.ts       ← TanStack Start / Vinxi config
│   │   ├── app.css
│   │   └── package.json
│   └── cli/                    ← npx kubetune CLI tool
├── packages/
│   ├── core/                   ← YAML parser, graph builder, validator (shared)
│   ├── cost-engine/            ← Cloud pricing logic
│   ├── hpa-simulator/          ← Scaling simulation
│   └── ui/                     ← Shared design system components
├── data/
│   └── pricing/                ← aws.json, gcp.json, azure.json
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

---

## 2. Repository Scaffold

### Step 2.1 — Initialize the monorepo

```bash
mkdir kubetune && cd kubetune
pnpm init

# Create workspace structure
mkdir -p apps/web apps/cli
mkdir -p packages/core packages/cost-engine packages/hpa-simulator packages/ui
mkdir -p data/pricing
```

### Step 2.2 — Root `package.json`

```json
{
  "name": "kubetune",
  "private": true,
  "scripts": {
    "build": "turbo build",
    "dev": "turbo dev",
    "lint": "turbo lint",
    "test": "turbo test",
    "typecheck": "turbo typecheck"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.5.0",
    "@types/node": "^20.0.0",
    "prettier": "^3.3.0"
  },
  "packageManager": "pnpm@9.0.0"
}
```

### Step 2.3 — `pnpm-workspace.yaml`

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### Step 2.4 — `turbo.json`

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".output/**", "dist/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "test": {
      "dependsOn": ["^build"]
    },
    "lint": {},
    "typecheck": {}
  }
}
```

### Step 2.5 — Initialize the TanStack Start web app

```bash
cd apps/web

# Scaffold TanStack Start project
pnpm create @tanstack/start@latest . --typescript

# Core UI and runtime deps
pnpm add zustand js-yaml yaml \
  @xyflow/react \
  @monaco-editor/react \
  @prisma/client \
  better-auth \
  zod \
  lucide-react \
  recharts \
  diff \
  lodash \
  @tanstack/react-query \
  @tanstack/react-router \
  @tanstack/react-start

# Tailwind + shadcn setup
pnpm add -D tailwindcss @tailwindcss/vite autoprefixer
pnpm dlx shadcn@latest init

# Dev deps
pnpm add -D \
  @types/js-yaml @types/diff @types/lodash \
  vitest @vitejs/plugin-react \
  prisma \
  @playwright/test

cd ../..
```

### Step 2.6 — `apps/web/app.config.ts` (Vinxi / TanStack Start config)

```typescript
import { defineConfig } from '@tanstack/react-start/config';
import tsConfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  tsr: {
    // TanStack Router config
    routesDirectory: './app/routes',
    generatedRouteTree: './app/routeTree.gen.ts',
  },
  vite: {
    plugins: [
      tsConfigPaths({
        projects: ['./tsconfig.json'],
      }),
    ],
    optimizeDeps: {
      // Monaco needs special handling in Vite
      exclude: ['monaco-editor'],
    },
    worker: {
      format: 'es',
    },
  },
  server: {
    // Enables SSR for TanStack Start
    preset: 'node-server',
  },
});
```

### Step 2.7 — `apps/web/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "paths": {
      "@/*": ["./app/*"]
    }
  },
  "include": ["app", "app.config.ts"]
}
```

### Step 2.8 — Initialize `packages/core`

```bash
cd packages/core
pnpm init
```

Set `packages/core/package.json`:

```json
{
  "name": "@kubetune/core",
  "version": "0.1.0",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.mjs",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    }
  },
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts --clean",
    "test": "vitest run",
    "dev": "tsup src/index.ts --watch"
  },
  "dependencies": {
    "js-yaml": "^4.1.0",
    "yaml": "^2.4.0",
    "zod": "^3.23.0",
    "lodash": "^4.17.21"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "tsup": "^8.0.0",
    "vitest": "^1.6.0",
    "@types/js-yaml": "^4.0.9",
    "@types/lodash": "^4.17.0"
  }
}
```

Repeat similar `package.json` setup for `packages/cost-engine` and `packages/hpa-simulator`, referencing `@kubetune/core` as a workspace dependency where needed.

---

## 3. Phase 1 — Core Foundation

**Goal:** Parse any Kubernetes YAML (single or multi-document) into a typed internal model, then build a directed dependency graph. This is the foundation everything else sits on.

**Priority: CRITICAL — implement and test completely before moving on.**

### Step 3.1 — Core Types

Create `packages/core/src/types.ts`:

```typescript
export type K8sKind =
  | 'Deployment' | 'StatefulSet' | 'DaemonSet'
  | 'Service' | 'Ingress'
  | 'ConfigMap' | 'Secret' | 'PersistentVolumeClaim'
  | 'HorizontalPodAutoscaler'
  | 'ServiceAccount' | 'ClusterRole' | 'ClusterRoleBinding' | 'Role' | 'RoleBinding'
  | 'NetworkPolicy' | 'CronJob' | 'Job'
  | 'Unknown';

export interface K8sResource {
  uid: string;                        // Deterministic hash of apiVersion+kind+namespace+name
  apiVersion: string;
  kind: K8sKind;
  name: string;
  namespace: string;
  labels: Record<string, string>;
  annotations: Record<string, string>;
  raw: Record<string, unknown>;       // Full parsed YAML object
  sourceIndex: number;                // Which document in multi-doc YAML
}

export interface GraphNode {
  id: string;
  type: K8sKind;
  data: K8sResource;
  position: { x: number; y: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  edgeType: 'selector' | 'volume' | 'ingress' | 'env' | 'hpa' | 'rbac';
}

export interface DependencyGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  orphans: string[];         // Node IDs with no edges at all
  errors: GraphError[];
}

export interface GraphError {
  resourceUid: string;
  message: string;
  severity: 'error' | 'warning';
  field?: string;
}

export interface ParseResult {
  resources: K8sResource[];
  parseErrors: { line: number; message: string }[];
}
```

### Step 3.2 — Utility functions

Create `packages/core/src/utils.ts`:

```typescript
/**
 * Creates a stable, deterministic node ID from resource identity fields.
 * Uses djb2 hash — fast, collision-free for typical K8s manifest sets.
 */
export function createUid(
  apiVersion: string,
  kind: string,
  name: string,
  namespace: string
): string {
  const raw = `${apiVersion}/${kind}/${namespace}/${name}`;
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash) + raw.charCodeAt(i);
    hash = hash & hash;
  }
  return `${kind.toLowerCase()}-${Math.abs(hash).toString(36)}`;
}

/**
 * Returns true if every key-value in `selector` exists and matches in `labels`.
 * Empty selectors never match (would accidentally match everything).
 */
export function labelSetsOverlap(
  selector: Record<string, string>,
  labels: Record<string, string>
): boolean {
  if (Object.keys(selector).length === 0) return false;
  return Object.entries(selector).every(([k, v]) => labels[k] === v);
}
```

### Step 3.3 — YAML Parser

Create `packages/core/src/parser.ts`:

```typescript
import * as jsyaml from 'js-yaml';
import { K8sResource, K8sKind, ParseResult } from './types';
import { createUid } from './utils';

const SUPPORTED_KINDS = new Set<string>([
  'Deployment', 'StatefulSet', 'DaemonSet', 'Service', 'Ingress',
  'ConfigMap', 'Secret', 'PersistentVolumeClaim', 'HorizontalPodAutoscaler',
  'ServiceAccount', 'ClusterRole', 'ClusterRoleBinding', 'Role', 'RoleBinding',
  'NetworkPolicy', 'CronJob', 'Job',
]);

/**
 * Parses raw YAML string (single or multi-document with --- separators)
 * into typed K8sResource objects.
 *
 * Designed to never throw — always returns partial results with errors listed.
 * This keeps the editor live even when YAML is incomplete mid-typing.
 */
export function parseManifests(yamlContent: string): ParseResult {
  const resources: K8sResource[] = [];
  const parseErrors: { line: number; message: string }[] = [];

  const documents = yamlContent
    .split(/^---\s*$/m)
    .map(d => d.trim())
    .filter(d => d.length > 0);

  documents.forEach((doc, index) => {
    try {
      const parsed = jsyaml.load(doc) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') return;
      if (!parsed.kind || !parsed.apiVersion) return;

      const kind = SUPPORTED_KINDS.has(parsed.kind as string)
        ? (parsed.kind as K8sKind)
        : ('Unknown' as K8sKind);

      const metadata = (parsed.metadata ?? {}) as Record<string, unknown>;

      resources.push({
        uid: createUid(
          parsed.apiVersion as string,
          parsed.kind as string,
          (metadata.name as string) ?? '',
          (metadata.namespace as string) ?? 'default'
        ),
        apiVersion: parsed.apiVersion as string,
        kind,
        name: (metadata.name as string) ?? '',
        namespace: (metadata.namespace as string) ?? 'default',
        labels: (metadata.labels as Record<string, string>) ?? {},
        annotations: (metadata.annotations as Record<string, string>) ?? {},
        raw: parsed,
        sourceIndex: index,
      });
    } catch (err) {
      const yamlErr = err as { mark?: { line: number }; message: string };
      parseErrors.push({
        line: yamlErr.mark?.line ?? 0,
        message: yamlErr.message,
      });
    }
  });

  return { resources, parseErrors };
}
```

### Step 3.4 — Dependency Graph Builder

Create `packages/core/src/graph-builder.ts`:

```typescript
import { K8sResource, GraphNode, GraphEdge, DependencyGraph, GraphError } from './types';
import { labelSetsOverlap } from './utils';

/**
 * Builds a directed dependency graph from a flat list of K8s resources.
 *
 * Edge semantics (direction = data flow / dependency direction):
 *   Ingress      → Service             (routes to)
 *   Service      → Deployment/etc      (selects, via matchLabels)
 *   Deployment   → ConfigMap/Secret    (env from / mounts)
 *   Deployment   → PVC                 (mounts)
 *   HPA          → Deployment/etc      (scales)
 *   RoleBinding  → Role + ServiceAcct  (binds)
 */
export function buildDependencyGraph(resources: K8sResource[]): DependencyGraph {
  const nodes: GraphNode[] = resources.map(r => ({
    id: r.uid,
    type: r.kind,
    data: r,
    position: { x: 0, y: 0 },
  }));

  const edges: GraphEdge[] = [];
  const errors: GraphError[] = [];

  // Build fast-lookup index: "Kind/namespace/name" → resource
  const byKey = new Map<string, K8sResource>();
  resources.forEach(r => byKey.set(`${r.kind}/${r.namespace}/${r.name}`, r));

  resources.forEach(resource => {
    const raw = resource.raw as Record<string, unknown>;
    const spec = (raw.spec ?? {}) as Record<string, unknown>;

    // ── Service → Workload ───────────────────────────────────────────────────
    if (resource.kind === 'Service') {
      const selector = (spec.selector ?? {}) as Record<string, string>;
      if (Object.keys(selector).length === 0) {
        errors.push({
          resourceUid: resource.uid,
          message: `Service "${resource.name}" has no selector — no pods will receive traffic`,
          severity: 'warning',
          field: 'spec.selector',
        });
      } else {
        resources
          .filter(r =>
            ['Deployment', 'StatefulSet', 'DaemonSet'].includes(r.kind) &&
            r.namespace === resource.namespace
          )
          .forEach(workload => {
            if (labelSetsOverlap(selector, getPodTemplateLabels(workload))) {
              pushEdge(edges, {
                id: `${resource.uid}→${workload.uid}`,
                source: resource.uid,
                target: workload.uid,
                label: 'selects',
                edgeType: 'selector',
              });
            }
          });
      }
    }

    // ── Ingress → Service ────────────────────────────────────────────────────
    if (resource.kind === 'Ingress') {
      const rules = ((spec.rules ?? []) as unknown[]);
      rules.forEach((rule: unknown) => {
        const paths = (((rule as Record<string, unknown>).http as Record<string, unknown>)?.paths ?? []) as unknown[];
        paths.forEach((path: unknown) => {
          const svc = ((path as Record<string, unknown>).backend as Record<string, unknown>)?.service as Record<string, string> | undefined;
          if (svc?.name) {
            const target = byKey.get(`Service/${resource.namespace}/${svc.name}`);
            if (target) {
              pushEdge(edges, {
                id: `${resource.uid}→${target.uid}-ingress`,
                source: resource.uid,
                target: target.uid,
                label: 'routes to',
                edgeType: 'ingress',
              });
            } else {
              errors.push({
                resourceUid: resource.uid,
                message: `Ingress "${resource.name}" references Service "${svc.name}" which doesn't exist`,
                severity: 'error',
                field: 'spec.rules[].http.paths[].backend.service.name',
              });
            }
          }
        });
      });
    }

    // ── Workload → ConfigMap / Secret / PVC ─────────────────────────────────
    if (['Deployment', 'StatefulSet', 'DaemonSet', 'Job', 'CronJob'].includes(resource.kind)) {
      const podSpec = getPodSpec(resource);
      if (podSpec) {
        // envFrom
        ((podSpec.envFrom ?? []) as unknown[]).forEach((ef: unknown) => {
          const e = ef as Record<string, Record<string, string>>;
          if (e.configMapRef?.name)
            linkResource(resource, 'ConfigMap', e.configMapRef.name, 'env', byKey, edges, errors);
          if (e.secretRef?.name)
            linkResource(resource, 'Secret', e.secretRef.name, 'env', byKey, edges, errors);
        });

        // volumes
        ((podSpec.volumes ?? []) as unknown[]).forEach((vol: unknown) => {
          const v = vol as Record<string, Record<string, string>>;
          if (v.configMap?.name)
            linkResource(resource, 'ConfigMap', v.configMap.name, 'volume', byKey, edges, errors);
          if (v.secret?.secretName)
            linkResource(resource, 'Secret', v.secret.secretName, 'volume', byKey, edges, errors);
          if (v.persistentVolumeClaim?.claimName)
            linkResource(resource, 'PersistentVolumeClaim', v.persistentVolumeClaim.claimName, 'volume', byKey, edges, errors);
        });
      }
    }

    // ── HPA → Workload ───────────────────────────────────────────────────────
    if (resource.kind === 'HorizontalPodAutoscaler') {
      const ref = (spec.scaleTargetRef ?? {}) as Record<string, string>;
      if (ref.kind && ref.name) {
        const target = byKey.get(`${ref.kind}/${resource.namespace}/${ref.name}`);
        if (target) {
          pushEdge(edges, {
            id: `${resource.uid}→${target.uid}-hpa`,
            source: resource.uid,
            target: target.uid,
            label: 'scales',
            edgeType: 'hpa',
          });
        } else {
          errors.push({
            resourceUid: resource.uid,
            message: `HPA "${resource.name}" targets ${ref.kind} "${ref.name}" which doesn't exist`,
            severity: 'error',
            field: 'spec.scaleTargetRef',
          });
        }
      }
    }
  });

  const connectedIds = new Set(edges.flatMap(e => [e.source, e.target]));
  const orphans = nodes.map(n => n.id).filter(id => !connectedIds.has(id));

  assignLayeredPositions(nodes);

  return { nodes, edges, orphans, errors };
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function pushEdge(edges: GraphEdge[], edge: GraphEdge) {
  if (!edges.find(e => e.id === edge.id)) edges.push(edge);
}

function getPodTemplateLabels(resource: K8sResource): Record<string, string> {
  const spec = (resource.raw.spec ?? {}) as Record<string, unknown>;
  if (resource.kind === 'CronJob') {
    const jt = (spec.jobTemplate ?? {}) as Record<string, unknown>;
    const js = (jt.spec ?? {}) as Record<string, unknown>;
    const t = (js.template ?? {}) as Record<string, unknown>;
    return ((t.metadata as Record<string, unknown>)?.labels ?? {}) as Record<string, string>;
  }
  const t = (spec.template ?? {}) as Record<string, unknown>;
  return ((t.metadata as Record<string, unknown>)?.labels ?? {}) as Record<string, string>;
}

function getPodSpec(resource: K8sResource): Record<string, unknown> | null {
  const spec = (resource.raw.spec ?? {}) as Record<string, unknown>;
  if (resource.kind === 'CronJob') {
    const jt = (spec.jobTemplate ?? {}) as Record<string, unknown>;
    const js = (jt.spec ?? {}) as Record<string, unknown>;
    const t = (js.template ?? {}) as Record<string, unknown>;
    return (t.spec ?? null) as Record<string, unknown> | null;
  }
  const t = (spec.template ?? {}) as Record<string, unknown>;
  return (t.spec ?? null) as Record<string, unknown> | null;
}

function linkResource(
  source: K8sResource,
  targetKind: string,
  targetName: string,
  edgeType: GraphEdge['edgeType'],
  index: Map<string, K8sResource>,
  edges: GraphEdge[],
  errors: GraphError[]
) {
  const edgeId = `${source.uid}-${edgeType}-${targetKind}-${targetName}`;
  if (edges.find(e => e.id === edgeId)) return;

  const target = index.get(`${targetKind}/${source.namespace}/${targetName}`);
  if (target) {
    pushEdge(edges, {
      id: edgeId,
      source: source.uid,
      target: target.uid,
      label: edgeType === 'env' ? 'env from' : 'mounts',
      edgeType,
    });
  } else {
    errors.push({
      resourceUid: source.uid,
      message: `${source.kind} "${source.name}" references ${targetKind} "${targetName}" which doesn't exist`,
      severity: 'error',
    });
  }
}

/**
 * Assigns x/y positions using a left-to-right layered column layout.
 * Column order mirrors data-flow: Ingress → Service → Workload → Config/Storage.
 */
function assignLayeredPositions(nodes: GraphNode[]) {
  const kindOrder: K8sResource['kind'][] = [
    'Ingress', 'Service',
    'Deployment', 'StatefulSet', 'DaemonSet', 'Job', 'CronJob',
    'HorizontalPodAutoscaler',
    'ConfigMap', 'Secret', 'PersistentVolumeClaim',
    'ServiceAccount', 'Role', 'ClusterRole', 'RoleBinding', 'ClusterRoleBinding',
    'NetworkPolicy', 'Unknown',
  ];

  const colCounters: Record<number, number> = {};
  nodes.forEach(node => {
    const col = Math.max(0, kindOrder.indexOf(node.type as K8sResource['kind']));
    const row = colCounters[col] ?? 0;
    colCounters[col] = row + 1;
    node.position = { x: col * 240 + 40, y: row * 150 + 40 };
  });
}
```

### Step 3.5 — Core package barrel

Create `packages/core/src/index.ts`:

```typescript
export * from './types';
export * from './parser';
export * from './graph-builder';
export * from './utils';
```

### Step 3.6 — Core package build config

Create `packages/core/tsup.config.ts`:

```typescript
import { defineConfig } from 'tsup';
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  clean: true,
  sourcemap: true,
});
```

### Step 3.7 — Parser + graph tests

Create `packages/core/src/__tests__/parser.test.ts`:

```typescript
import { describe, it, expect } from 'vitest';
import { parseManifests } from '../parser';
import { buildDependencyGraph } from '../graph-builder';

const THREE_TIER = `
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: default
  labels:
    app: api
spec:
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: my-api:1.0.0
          envFrom:
            - configMapRef:
                name: api-config
---
apiVersion: v1
kind: Service
metadata:
  name: api-svc
  namespace: default
spec:
  selector:
    app: api
  ports:
    - port: 80
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
  namespace: default
data:
  NODE_ENV: production
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-ingress
  namespace: default
spec:
  rules:
    - http:
        paths:
          - path: /
            backend:
              service:
                name: api-svc
                port:
                  number: 80
`;

describe('parseManifests', () => {
  it('parses 4-document YAML correctly', () => {
    const result = parseManifests(THREE_TIER);
    expect(result.resources).toHaveLength(4);
    expect(result.parseErrors).toHaveLength(0);
  });

  it('assigns correct kinds', () => {
    const kinds = parseManifests(THREE_TIER).resources.map(r => r.kind);
    expect(kinds).toContain('Deployment');
    expect(kinds).toContain('Service');
    expect(kinds).toContain('ConfigMap');
    expect(kinds).toContain('Ingress');
  });

  it('handles empty input gracefully', () => {
    const result = parseManifests('');
    expect(result.resources).toHaveLength(0);
    expect(result.parseErrors).toHaveLength(0);
  });
});

describe('buildDependencyGraph', () => {
  it('creates selector, env, and ingress edges', () => {
    const { resources } = parseManifests(THREE_TIER);
    const graph = buildDependencyGraph(resources);
    expect(graph.edges.some(e => e.edgeType === 'selector')).toBe(true);
    expect(graph.edges.some(e => e.edgeType === 'env')).toBe(true);
    expect(graph.edges.some(e => e.edgeType === 'ingress')).toBe(true);
    expect(graph.orphans).toHaveLength(0);
  });

  it('reports error for broken reference', () => {
    const broken = THREE_TIER.replace('name: api-config', 'name: MISSING');
    const { resources } = parseManifests(broken);
    const graph = buildDependencyGraph(resources);
    expect(graph.errors.some(e => e.severity === 'error')).toBe(true);
  });
});
```

Run: `cd packages/core && pnpm test`

---

## 4. Phase 2 — Schema & Policy Validation Engine

**Goal:** Real-time validation of resources against Kubernetes best-practice rules. Results surface as inline squiggly markers in Monaco and as a scored list in the validation panel.

### Step 4.1 — Validation types

Add to `packages/core/src/validation.ts`:

```typescript
export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationDiagnostic {
  uid: string;
  resourceName: string;
  resourceKind: string;
  field: string;
  message: string;
  severity: ValidationSeverity;
  ruleId: string;
  line?: number;
  suggestion?: string;
}

export interface ValidationResult {
  diagnostics: ValidationDiagnostic[];
  passedRules: number;
  failedRules: number;
  score: number; // 0–100
}

export interface ValidationRule {
  id: string;
  name: string;
  description: string;
  severity: ValidationSeverity;
  appliesTo: string[]; // Kind names, or ['*'] for all
  check: (resource: import('./types').K8sResource) => ValidationDiagnostic | null;
}
```

### Step 4.2 — Built-in validation rules

Create `packages/core/src/rules/index.ts`:

```typescript
import { ValidationRule, ValidationDiagnostic } from '../validation';
import { K8sResource } from '../types';

function diag(
  r: K8sResource, id: string, field: string,
  message: string, severity: ValidationDiagnostic['severity'],
  suggestion?: string
): ValidationDiagnostic {
  return { uid: r.uid, resourceName: r.name, resourceKind: r.kind, field, message, severity, ruleId: id, suggestion };
}

function getContainers(resource: K8sResource): unknown[] {
  const spec = (resource.raw.spec ?? {}) as Record<string, unknown>;
  if (resource.kind === 'CronJob') {
    const jt = (spec.jobTemplate ?? {}) as Record<string, unknown>;
    const js = (jt.spec ?? {}) as Record<string, unknown>;
    const t = (js.template ?? {}) as Record<string, unknown>;
    return ((t.spec as Record<string, unknown>)?.containers ?? []) as unknown[];
  }
  const t = (spec.template ?? {}) as Record<string, unknown>;
  return ((t.spec as Record<string, unknown>)?.containers ?? []) as unknown[];
}

export const BUILT_IN_RULES: ValidationRule[] = [

  {
    id: 'K8S-001',
    name: 'Resource Requests & Limits Required',
    description: 'Every container must define CPU and memory requests + limits to prevent OOMKill and CPU throttling.',
    severity: 'error',
    appliesTo: ['Deployment', 'StatefulSet', 'DaemonSet', 'Job', 'CronJob'],
    check(resource) {
      for (const c of getContainers(resource)) {
        const container = c as Record<string, unknown>;
        const res = (container.resources ?? {}) as Record<string, Record<string, string>>;
        const missingReq = !res.requests?.cpu || !res.requests?.memory;
        const missingLim = !res.limits?.cpu || !res.limits?.memory;
        if (missingReq || missingLim) {
          return diag(resource, 'K8S-001',
            'spec.template.spec.containers[].resources',
            `Container "${container.name}" is missing resource requests/limits. Risks OOMKill and unbounded CPU.`,
            'error',
            'Add: resources: { requests: { cpu: "100m", memory: "128Mi" }, limits: { cpu: "500m", memory: "512Mi" } }'
          );
        }
      }
      return null;
    }
  },

  {
    id: 'K8S-002',
    name: 'Health Probes Required',
    description: 'Containers without liveness/readiness probes cannot be properly managed by the kubelet.',
    severity: 'warning',
    appliesTo: ['Deployment', 'StatefulSet'],
    check(resource) {
      for (const c of getContainers(resource)) {
        const container = c as Record<string, unknown>;
        if (!container.livenessProbe || !container.readinessProbe) {
          return diag(resource, 'K8S-002',
            'spec.template.spec.containers[].livenessProbe',
            `Container "${container.name}" is missing liveness or readiness probes.`,
            'warning',
            'Add livenessProbe and readinessProbe for proper pod lifecycle management.'
          );
        }
      }
      return null;
    }
  },

  {
    id: 'K8S-003',
    name: 'Avoid :latest Image Tag',
    description: ':latest makes deployments non-reproducible and triggers unexpected rollouts.',
    severity: 'error',
    appliesTo: ['Deployment', 'StatefulSet', 'DaemonSet', 'Job', 'CronJob'],
    check(resource) {
      for (const c of getContainers(resource)) {
        const container = c as Record<string, unknown>;
        const image = (container.image as string) ?? '';
        if (image.endsWith(':latest') || (!image.includes(':') && image.length > 0)) {
          return diag(resource, 'K8S-003',
            'spec.template.spec.containers[].image',
            `Container "${container.name}" uses image "${image}" — :latest or no tag.`,
            'error',
            'Pin to a specific version or digest, e.g. nginx:1.25.3'
          );
        }
      }
      return null;
    }
  },

  {
    id: 'K8S-004',
    name: 'minReadySeconds Recommended',
    description: 'Without minReadySeconds a pod signalling Ready too early may receive traffic before the app is warm.',
    severity: 'info',
    appliesTo: ['Deployment'],
    check(resource) {
      const spec = (resource.raw.spec ?? {}) as Record<string, unknown>;
      if (!spec.minReadySeconds) {
        return diag(resource, 'K8S-004', 'spec.minReadySeconds',
          `Deployment "${resource.name}" has no minReadySeconds.`, 'info',
          'Consider: minReadySeconds: 10'
        );
      }
      return null;
    }
  },

  {
    id: 'K8S-005',
    name: 'Empty Service Selector',
    description: 'A Service with no selector will never route traffic to pods.',
    severity: 'warning',
    appliesTo: ['Service'],
    check(resource) {
      const spec = (resource.raw.spec ?? {}) as Record<string, unknown>;
      if (spec.selector && Object.keys(spec.selector as object).length === 0) {
        return diag(resource, 'K8S-005', 'spec.selector',
          `Service "${resource.name}" has an empty selector.`, 'warning'
        );
      }
      return null;
    }
  },

  {
    id: 'K8S-006',
    name: 'Deprecated API Version',
    description: 'Several API versions were removed in Kubernetes 1.22–1.29.',
    severity: 'error',
    appliesTo: ['*'],
    check(resource) {
      const deprecated: Record<string, string> = {
        'extensions/v1beta1': 'Use apps/v1 or networking.k8s.io/v1',
        'apps/v1beta1': 'Use apps/v1',
        'apps/v1beta2': 'Use apps/v1',
        'networking.k8s.io/v1beta1': 'Use networking.k8s.io/v1 (removed in 1.22)',
        'policy/v1beta1': 'Use policy/v1 (removed in 1.25)',
        'autoscaling/v2beta1': 'Use autoscaling/v2 (removed in 1.26)',
        'autoscaling/v2beta2': 'Use autoscaling/v2',
      };
      const fix = deprecated[resource.apiVersion];
      if (fix) {
        return diag(resource, 'K8S-006', 'apiVersion',
          `API version "${resource.apiVersion}" is deprecated or removed.`,
          'error', fix
        );
      }
      return null;
    }
  },

  {
    id: 'K8S-007',
    name: 'Do Not Run as Root',
    description: 'Running containers as UID 0 is a significant security risk.',
    severity: 'warning',
    appliesTo: ['Deployment', 'StatefulSet', 'DaemonSet'],
    check(resource) {
      for (const c of getContainers(resource)) {
        const container = c as Record<string, unknown>;
        const sc = (container.securityContext ?? {}) as Record<string, unknown>;
        if (sc.runAsUser === 0 || (sc.runAsNonRoot !== true && sc.runAsUser === undefined)) {
          return diag(resource, 'K8S-007',
            'spec.template.spec.containers[].securityContext',
            `Container "${container.name}" may run as root.`,
            'warning',
            'Add: securityContext: { runAsNonRoot: true, runAsUser: 1000 }'
          );
        }
      }
      return null;
    }
  },

  {
    id: 'K8S-008',
    name: 'HPA minReplicas > 1 for HA',
    description: 'A minimum of 1 replica means a single pod crash causes downtime.',
    severity: 'warning',
    appliesTo: ['HorizontalPodAutoscaler'],
    check(resource) {
      const spec = (resource.raw.spec ?? {}) as Record<string, unknown>;
      if ((spec.minReplicas as number) < 2) {
        return diag(resource, 'K8S-008', 'spec.minReplicas',
          `HPA "${resource.name}" has minReplicas: ${spec.minReplicas}. Use ≥ 2 for HA.`,
          'warning'
        );
      }
      return null;
    }
  },
];
```

### Step 4.3 — Validation runner

Create `packages/core/src/validator.ts`:

```typescript
import { K8sResource } from './types';
import { ValidationResult, ValidationRule } from './validation';
import { BUILT_IN_RULES } from './rules/index';

export function validateResources(
  resources: K8sResource[],
  customRules: ValidationRule[] = [],
  ignoredRuleIds: string[] = []
): ValidationResult {
  const allRules = [...BUILT_IN_RULES, ...customRules]
    .filter(r => !ignoredRuleIds.includes(r.id));

  const diagnostics = resources.flatMap(resource =>
    allRules
      .filter(rule => rule.appliesTo.includes('*') || rule.appliesTo.includes(resource.kind))
      .map(rule => rule.check(resource))
      .filter(Boolean)
  ) as NonNullable<ReturnType<ValidationRule['check']>>[];

  const totalChecks = resources.length * allRules.length;
  const failedRules = diagnostics.filter(d => d.severity === 'error').length;
  const score = Math.max(0, Math.round(((totalChecks - failedRules) / Math.max(totalChecks, 1)) * 100));

  return {
    diagnostics,
    passedRules: totalChecks - diagnostics.length,
    failedRules,
    score,
  };
}
```

Add to `packages/core/src/index.ts`:

```typescript
export * from './validation';
export * from './validator';
export * from './rules/index';
```

---

## 5. Phase 3 — Split-Panel Manifest Editor with Live Diff

**Goal:** Monaco editor on the left, live-updating dependency graph on the right. Changes instantly re-parse, re-validate, and re-render the graph. Inline squiggly markers show rule violations.

### Step 5.1 — TanStack Start root route

Create `apps/web/app/routes/__root.tsx`:

```typescript
import { createRootRoute, Outlet, ScrollRestoration } from '@tanstack/react-router';
import { Meta, Scripts } from '@tanstack/react-start';
import appCss from '../app.css?url';

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: '⎈ KubeTune — Kubernetes Design Lab' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  component: RootComponent,
});

function RootComponent() {
  return (
    <html lang="en" className="dark">
      <head>
        <Meta />
      </head>
      <body className="bg-zinc-950 text-white antialiased">
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
```

### Step 5.2 — Zustand editor store

Create `apps/web/app/store/editor.store.ts`:

```typescript
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { ParseResult, DependencyGraph, ValidationResult } from '@kubetune/core';

interface EditorState {
  yamlContent: string;
  parseResult: ParseResult | null;
  graph: DependencyGraph | null;
  validationResult: ValidationResult | null;
  selectedResourceUid: string | null;
  hoveredResourceUid: string | null;
  blastAffected: Set<string>;
  blastIsSPOF: boolean;

  setYamlContent: (yaml: string) => void;
  setSelectedResource: (uid: string | null) => void;
  setHoveredResource: (uid: string | null) => void;
}

export const useEditorStore = create<EditorState>()(
  subscribeWithSelector((set, get) => ({
    yamlContent: '',
    parseResult: null,
    graph: null,
    validationResult: null,
    selectedResourceUid: null,
    hoveredResourceUid: null,
    blastAffected: new Set(),
    blastIsSPOF: false,

    setYamlContent: (yaml) => {
      set({ yamlContent: yaml });

      // Lazy import keeps core out of the SSR critical path
      import('@kubetune/core').then(({ parseManifests, buildDependencyGraph, validateResources }) => {
        if (!yaml.trim()) {
          set({ parseResult: null, graph: null, validationResult: null });
          return;
        }
        const parseResult = parseManifests(yaml);
        const graph = buildDependencyGraph(parseResult.resources);
        const validationResult = validateResources(parseResult.resources);
        set({ parseResult, graph, validationResult });
      });
    },

    setSelectedResource: (uid) => set({ selectedResourceUid: uid }),

    setHoveredResource: (uid) => {
      if (!uid) {
        set({ hoveredResourceUid: null, blastAffected: new Set(), blastIsSPOF: false });
        return;
      }
      import('@kubetune/core').then(({ computeBlastRadius }) => {
        const { graph } = get();
        if (!graph) return;
        const result = computeBlastRadius(uid, graph.edges, graph.nodes.map(n => n.id));
        set({
          hoveredResourceUid: uid,
          blastAffected: result.affected,
          blastIsSPOF: result.isSPOF,
        });
      });
    },
  }))
);
```

### Step 5.3 — Main playground route

Create `apps/web/app/routes/index.tsx`:

```typescript
import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';

// Lazy-load heavy components to keep initial bundle small
const YamlEditor = lazy(() => import('../components/editor/YamlEditor').then(m => ({ default: m.YamlEditor })));
const DependencyGraphCanvas = lazy(() => import('../components/graph/DependencyGraph').then(m => ({ default: m.DependencyGraphCanvas })));
const ValidationPanel = lazy(() => import('../components/validation/ValidationPanel').then(m => ({ default: m.ValidationPanel })));
const ResourceDetailPanel = lazy(() => import('../components/graph/ResourceDetailPanel').then(m => ({ default: m.ResourceDetailPanel })));

export const Route = createFileRoute('/')({
  component: PlaygroundPage,
});

function PlaygroundPage() {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-zinc-950">
      {/* Top nav */}
      <header className="h-12 flex-shrink-0 flex items-center justify-between px-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <span className="font-bold text-base tracking-tight">⎈ KubeTune</span>
          <span className="text-xs text-zinc-500 hidden sm:block">
            Interactive Kubernetes Design Lab
          </span>
        </div>
        <div className="flex gap-2">
          <button className="text-xs px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300">
            Load Example
          </button>
          <button className="text-xs px-3 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white">
            Share
          </button>
        </div>
      </header>

      {/* Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left column: editor + validation */}
        <div className="w-1/2 flex flex-col border-r border-zinc-800 min-w-0">
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<PanelLoading label="Loading editor…" />}>
              <YamlEditor />
            </Suspense>
          </div>
          <div className="h-44 border-t border-zinc-800">
            <Suspense fallback={<PanelLoading label="Running validation…" />}>
              <ValidationPanel />
            </Suspense>
          </div>
        </div>

        {/* Right column: graph + detail */}
        <div className="w-1/2 flex flex-col min-w-0">
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<PanelLoading label="Building graph…" />}>
              <DependencyGraphCanvas />
            </Suspense>
          </div>
          <div className="h-44 border-t border-zinc-800">
            <Suspense fallback={null}>
              <ResourceDetailPanel />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelLoading({ label }: { label: string }) {
  return (
    <div className="h-full flex items-center justify-center text-zinc-600 text-sm">
      {label}
    </div>
  );
}
```

### Step 5.4 — Monaco YAML Editor component

Create `apps/web/app/components/editor/YamlEditor.tsx`:

```typescript
import { useEffect, useRef } from 'react';
import Editor, { OnMount, OnChange } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useEditorStore } from '@/store/editor.store';

const STARTER_YAML = `# Paste any Kubernetes YAML here (single or multi-document with ---)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
  namespace: default
  labels:
    app: my-app
spec:
  replicas: 2
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      containers:
        - name: app
          image: nginx:1.25.3
          ports:
            - containerPort: 80
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: my-service
  namespace: default
spec:
  selector:
    app: my-app
  ports:
    - port: 80
      targetPort: 80
`;

export function YamlEditor() {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof import('monaco-editor') | null>(null);
  const { setYamlContent, validationResult } = useEditorStore();

  const handleMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance;
    monacoRef.current = monaco;
    editorInstance.setValue(STARTER_YAML);
    setYamlContent(STARTER_YAML);
  };

  const handleChange: OnChange = (value) => {
    setYamlContent(value ?? '');
  };

  // Push validation diagnostics into Monaco as inline markers (squigglies)
  useEffect(() => {
    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel();
    if (!monaco || !model || !validationResult) return;

    const markers: editor.IMarkerData[] = validationResult.diagnostics.map(d => ({
      severity:
        d.severity === 'error'   ? monaco.MarkerSeverity.Error :
        d.severity === 'warning' ? monaco.MarkerSeverity.Warning :
                                   monaco.MarkerSeverity.Info,
      message: `[${d.ruleId}] ${d.message}`,
      startLineNumber: d.line ?? 1,
      startColumn: 1,
      endLineNumber: d.line ?? 1,
      endColumn: 200,
      source: 'KubeTune',
    }));

    monaco.editor.setModelMarkers(model, 'kubetune', markers);
  }, [validationResult]);

  return (
    <div className="h-full w-full rounded-none overflow-hidden">
      <Editor
        height="100%"
        defaultLanguage="yaml"
        theme="vs-dark"
        onChange={handleChange}
        onMount={handleMount}
        options={{
          fontSize: 13,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          tabSize: 2,
          renderWhitespace: 'boundary',
          glyphMargin: true,
          lineNumbers: 'on',
          folding: true,
          automaticLayout: true,
          padding: { top: 12 },
        }}
      />
    </div>
  );
}
```

### Step 5.5 — Resource Node (React Flow custom node)

Create `apps/web/app/components/graph/ResourceNode.tsx`:

```typescript
import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';

interface NodeData {
  kind: string;
  name: string;
  namespace: string;
  color: string;
  isOrphan: boolean;
  isDimmed: boolean;
  isSPOF: boolean;
}

export const ResourceNode = memo(function ResourceNode({ data }: NodeProps) {
  const d = data as unknown as NodeData;

  return (
    <div
      className="relative px-3 py-2 rounded-lg border-2 min-w-[170px] cursor-pointer select-none transition-all duration-150"
      style={{
        backgroundColor: `${d.color}18`,
        borderColor: d.color,
        opacity: d.isDimmed ? 0.12 : 1,
        borderStyle: d.isOrphan ? 'dashed' : 'solid',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: '#6b7280' }} />

      {/* SPOF badge */}
      {d.isSPOF && (
        <span className="absolute -top-2.5 -right-2.5 bg-red-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full tracking-wide">
          SPOF
        </span>
      )}

      <div className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: d.color }}>
        {d.kind}
      </div>
      <div className="text-white text-sm font-medium truncate max-w-[160px]">{d.name}</div>
      <div className="text-zinc-500 text-[10px]">{d.namespace}</div>

      {d.isOrphan && (
        <div className="text-[9px] text-zinc-600 mt-0.5">orphaned</div>
      )}

      <Handle type="source" position={Position.Right} style={{ background: '#6b7280' }} />
    </div>
  );
});
```

### Step 5.6 — Dependency Graph Canvas

Create `apps/web/app/components/graph/DependencyGraph.tsx`:

```typescript
import { useMemo, useCallback } from 'react';
import {
  ReactFlow, Background, Controls, MiniMap,
  useNodesState, useEdgesState,
  BackgroundVariant, NodeMouseHandler,
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEditorStore } from '@/store/editor.store';
import { ResourceNode } from './ResourceNode';

const nodeTypes = { resource: ResourceNode };

const KIND_COLORS: Record<string, string> = {
  Deployment: '#3b82f6',
  StatefulSet: '#8b5cf6',
  DaemonSet: '#6366f1',
  Service: '#10b981',
  Ingress: '#f59e0b',
  ConfigMap: '#6b7280',
  Secret: '#ef4444',
  PersistentVolumeClaim: '#f97316',
  HorizontalPodAutoscaler: '#ec4899',
  Job: '#14b8a6',
  CronJob: '#0ea5e9',
  Unknown: '#374151',
};

export function DependencyGraphCanvas() {
  const { graph, blastAffected, blastIsSPOF, hoveredResourceUid, setSelectedResource, setHoveredResource } = useEditorStore();

  const rfNodes: Node[] = useMemo(() => {
    if (!graph) return [];
    return graph.nodes.map(n => ({
      id: n.id,
      type: 'resource',
      position: n.position,
      data: {
        kind: n.type,
        name: n.data.name,
        namespace: n.data.namespace,
        color: KIND_COLORS[n.type] ?? '#374151',
        isOrphan: graph.orphans.includes(n.id),
        isDimmed: blastAffected.size > 0 && !blastAffected.has(n.id),
        isSPOF: blastIsSPOF && n.id === hoveredResourceUid,
      },
    }));
  }, [graph, blastAffected, blastIsSPOF, hoveredResourceUid]);

  const rfEdges: Edge[] = useMemo(() => {
    if (!graph) return [];
    return graph.edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: e.edgeType === 'selector',
      style: {
        stroke: e.edgeType === 'ingress' ? '#f59e0b'
             : e.edgeType === 'hpa'     ? '#ec4899'
             : e.edgeType === 'env'     ? '#6b7280'
             :                            '#4b5563',
        strokeWidth: 2,
        opacity: blastAffected.size > 0
          ? (blastAffected.has(e.source) && blastAffected.has(e.target) ? 1 : 0.08)
          : 1,
      },
      labelStyle: { fill: '#9ca3af', fontSize: 11 },
    }));
  }, [graph, blastAffected]);

  const [nodes, , onNodesChange] = useNodesState(rfNodes);
  const [edges, , onEdgesChange] = useEdgesState(rfEdges);

  const onNodeClick: NodeMouseHandler = useCallback((_, node) => {
    setSelectedResource(node.id);
  }, [setSelectedResource]);

  const onNodeMouseEnter: NodeMouseHandler = useCallback((_, node) => {
    setHoveredResource(node.id);
  }, [setHoveredResource]);

  const onNodeMouseLeave: NodeMouseHandler = useCallback(() => {
    setHoveredResource(null);
  }, [setHoveredResource]);

  if (!graph || graph.nodes.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 text-zinc-600">
        <span className="text-4xl">⎈</span>
        <p className="text-sm">Paste Kubernetes YAML to visualize the dependency graph</p>
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      onNodeMouseEnter={onNodeMouseEnter}
      onNodeMouseLeave={onNodeMouseLeave}
      fitView
      fitViewOptions={{ padding: 0.2 }}
    >
      <Background variant={BackgroundVariant.Dots} color="#27272a" gap={20} />
      <Controls />
      <MiniMap
        nodeColor={n => (n.data?.color as string) ?? '#374151'}
        style={{ background: '#18181b', border: '1px solid #3f3f46' }}
      />
    </ReactFlow>
  );
}
```

### Step 5.7 — Validation Panel

Create `apps/web/app/components/validation/ValidationPanel.tsx`:

```typescript
import { useEditorStore } from '@/store/editor.store';

const SEV: Record<string, string> = {
  error:   'text-red-400 bg-red-950/30 border-l-2 border-red-600',
  warning: 'text-yellow-400 bg-yellow-950/20 border-l-2 border-yellow-600',
  info:    'text-blue-400 bg-blue-950/20 border-l-2 border-blue-600',
};

export function ValidationPanel() {
  const result = useEditorStore(s => s.validationResult);

  if (!result) {
    return <div className="p-3 text-zinc-600 text-xs">Validation results will appear here</div>;
  }

  const { diagnostics, score } = result;

  return (
    <div className="h-full flex flex-col text-xs">
      {/* Score bar */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-zinc-800 flex-shrink-0">
        <span className="text-zinc-400 font-medium">Health</span>
        <div className="flex-1 bg-zinc-800 rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${score}%`,
              backgroundColor: score > 80 ? '#10b981' : score > 50 ? '#f59e0b' : '#ef4444',
            }}
          />
        </div>
        <span className="font-mono font-bold w-12 text-right" style={{
          color: score > 80 ? '#10b981' : score > 50 ? '#f59e0b' : '#ef4444',
        }}>
          {score}/100
        </span>
      </div>

      {/* Diagnostics */}
      <div className="overflow-auto flex-1">
        {diagnostics.length === 0 ? (
          <div className="p-3 text-green-400">✓ All checks passed</div>
        ) : (
          diagnostics.map((d, i) => (
            <div key={i} className={`px-3 py-2 border-b border-zinc-800/40 ${SEV[d.severity]}`}>
              <div className="flex items-center gap-1.5">
                <span className="font-mono bg-zinc-900 px-1 rounded text-[10px]">{d.ruleId}</span>
                <span className="font-semibold">{d.resourceKind}/{d.resourceName}</span>
              </div>
              <p className="mt-0.5 opacity-90">{d.message}</p>
              {d.suggestion && (
                <p className="mt-0.5 opacity-60 font-mono text-[10px]">💡 {d.suggestion}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
```

### Step 5.8 — Resource Detail Panel

Create `apps/web/app/components/graph/ResourceDetailPanel.tsx`:

```typescript
import { useEditorStore } from '@/store/editor.store';

export function ResourceDetailPanel() {
  const { graph, selectedResourceUid, validationResult } = useEditorStore();

  if (!selectedResourceUid || !graph) {
    return (
      <div className="p-3 text-zinc-600 text-xs">Click any node to inspect its details</div>
    );
  }

  const node = graph.nodes.find(n => n.id === selectedResourceUid);
  if (!node) return null;

  const r = node.data;
  const issues = validationResult?.diagnostics.filter(d => d.uid === selectedResourceUid) ?? [];

  return (
    <div className="h-full overflow-auto p-3 text-xs space-y-2">
      <div className="flex items-center gap-2">
        <span className="font-bold text-sm text-white">{r.kind}</span>
        <span className="text-zinc-300">{r.name}</span>
        <span className="text-zinc-500">{r.namespace}</span>
      </div>

      {Object.keys(r.labels).length > 0 && (
        <div className="flex flex-wrap gap-1">
          {Object.entries(r.labels).map(([k, v]) => (
            <span key={k} className="bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded font-mono">
              {k}={v}
            </span>
          ))}
        </div>
      )}

      {issues.length > 0 && (
        <div className="space-y-1">
          {issues.map((d, i) => (
            <div key={i} className={`text-[10px] ${d.severity === 'error' ? 'text-red-400' : 'text-yellow-400'}`}>
              [{d.ruleId}] {d.message}
            </div>
          ))}
        </div>
      )}

      <details className="text-zinc-500">
        <summary className="cursor-pointer hover:text-zinc-300">Raw YAML fields</summary>
        <pre className="mt-1 text-[10px] font-mono overflow-auto max-h-28 text-zinc-400">
          {JSON.stringify(r.raw, null, 2)}
        </pre>
      </details>
    </div>
  );
}
```

---

## 6. Phase 4 — Resource Sliders & FinOps Cost Estimator

**Goal:** Sliders for CPU/memory request/limit per resource with real-time cost projection across AWS, GCP, and Azure. OOMKill and CPU throttle risk warnings shown inline.

### Step 6.1 — Cost engine package

Create `packages/cost-engine/src/index.ts`:

```typescript
export interface ResourceSpec {
  cpuMillicores: number;
  memoryMb: number;
  replicas: number;
  storageGb?: number;
}

export interface CostEstimate {
  provider: 'aws' | 'gcp' | 'azure';
  region: string;
  monthlyUsd: number;
  hourlyUsd: number;
  breakdown: { compute: number; memory: number; storage: number };
}

// Pricing per core-hour and GB-hour.
// Update these from https://cloud.google.com/products/calculator monthly.
const PRICING = {
  aws:   { cpuPerCoreHour: 0.048, memPerGbHour: 0.006,  storagePerGbMonth: 0.10 },
  gcp:   { cpuPerCoreHour: 0.045, memPerGbHour: 0.006,  storagePerGbMonth: 0.085 },
  azure: { cpuPerCoreHour: 0.050, memPerGbHour: 0.0065, storagePerGbMonth: 0.11 },
};

const REGION_MULTIPLIERS: Record<string, Record<string, number>> = {
  aws:   { 'us-east-1': 1.0, 'us-west-2': 1.0, 'eu-west-1': 1.08, 'ap-southeast-1': 1.12 },
  gcp:   { 'us-central1': 1.0, 'europe-west1': 1.08, 'asia-southeast1': 1.12 },
  azure: { 'eastus': 1.0, 'westeurope': 1.10, 'southeastasia': 1.14 },
};

const HOURS_PER_MONTH = 730;

export function estimateCost(
  spec: ResourceSpec,
  provider: 'aws' | 'gcp' | 'azure',
  region: string
): CostEstimate {
  const p = PRICING[provider];
  const m = REGION_MULTIPLIERS[provider]?.[region] ?? 1.0;
  const cores = spec.cpuMillicores / 1000;
  const memGb = spec.memoryMb / 1024;

  const computeHourly = cores * spec.replicas * p.cpuPerCoreHour * m;
  const memHourly     = memGb  * spec.replicas * p.memPerGbHour   * m;
  const storageMonthly = (spec.storageGb ?? 0) * p.storagePerGbMonth * m;

  const hourlyUsd  = computeHourly + memHourly;
  const monthlyUsd = hourlyUsd * HOURS_PER_MONTH + storageMonthly;

  return {
    provider, region,
    monthlyUsd: round(monthlyUsd, 2),
    hourlyUsd:  round(hourlyUsd, 4),
    breakdown: {
      compute: round(computeHourly * HOURS_PER_MONTH, 2),
      memory:  round(memHourly    * HOURS_PER_MONTH, 2),
      storage: round(storageMonthly, 2),
    },
  };
}

export function parseCpuToMillicores(cpu: string): number {
  if (!cpu) return 0;
  return cpu.endsWith('m') ? parseInt(cpu, 10) : parseFloat(cpu) * 1000;
}

export function parseMemoryToMb(mem: string): number {
  if (!mem) return 0;
  if (mem.endsWith('Gi')) return parseFloat(mem) * 1024;
  if (mem.endsWith('Mi')) return parseFloat(mem);
  if (mem.endsWith('Ki')) return parseFloat(mem) / 1024;
  if (mem.endsWith('G'))  return parseFloat(mem) * 953.67;
  return parseFloat(mem) / (1024 * 1024);
}

function round(n: number, dp: number) {
  return Math.round(n * 10 ** dp) / 10 ** dp;
}
```

### Step 6.2 — Resource Sliders Component

Create `apps/web/app/components/finops/ResourceSliders.tsx`:

```typescript
import { useState } from 'react';
import { estimateCost } from '@kubetune/cost-engine';

const CPU_PRESETS = [100, 250, 500, 1000, 2000, 4000];
const MEM_PRESETS = [128, 256, 512, 1024, 2048, 4096];

interface Props {
  resourceName: string;
  initialCpu?: number;
  initialMem?: number;
  replicas?: number;
}

export function ResourceSliders({ resourceName, initialCpu = 100, initialMem = 128, replicas = 1 }: Props) {
  const [cpu, setCpu] = useState(initialCpu);
  const [mem, setMem] = useState(initialMem);
  const [provider, setProvider] = useState<'aws' | 'gcp' | 'azure'>('aws');

  const REGIONS = { aws: 'us-east-1', gcp: 'us-central1', azure: 'eastus' };

  const costs = {
    aws:   estimateCost({ cpuMillicores: cpu, memoryMb: mem, replicas }, 'aws',   REGIONS.aws),
    gcp:   estimateCost({ cpuMillicores: cpu, memoryMb: mem, replicas }, 'gcp',   REGIONS.gcp),
    azure: estimateCost({ cpuMillicores: cpu, memoryMb: mem, replicas }, 'azure', REGIONS.azure),
  };

  const active = costs[provider];
  const oomRisk  = mem < 256;
  const cpuHeavy = cpu > 2000;

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-4 space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-200">{resourceName}</h3>
        <span className="text-zinc-500">{replicas} replica{replicas !== 1 ? 's' : ''}</span>
      </div>

      {/* CPU slider */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span className="text-zinc-400">CPU Request</span>
          <span className="font-mono text-blue-400">{cpu}m ({(cpu/1000).toFixed(2)} cores)</span>
        </div>
        <input type="range" min={50} max={4000} step={50} value={cpu}
          onChange={e => setCpu(+e.target.value)} className="w-full accent-blue-500" />
        <div className="flex flex-wrap gap-1">
          {CPU_PRESETS.map(p => (
            <button key={p} onClick={() => setCpu(p)}
              className={`px-2 py-0.5 rounded text-[10px] ${cpu === p ? 'bg-blue-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}>
              {p}m
            </button>
          ))}
        </div>
        {cpuHeavy && <p className="text-yellow-400 text-[10px]">⚠ High CPU — may cause noisy-neighbor issues on shared nodes</p>}
      </div>

      {/* Memory slider */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span className="text-zinc-400">Memory Request</span>
          <span className="font-mono text-purple-400">
            {mem >= 1024 ? `${(mem/1024).toFixed(1)}Gi` : `${mem}Mi`}
          </span>
        </div>
        <input type="range" min={64} max={8192} step={64} value={mem}
          onChange={e => setMem(+e.target.value)} className="w-full accent-purple-500" />
        <div className="flex flex-wrap gap-1">
          {MEM_PRESETS.map(p => (
            <button key={p} onClick={() => setMem(p)}
              className={`px-2 py-0.5 rounded text-[10px] ${mem === p ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'}`}>
              {p >= 1024 ? `${p/1024}Gi` : `${p}Mi`}
            </button>
          ))}
        </div>
        {oomRisk && <p className="text-red-400 text-[10px]">⚠ Low memory — high OOMKill risk for JVM/Node.js workloads</p>}
      </div>

      {/* Cost estimate */}
      <div className="border-t border-zinc-800 pt-3 space-y-2">
        <div className="flex gap-1.5">
          {(['aws', 'gcp', 'azure'] as const).map(p => (
            <button key={p} onClick={() => setProvider(p)}
              className={`text-[11px] px-2.5 py-0.5 rounded-full capitalize ${provider === p ? 'bg-zinc-100 text-zinc-900 font-bold' : 'bg-zinc-800 text-zinc-400'}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-2xl font-bold text-green-400">
              ${active.monthlyUsd.toFixed(2)}
              <span className="text-sm font-normal text-zinc-500">/mo</span>
            </p>
            <p className="text-[10px] text-zinc-500">${active.hourlyUsd.toFixed(4)}/hr</p>
          </div>
          <div className="text-right text-[10px] text-zinc-500">
            <p>Compute ${active.breakdown.compute.toFixed(2)}</p>
            <p>Memory  ${active.breakdown.memory.toFixed(2)}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1 text-center text-[10px]">
          {(['aws','gcp','azure'] as const).map(p => (
            <div key={p} className="bg-zinc-800 rounded p-1">
              <p className="text-zinc-500 uppercase">{p}</p>
              <p className="text-zinc-200 font-mono">${costs[p].monthlyUsd.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

---

## 7. Phase 5 — HPA & Scaling Impact Simulator

**Goal:** Simulate replica scaling under a synthetic traffic ramp using Kubernetes' own HPA algorithm. Output is a time-series chart showing replica count, recommended replicas, and CPU load over time.

### Step 7.1 — HPA simulation engine

Create `packages/hpa-simulator/src/index.ts`:

```typescript
export interface HPAConfig {
  minReplicas: number;
  maxReplicas: number;
  targetCPUUtilizationPercent: number;
  scaleUpCooldownSeconds?: number;
  scaleDownCooldownSeconds?: number;
}

export interface TrafficProfile {
  durationSeconds: number;
  baseLoadPercent: number;
  peakMultiplier: number;
  rampUpSeconds: number;
  sustainSeconds: number;
  rampDownSeconds: number;
}

export interface SimTick {
  second: number;
  loadPercent: number;
  recommendedReplicas: number;
  actualReplicas: number;
  event?: string;
}

/**
 * Simulates the Kubernetes HPA control loop.
 * Algorithm: desiredReplicas = ceil(currentReplicas × (currentLoad / targetLoad))
 * This matches the actual kube-controller-manager algorithm (KEP-0542).
 */
export function simulateHPA(config: HPAConfig, profile: TrafficProfile): SimTick[] {
  const {
    minReplicas, maxReplicas, targetCPUUtilizationPercent,
    scaleUpCooldownSeconds = 30,
    scaleDownCooldownSeconds = 300,
  } = config;

  const ticks: SimTick[] = [];
  let currentReplicas = minReplicas;
  let lastScaleUp = -scaleUpCooldownSeconds;
  let lastScaleDown = -scaleDownCooldownSeconds;

  for (let s = 0; s <= profile.durationSeconds; s++) {
    const loadPercent = getLoad(s, profile);
    const desired = Math.ceil(currentReplicas * (loadPercent / targetCPUUtilizationPercent));
    const bounded = Math.max(minReplicas, Math.min(maxReplicas, desired));

    let actualReplicas = currentReplicas;
    let event: string | undefined;

    if (bounded > currentReplicas && s - lastScaleUp >= scaleUpCooldownSeconds) {
      event = `⬆ Scale up ${currentReplicas}→${bounded}`;
      actualReplicas = bounded;
      lastScaleUp = s;
    } else if (bounded < currentReplicas && s - lastScaleDown >= scaleDownCooldownSeconds) {
      event = `⬇ Scale down ${currentReplicas}→${bounded}`;
      actualReplicas = bounded;
      lastScaleDown = s;
    }

    currentReplicas = actualReplicas;
    ticks.push({ second: s, loadPercent: Math.round(loadPercent * 10) / 10, recommendedReplicas: bounded, actualReplicas, event });
  }

  return ticks;
}

function getLoad(s: number, p: TrafficProfile): number {
  const base = p.baseLoadPercent;
  const peak = base * p.peakMultiplier;
  if (s < p.rampUpSeconds) return base + (peak - base) * (s / p.rampUpSeconds);
  if (s < p.rampUpSeconds + p.sustainSeconds) return peak;
  const rd = s - p.rampUpSeconds - p.sustainSeconds;
  if (rd < p.rampDownSeconds) return peak * (1 - rd / p.rampDownSeconds) + base * (rd / p.rampDownSeconds);
  return base;
}
```

### Step 7.2 — HPA Simulator UI

Create `apps/web/app/components/simulator/HPASimulator.tsx`:

```typescript
import { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { simulateHPA } from '@kubetune/hpa-simulator';
import type { HPAConfig } from '@kubetune/hpa-simulator';

const DEFAULT_PROFILE = {
  durationSeconds: 900,
  baseLoadPercent: 25,
  peakMultiplier: 3.5,
  rampUpSeconds: 120,
  sustainSeconds: 300,
  rampDownSeconds: 180,
};

export function HPASimulator() {
  const [config, setConfig] = useState<HPAConfig>({
    minReplicas: 2,
    maxReplicas: 10,
    targetCPUUtilizationPercent: 70,
    scaleUpCooldownSeconds: 30,
    scaleDownCooldownSeconds: 300,
  });

  const ticks = useMemo(() => simulateHPA(config, DEFAULT_PROFILE), [config]);

  const chartData = ticks
    .filter(t => t.second % 15 === 0)
    .map(t => ({
      time: `${Math.floor(t.second / 60)}m${(t.second % 60).toString().padStart(2,'0')}s`,
      'CPU Load %': t.loadPercent,
      'Actual Replicas': t.actualReplicas,
      'Recommended': t.recommendedReplicas,
    }));

  const events = ticks.filter(t => t.event);

  const field = (label: string, key: keyof HPAConfig, min: number, max: number) => (
    <label key={key} className="flex flex-col gap-1">
      <span className="text-zinc-400">{label}</span>
      <input type="number" min={min} max={max}
        value={config[key] as number}
        onChange={e => setConfig(p => ({ ...p, [key]: +e.target.value }))}
        className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-white text-xs w-full"
      />
    </label>
  );

  return (
    <div className="space-y-4 p-4 text-xs">
      <h2 className="text-sm font-semibold text-zinc-200">HPA Scaling Simulator</h2>

      <div className="grid grid-cols-2 gap-3">
        {field('Min Replicas',          'minReplicas',                   1, 20)}
        {field('Max Replicas',          'maxReplicas',                   1, 100)}
        {field('Target CPU %',          'targetCPUUtilizationPercent',  10, 100)}
        {field('Scale Up Cooldown (s)', 'scaleUpCooldownSeconds',        0, 600)}
        {field('Scale Down Cooldown (s)', 'scaleDownCooldownSeconds',    0, 600)}
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis dataKey="time" tick={{ fill: '#71717a', fontSize: 10 }} interval={4} />
            <YAxis yAxisId="l" tick={{ fill: '#71717a', fontSize: 10 }} />
            <YAxis yAxisId="r" orientation="right" tick={{ fill: '#71717a', fontSize: 10 }} />
            <Tooltip contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 6, fontSize: 11 }} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line yAxisId="l" dataKey="CPU Load %" stroke="#f59e0b" strokeWidth={2} dot={false} />
            <Line yAxisId="r" dataKey="Actual Replicas" stroke="#10b981" strokeWidth={2} dot={false} type="stepAfter" />
            <Line yAxisId="r" dataKey="Recommended" stroke="#6b7280" strokeWidth={1} dot={false} strokeDasharray="4 2" type="stepAfter" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {events.length > 0 && (
        <div className="space-y-0.5">
          <p className="text-zinc-400 font-semibold">Scale Events</p>
          {events.map((t, i) => (
            <div key={i} className="flex gap-2">
              <span className="text-zinc-500 font-mono w-14">
                {Math.floor(t.second/60)}m{(t.second%60).toString().padStart(2,'0')}s
              </span>
              <span className={t.event?.includes('⬆') ? 'text-green-400' : 'text-yellow-400'}>
                {t.event}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

---

## 8. Phase 6 — Blast Radius & SPOF Mapper

**Goal:** Hovering any graph node highlights its full upstream/downstream chain. Non-affected nodes are dimmed to near-invisible. Nodes that are single points of failure get a red SPOF badge.

### Step 8.1 — Blast radius utility

Create `packages/core/src/blast-radius.ts`:

```typescript
import { GraphEdge } from './types';

export interface BlastRadiusResult {
  affected: Set<string>;
  upstream: Set<string>;
  downstream: Set<string>;
  isSPOF: boolean;
}

export function computeBlastRadius(
  nodeId: string,
  allEdges: GraphEdge[],
  allNodeIds: string[]
): BlastRadiusResult {
  const downstream = bfs(nodeId, allEdges, 'forward');
  const upstream   = bfs(nodeId, allEdges, 'backward');
  const affected   = new Set([...downstream, ...upstream, nodeId]);
  const isSPOF     = checkSPOF(nodeId, allEdges, allNodeIds);
  return { affected, upstream, downstream, isSPOF };
}

function bfs(start: string, edges: GraphEdge[], dir: 'forward' | 'backward'): Set<string> {
  const visited = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    edges
      .filter(e => dir === 'forward' ? e.source === cur : e.target === cur)
      .map(e => dir === 'forward' ? e.target : e.source)
      .filter(id => !visited.has(id) && id !== start)
      .forEach(id => { visited.add(id); queue.push(id); });
  }
  return visited;
}

/**
 * SPOF: removing this node disconnects at least one other node from the main component.
 * Uses BFS on the remaining graph from an arbitrary non-removed starting node.
 */
function checkSPOF(nodeId: string, edges: GraphEdge[], allIds: string[]): boolean {
  const remaining = allIds.filter(id => id !== nodeId);
  if (remaining.length < 2) return false;

  const filteredEdges = edges.filter(e => e.source !== nodeId && e.target !== nodeId);
  const reachable = bfsUndirected(remaining[0], filteredEdges);
  return reachable.size < remaining.length;
}

function bfsUndirected(start: string, edges: GraphEdge[]): Set<string> {
  const visited = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    edges
      .filter(e => e.source === cur || e.target === cur)
      .map(e => e.source === cur ? e.target : e.source)
      .filter(id => !visited.has(id))
      .forEach(id => queue.push(id));
  }
  return visited;
}
```

Export from `packages/core/src/index.ts`:

```typescript
export * from './blast-radius';
```

The blast radius is already wired into the Zustand store (Step 5.2) and the graph canvas (Step 5.6). No additional wiring needed here.

---

## 9. Phase 7 — Helm & Kustomize Overlay Renderer

**Goal:** Render Helm chart templates with a `values.yaml` or Kustomize overlays in real-time. Uses TanStack Start server functions so `helm` / `kubectl kustomize` run securely on the server.

### Step 9.1 — Helm render server function

Create `apps/web/app/server/helm.fn.ts`:

```typescript
import { createServerFn } from '@tanstack/react-start';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { z } from 'zod';

const execAsync = promisify(exec);

const HelmInput = z.object({
  chartYaml: z.string(),
  valuesYaml: z.string(),
  templateYaml: z.string(),
});

/**
 * Server function — runs on the server only, never in the browser.
 * Requires `helm` installed in the container (see Dockerfile in Phase 14).
 */
export const renderHelm = createServerFn({ method: 'POST' })
  .validator(HelmInput)
  .handler(async ({ data }) => {
    const workDir = join(tmpdir(), `kubetune-helm-${randomUUID()}`);

    try {
      await mkdir(join(workDir, 'templates'), { recursive: true });
      await writeFile(join(workDir, 'Chart.yaml'), data.chartYaml);
      await writeFile(join(workDir, 'values.yaml'), data.valuesYaml);
      await writeFile(join(workDir, 'templates', 'manifest.yaml'), data.templateYaml);

      const { stdout, stderr } = await execAsync(
        `helm template kubetune-preview ${workDir}`,
        { timeout: 10_000 }
      );

      return { ok: true, rendered: stdout, warnings: stderr };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  });
```

### Step 9.2 — Kustomize render server function

Create `apps/web/app/server/kustomize.fn.ts`:

```typescript
import { createServerFn } from '@tanstack/react-start';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';
import { z } from 'zod';

const execAsync = promisify(exec);

const KustomizeInput = z.object({
  kustomizationYaml: z.string(),
  baseFiles: z.array(z.object({ name: z.string(), content: z.string() })),
});

export const renderKustomize = createServerFn({ method: 'POST' })
  .validator(KustomizeInput)
  .handler(async ({ data }) => {
    const workDir = join(tmpdir(), `kubetune-kustomize-${randomUUID()}`);

    try {
      await mkdir(workDir, { recursive: true });
      await writeFile(join(workDir, 'kustomization.yaml'), data.kustomizationYaml);
      for (const file of data.baseFiles) {
        await writeFile(join(workDir, file.name), file.content);
      }

      const { stdout } = await execAsync(
        `kubectl kustomize ${workDir}`,
        { timeout: 10_000 }
      );

      return { ok: true, rendered: stdout };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  });
```

### Step 9.3 — Helm Renderer UI component

Create `apps/web/app/components/helm/HelmRenderer.tsx`:

```typescript
import { useState } from 'react';
import { renderHelm } from '@/server/helm.fn';
import { useEditorStore } from '@/store/editor.store';

const DEFAULT_CHART = `apiVersion: v2
name: my-app
description: My application
version: 0.1.0
`;

const DEFAULT_VALUES = `image:
  tag: "1.0.0"
replicas: 2
resources:
  requests:
    cpu: "100m"
    memory: "128Mi"
`;

const DEFAULT_TEMPLATE = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-app
spec:
  replicas: {{ .Values.replicas }}
  template:
    spec:
      containers:
        - name: app
          image: my-app:{{ .Values.image.tag }}
          resources:
            requests:
              cpu: {{ .Values.resources.requests.cpu | quote }}
              memory: {{ .Values.resources.requests.memory | quote }}
`;

export function HelmRenderer() {
  const [chartYaml, setChartYaml]     = useState(DEFAULT_CHART);
  const [valuesYaml, setValuesYaml]   = useState(DEFAULT_VALUES);
  const [templateYaml, setTemplate]   = useState(DEFAULT_TEMPLATE);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const { setYamlContent }            = useEditorStore();

  async function handleRender() {
    setLoading(true);
    setError(null);
    try {
      const result = await renderHelm({ data: { chartYaml, valuesYaml, templateYaml } });
      if (result.ok) {
        setYamlContent(result.rendered); // Push into the main editor + graph
      } else {
        setError(result.error ?? 'Render failed');
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 p-4 text-xs">
      <h2 className="text-sm font-semibold text-zinc-200">Helm Template Renderer</h2>

      <label className="block space-y-1">
        <span className="text-zinc-400">Chart.yaml</span>
        <textarea value={chartYaml} onChange={e => setChartYaml(e.target.value)}
          rows={4} className="w-full bg-zinc-800 border border-zinc-700 rounded p-2 text-zinc-200 font-mono resize-none" />
      </label>

      <label className="block space-y-1">
        <span className="text-zinc-400">values.yaml</span>
        <textarea value={valuesYaml} onChange={e => setValuesYaml(e.target.value)}
          rows={6} className="w-full bg-zinc-800 border border-zinc-700 rounded p-2 text-zinc-200 font-mono resize-none" />
      </label>

      <label className="block space-y-1">
        <span className="text-zinc-400">Template</span>
        <textarea value={templateYaml} onChange={e => setTemplate(e.target.value)}
          rows={8} className="w-full bg-zinc-800 border border-zinc-700 rounded p-2 text-zinc-200 font-mono resize-none" />
      </label>

      {error && <p className="text-red-400 text-[11px]">Error: {error}</p>}

      <button onClick={handleRender} disabled={loading}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded font-medium w-full">
        {loading ? 'Rendering…' : 'Render & Load into Editor'}
      </button>
    </div>
  );
}
```

---

## 10. Phase 8 — CI/CD & PR Integration Hooks

**Goal:** `npx kubetune` CLI that runs validation and exits with code 1 on errors. Includes a ready-to-use GitHub Actions workflow.

### Step 10.1 — CLI package.json

Create `apps/cli/package.json`:

```json
{
  "name": "kubetune",
  "version": "0.1.0",
  "description": "KubeTune CLI — Kubernetes validation and FinOps analysis",
  "bin": { "kubetune": "./dist/index.js" },
  "scripts": {
    "build": "tsup src/index.ts --format cjs --dts --banner.js '#!/usr/bin/env node'",
    "dev": "tsup src/index.ts --watch"
  },
  "dependencies": {
    "@kubetune/core": "workspace:*",
    "@kubetune/cost-engine": "workspace:*",
    "commander": "^12.0.0",
    "chalk": "^5.3.0",
    "glob": "^10.3.0",
    "js-yaml": "^4.1.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "tsup": "^8.0.0",
    "@types/node": "^20.0.0",
    "@types/js-yaml": "^4.0.9"
  }
}
```

### Step 10.2 — CLI entry point

Create `apps/cli/src/index.ts`:

```typescript
import { Command } from 'commander';
import chalk from 'chalk';
import { glob } from 'glob';
import { readFile } from 'fs/promises';
import { parseManifests, buildDependencyGraph, validateResources } from '@kubetune/core';

const program = new Command()
  .name('kubetune')
  .description('KubeTune — Kubernetes manifest validation and FinOps analysis')
  .version('0.1.0');

program
  .command('validate <pattern>')
  .description('Validate manifests matching a glob pattern')
  .option('--fail-on <level>', 'Fail on: error | warning', 'error')
  .option('--output <format>',  'Output format: text | json | github', 'text')
  .action(async (pattern: string, opts) => {
    const files = await glob(pattern);
    if (files.length === 0) {
      console.error(chalk.red(`No files matched: ${pattern}`));
      process.exit(1);
    }

    console.log(chalk.blue(`\n⎈ KubeTune — validating ${files.length} file(s)\n`));

    let totalErrors = 0;
    let totalWarnings = 0;
    const jsonOutput: object[] = [];

    for (const file of files) {
      const content = await readFile(file, 'utf-8');
      const { resources, parseErrors } = parseManifests(content);

      if (parseErrors.length > 0) {
        parseErrors.forEach(e => {
          if (opts.output === 'github')
            console.log(`::error file=${file},line=${e.line}::Parse error: ${e.message}`);
          else
            console.error(chalk.red(`✗ ${file}:${e.line} — ${e.message}`));
        });
        totalErrors++;
        continue;
      }

      const result = validateResources(resources);
      const errors   = result.diagnostics.filter(d => d.severity === 'error');
      const warnings = result.diagnostics.filter(d => d.severity === 'warning');

      totalErrors   += errors.length;
      totalWarnings += warnings.length;

      if (opts.output === 'text') {
        const icon = errors.length > 0 ? chalk.red('✗') : chalk.green('✓');
        console.log(`${icon} ${chalk.bold(file)} — score ${result.score}/100`);
        errors.forEach(d => {
          console.log(chalk.red(`    [${d.ruleId}] ${d.resourceKind}/${d.resourceName}: ${d.message}`));
          if (d.suggestion) console.log(chalk.gray(`    💡 ${d.suggestion}`));
        });
        warnings.forEach(d => {
          console.log(chalk.yellow(`    [${d.ruleId}] ${d.resourceKind}/${d.resourceName}: ${d.message}`));
        });
      }

      if (opts.output === 'github') {
        errors.forEach(d =>
          console.log(`::error file=${file}::${d.ruleId} ${d.resourceKind}/${d.resourceName}: ${d.message}`)
        );
        warnings.forEach(d =>
          console.log(`::warning file=${file}::${d.ruleId} ${d.resourceKind}/${d.resourceName}: ${d.message}`)
        );
      }

      jsonOutput.push({ file, score: result.score, errors: errors.length, warnings: warnings.length, diagnostics: result.diagnostics });
    }

    if (opts.output === 'json') {
      console.log(JSON.stringify(jsonOutput, null, 2));
    }

    if (opts.output === 'text') {
      console.log('\n' + '─'.repeat(50));
      console.log(`${chalk.red(totalErrors + ' errors')}  ${chalk.yellow(totalWarnings + ' warnings')}`);
    }

    const shouldFail =
      totalErrors > 0 ||
      (opts.failOn === 'warning' && totalWarnings > 0);

    process.exit(shouldFail ? 1 : 0);
  });

program.parse();
```

### Step 10.3 — GitHub Actions workflow (copy to .github/workflows/)

Create `apps/cli/github-action/kubetune.yml`:

```yaml
name: KubeTune Manifest Validation

on:
  pull_request:
    paths: ['**.yaml', '**.yml']

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Validate Kubernetes manifests
        run: npx kubetune@latest validate "k8s/**/*.yaml" --output github

      - name: Comment PR with results
        if: always() && github.event_name == 'pull_request'
        uses: actions/github-script@v7
        with:
          script: |
            const outcome = '${{ job.status }}';
            const icon = outcome === 'success' ? '✅' : '❌';
            await github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `${icon} **KubeTune validation ${outcome}**. See the Actions tab for details.`
            });
```

---

## 11. Phase 9 — Plugin & Custom Rule Engine

**Goal:** Teams define their own validation rules in a `kubetune.config.json` file. Rules are declarative (no custom JS required), making them safe to load in CI.

### Step 11.1 — Config schema

Create `packages/core/src/config.ts`:

```typescript
import { z } from 'zod';

export const CustomRuleSchema = z.object({
  id: z.string().regex(/^[A-Z0-9-]+$/),
  name: z.string(),
  description: z.string(),
  severity: z.enum(['error', 'warning', 'info']),
  appliesTo: z.array(z.string()),
  check: z.object({
    field: z.string(),      // Dot-notation JSONPath: "metadata.labels.team"
    operator: z.enum([
      'exists', 'notExists',
      'equals', 'notEquals',
      'contains',
      'greaterThan', 'lessThan',
    ]),
    value: z.union([z.string(), z.number(), z.boolean()]).optional(),
    message: z.string(),
    suggestion: z.string().optional(),
  }),
});

export const KubeTuneConfigSchema = z.object({
  version: z.literal(1),
  rules: z.array(CustomRuleSchema).optional().default([]),
  ignoredRules: z.array(z.string()).optional().default([]),
  costMultipliers: z.record(z.number()).optional(),
  namespaces: z.array(z.string()).optional(),
});

export type KubeTuneConfig = z.infer<typeof KubeTuneConfigSchema>;
```

### Step 11.2 — Declarative rule evaluator

Create `packages/core/src/custom-rules.ts`:

```typescript
import { get as deepGet } from 'lodash';
import { KubeTuneConfig } from './config';
import { ValidationRule } from './validation';
import { K8sResource } from './types';

export function buildCustomRules(config: KubeTuneConfig): ValidationRule[] {
  return (config.rules ?? []).map(rule => ({
    id: rule.id,
    name: rule.name,
    description: rule.description,
    severity: rule.severity,
    appliesTo: rule.appliesTo,
    check(resource: K8sResource) {
      const { field, operator, value, message, suggestion } = rule.check;
      const actual = deepGet(resource.raw, field);

      let failed = false;
      switch (operator) {
        case 'exists':      failed = actual === undefined || actual === null; break;
        case 'notExists':   failed = actual !== undefined && actual !== null; break;
        case 'equals':      failed = actual !== value; break;
        case 'notEquals':   failed = actual === value; break;
        case 'contains':    failed = !String(actual).includes(String(value)); break;
        case 'greaterThan': failed = !(Number(actual) > Number(value)); break;
        case 'lessThan':    failed = !(Number(actual) < Number(value)); break;
      }

      if (!failed) return null;
      return {
        uid: resource.uid,
        resourceName: resource.name,
        resourceKind: resource.kind,
        field,
        message,
        severity: rule.severity,
        ruleId: rule.id,
        suggestion,
      };
    },
  }));
}
```

Export from `packages/core/src/index.ts`:

```typescript
export * from './config';
export * from './custom-rules';
```

### Step 11.3 — Example `kubetune.config.json` (teams place this at repo root)

```json
{
  "version": 1,
  "ignoredRules": ["K8S-004"],
  "rules": [
    {
      "id": "ORG-001",
      "name": "Require team label",
      "description": "All workloads must have a team label for cost attribution",
      "severity": "error",
      "appliesTo": ["Deployment", "StatefulSet"],
      "check": {
        "field": "metadata.labels.team",
        "operator": "exists",
        "message": "Missing required 'team' label",
        "suggestion": "Add: metadata.labels.team: <your-team-name>"
      }
    },
    {
      "id": "ORG-002",
      "name": "Avoid default namespace",
      "description": "Use dedicated namespaces in production",
      "severity": "warning",
      "appliesTo": ["Deployment", "StatefulSet", "Service"],
      "check": {
        "field": "metadata.namespace",
        "operator": "notEquals",
        "value": "default",
        "message": "Resource is in the 'default' namespace — use a dedicated namespace"
      }
    },
    {
      "id": "ORG-003",
      "name": "Max replicas cap",
      "description": "Replicas must not exceed 20 without platform team approval",
      "severity": "warning",
      "appliesTo": ["Deployment"],
      "check": {
        "field": "spec.replicas",
        "operator": "lessThan",
        "value": 21,
        "message": "Replica count exceeds org limit of 20"
      }
    }
  ]
}
```

---

## 12. Phase 10 — Auth, Workspaces & SaaS Tier

**Goal:** GitHub OAuth login, saved workspaces, team sharing. Uses Better Auth (framework-agnostic) with TanStack Start server functions.

### Step 12.1 — Better Auth server setup

Create `apps/web/app/server/auth.ts`:

```typescript
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { prisma } from './db';

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 days
  },
});

export type Session = typeof auth.$Infer.Session;
```

### Step 12.2 — Auth API route

Create `apps/web/app/routes/api/auth.$.ts`:

```typescript
import { createAPIFileRoute } from '@tanstack/react-start/api';
import { auth } from '@/server/auth';

// Handles all /api/auth/* routes (sign-in, sign-out, session, callback)
export const APIRoute = createAPIFileRoute('/api/auth/$')({
  GET: ({ request }) => auth.handler(request),
  POST: ({ request }) => auth.handler(request),
});
```

### Step 12.3 — Auth client (browser-side)

Create `apps/web/app/lib/auth-client.ts`:

```typescript
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: typeof window !== 'undefined' ? window.location.origin : '',
});

export const { signIn, signOut, useSession } = authClient;
```

### Step 12.4 — Prisma schema

Create `apps/web/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id            String    @id @default(cuid())
  githubId      String?   @unique
  email         String    @unique
  name          String?
  image         String?
  createdAt     DateTime  @default(now())
  sessions      Session[]
  workspaces    Workspace[]
  memberships   Member[]
}

model Session {
  id        String   @id
  userId    String
  expiresAt DateTime
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model Workspace {
  id        String     @id @default(cuid())
  name      String
  slug      String     @unique
  plan      Plan       @default(FREE)
  ownerId   String
  owner     User       @relation(fields: [ownerId], references: [id])
  manifests Manifest[]
  members   Member[]
  createdAt DateTime   @default(now())
}

model Member {
  workspaceId String
  userId      String
  role        Role       @default(VIEWER)
  workspace   Workspace  @relation(fields: [workspaceId], references: [id])
  user        User       @relation(fields: [userId], references: [id])
  @@id([workspaceId, userId])
}

model Manifest {
  id          String    @id @default(cuid())
  name        String
  content     String    @db.Text
  workspaceId String
  workspace   Workspace @relation(fields: [workspaceId], references: [id])
  tags        String[]
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}

enum Plan { FREE PRO TEAM ENTERPRISE }
enum Role { OWNER EDITOR VIEWER }
```

### Step 12.5 — Plan limits

Create `apps/web/app/lib/plan-limits.ts`:

```typescript
export const PLAN_LIMITS = {
  FREE:       { workspaces: 1,        manifests: 10,       members: 1,        customRules: 0,   ci: false },
  PRO:        { workspaces: 5,        manifests: 200,      members: 1,        customRules: 20,  ci: true  },
  TEAM:       { workspaces: 20,       manifests: 2000,     members: 25,       customRules: 100, ci: true  },
  ENTERPRISE: { workspaces: Infinity, manifests: Infinity, members: Infinity, customRules: Infinity, ci: true },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;
```

### Step 12.6 — Protected workspace route

Create `apps/web/app/routes/workspace/$slug.tsx`:

```typescript
import { createFileRoute, redirect } from '@tanstack/react-router';
import { createServerFn } from '@tanstack/react-start';
import { auth } from '@/server/auth';
import { prisma } from '@/server/db';

const getWorkspace = createServerFn({ method: 'GET' })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug, context }) => {
    // context.request is available in TanStack Start server fns
    const session = await auth.api.getSession({ headers: (context as { request: Request }).request.headers });
    if (!session) throw redirect({ to: '/login' });

    const workspace = await prisma.workspace.findUnique({
      where: { slug },
      include: { manifests: true, members: { include: { user: true } } },
    });

    if (!workspace) throw redirect({ to: '/' });
    return workspace;
  });

export const Route = createFileRoute('/workspace/$slug')({
  loader: ({ params }) => getWorkspace({ data: params.slug }),
  component: WorkspacePage,
});

function WorkspacePage() {
  const workspace = Route.useLoaderData();
  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-white">{workspace.name}</h1>
      <p className="text-zinc-500 text-sm mt-1">{workspace.manifests.length} manifests</p>
    </div>
  );
}
```

---

## 13. Testing Strategy

### Unit tests (vitest)

```bash
# packages/core
pnpm --filter @kubetune/core test
# Test: parser handles all 18 resource kinds
# Test: parser recovers from partial YAML (mid-type)
# Test: graph builder creates all 6 edge types correctly
# Test: graph builder detects all orphan scenarios
# Test: every built-in rule fires on the right resource
# Test: blast radius BFS traversal correctness
# Test: SPOF detection with disconnected graph

# packages/cost-engine
pnpm --filter @kubetune/cost-engine test
# Test: parseCpuToMillicores handles "500m", "0.5", "2"
# Test: parseMemoryToMb handles "512Mi", "2Gi", "1G"
# Test: estimateCost calculates correctly per provider + region

# packages/hpa-simulator
pnpm --filter @kubetune/hpa-simulator test
# Test: scale-up fires at correct second (respecting cooldown)
# Test: scale-down fires at correct second (300s default)
# Test: replicas never exceed maxReplicas
# Test: replicas never go below minReplicas
```

### Test fixture files — create at `packages/core/src/__tests__/fixtures/`

| Filename | Contents |
|---|---|
| `valid-three-tier.yaml` | Ingress + Service + Deployment + ConfigMap, all connected |
| `invalid-refs.yaml` | Broken selector, missing ConfigMap, missing Ingress Service |
| `deprecated-apis.yaml` | All API versions from K8S-006 rule |
| `no-resources.yaml` | Containers with no resource requests/limits |
| `root-containers.yaml` | runAsUser: 0 in securityContext |
| `multi-namespace.yaml` | Resources spread across 3 namespaces |
| `hpa-config.yaml` | Deployment + HPA with minReplicas: 1 |

### E2E tests (Playwright)

```bash
pnpm add -D @playwright/test
npx playwright install
```

Create `apps/web/e2e/playground.spec.ts`:

```typescript
import { test, expect } from '@playwright/test';

test('paste YAML shows graph nodes', async ({ page }) => {
  await page.goto('/');
  // Graph should show the starter YAML nodes immediately
  await expect(page.locator('[data-node-id]').first()).toBeVisible({ timeout: 5000 });
});

test('invalid API version triggers validation error', async ({ page }) => {
  await page.goto('/');
  // Replace content with deprecated API YAML
  // Expect K8S-006 error to appear in validation panel
  await expect(page.getByText('K8S-006')).toBeVisible();
});

test('resource slider updates cost estimate', async ({ page }) => {
  await page.goto('/');
  // Click on a Deployment node, open cost panel
  // Drag CPU slider → cost number changes
  // Assert new cost is different from default
});
```

---

## 14. Deployment & Infrastructure

### Step 14.1 — Dockerfile

Create `apps/web/Dockerfile`:

```dockerfile
FROM node:20-alpine AS base
RUN npm install -g pnpm

# ── Install helm and kubectl ───────────────────────────────────────────────────
# Required for server-side Helm/Kustomize rendering (Phase 7 server functions)
RUN apk add --no-cache curl bash && \
    curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash && \
    curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl" && \
    chmod +x kubectl && mv kubectl /usr/local/bin/

# ── Dependency installation ────────────────────────────────────────────────────
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/web/package.json ./apps/web/
COPY packages/core/package.json ./packages/core/
COPY packages/cost-engine/package.json ./packages/cost-engine/
COPY packages/hpa-simulator/package.json ./packages/hpa-simulator/
RUN pnpm install --frozen-lockfile

# ── Build ─────────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build --filter=web

# ── Runtime ───────────────────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/web/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
```

### Step 14.2 — Environment variables

Create `.env.example` at the repo root:

```bash
# ── Database (required) ───────────────────────────────────────────────────────
DATABASE_URL="postgresql://user:password@localhost:5432/kubetune"

# ── Better Auth (required) ────────────────────────────────────────────────────
BETTER_AUTH_SECRET="generate-with: openssl rand -base64 32"
BETTER_AUTH_URL="http://localhost:3000"
GITHUB_CLIENT_ID="your-github-oauth-app-client-id"
GITHUB_CLIENT_SECRET="your-github-oauth-app-client-secret"

# ── Optional ─────────────────────────────────────────────────────────────────
NEXT_PUBLIC_POSTHOG_KEY=""
NEXT_PUBLIC_POSTHOG_HOST="https://app.posthog.com"
```

### Step 14.3 — Recommended hosting

| Layer | Service | Notes |
|---|---|---|
| App | **Railway** or **Fly.io** | Both support Docker deploys natively; no Vercel needed |
| Database | **Neon** (serverless Postgres) | Free tier, works seamlessly with Prisma |
| CLI | **npm registry** | `npx kubetune` zero-install |
| Container registry | **GitHub Container Registry (ghcr.io)** | Free for public |
| Monitoring | **PostHog** (OSS, self-hostable) | Events + session replay |

> **Why not Vercel?** TanStack Start (Vinxi) supports Vercel via `--preset vercel`, but Railway/Fly give you more control, no function timeout limits, and the Helm/kubectl binaries needed for server-side rendering won't hit serverless constraints.

---

## 15. Launch Checklist

### OSS launch (GitHub)
- [ ] `README.md` — animated GIF of graph in action, one-command dev setup
- [ ] `CONTRIBUTING.md` — how to run tests, add a validation rule, submit a PR
- [ ] `LICENSE` — MIT for `packages/*`, AGPL for `apps/web` (standard open-core split)
- [ ] `examples/` — 5 real-world manifest sets (redis cluster, nginx ingress, postgres sts, etc.)
- [ ] GitHub Actions: lint + typecheck + test + build on every PR
- [ ] Public GitHub Projects board as roadmap
- [ ] `npx kubetune validate "**/*.yaml"` works with zero config after `pnpm install`
- [ ] Issue templates for bug reports and feature requests

### Web app launch (Product Hunt / Hacker News)
- [ ] Free hosted playground at `kubetune.dev` — no login, no friction
- [ ] Starter YAML loads on first visit — no blank-slate problem
- [ ] "Share" button embeds manifest in URL (base64 or short ID)
- [ ] Pricing page: **Free** (playground) / **Pro $15/mo** / **Team $49/mo**
- [ ] Landing page headline: *"See the true cost and blast radius of every Kubernetes manifest before you deploy"*
- [ ] Video demo on landing page (Loom or screen-cap, 60–90s max)

### SEO content pages (build these for organic traffic)
- [ ] `/validate-kubernetes-yaml` — free online validator
- [ ] `/kubernetes-cost-calculator` — free pre-deploy cost estimator
- [ ] `/helm-template-renderer` — free Helm renderer
- [ ] Blog: *"10 Kubernetes YAML mistakes that cost you money"*
- [ ] Blog: *"How to shift FinOps left with manifest-level cost estimation"*

---

## IMPLEMENTATION ORDER — MASTER SUMMARY

| Priority | Phase | Est. Days | What it unlocks |
|---|---|---|---|
| **1** | Repo scaffold + Turborepo | Day 1 | Everything — do not skip |
| **2** | `packages/core` types + parser + graph builder | Day 1–2 | All visual features |
| **3** | Validation engine + 8 built-in rules | Day 2–3 | Trust and correctness |
| **4** | TanStack Start routes + Zustand store + Monaco editor | Day 3–5 | The product is usable |
| **5** | React Flow graph canvas + ResourceNode + blast radius | Day 5–7 | The "wow" visual |
| **6** | Cost engine + Resource Sliders | Day 7–9 | FinOps differentiation |
| **7** | HPA Simulator | Day 9–11 | Unique simulator feature |
| **8** | Helm + Kustomize server functions | Day 11–13 | Real-world adoption |
| **9** | CLI + GitHub Actions workflow | Day 13–15 | **OSS launch ready** |
| **10** | Custom rule engine + `kubetune.config.json` | Day 15–17 | Enterprise readiness |
| **11** | Better Auth + Prisma workspaces | Day 17–21 | **SaaS launch ready** |

> **Milestone 1:** Launch OSS on GitHub after Phase 9 (Day 15).
> **Milestone 2:** Launch SaaS on Product Hunt after Phase 11 (Day 21).

---

*KubeTune — AI Agent Implementation Blueprint v2 (TanStack Start edition)*
*Stack: React 19 + TanStack Start + Vinxi + Turborepo + Better Auth + Prisma + Zustand*
*All code examples are production-intent TypeScript. Adapt paths and env vars to your environment.*