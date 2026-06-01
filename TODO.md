# KubeTune — Comprehensive Task Plan

> **Goal:** Build the definitive Kubernetes Design Lab that eliminates manual YAML headaches, visualizes infrastructure intuitively, and shifts FinOps left — all in one interactive tool.
>
> **Priority Legend:** P0 = Critical (blocks core value), P1 = High (main differentiators), P2 = Medium (polish & completeness), P3 = Nice-to-have (community/enterprise)
>
> **Status:** `[ ]` = Not started, `[~]` = Partial, `[x]` = Done

---

## TECHNOLOGY DECISIONS

> These are locked-in architecture decisions. Every contributor must understand these before modifying visualization code.

| Component | Technology | Why |
|-----------|-----------|-----|
| **Topology graph** | **Cytoscape.js** | Purpose-built for network/graph theory. 20+ layout algorithms (dagre, cose, concentric, breadthfirst). Compound nodes for grouping. Handles 1000+ nodes. Smart edge routing (orthogonal, metro, bezier). Canvas-based rendering for performance. Battle-tested in bioinformatics and network monitoring tools. |
| **Architecture diagram** | **Custom SVG renderer** | K8s architecture diagrams are layered documents, not graphs. No library produces clean layered architecture views — build from scratch with SVG. Produces exportable, documentation-quality diagrams. |
| **3D cluster view** | **React Three Fiber (Three.js)** | WebGL 3D engine. Orbit controls. Materials, lighting, animations. Used by VpK for K8s 3D visualization. Wow factor for demos and stakeholder presentations. |
| **File explorer** | **react-arborist** | Purpose-built tree component with drag-drop, search, multi-select, keyboard navigation. Better than building from scratch. |
| **Command palette** | **cmdk** | Standard command palette library (used by Vercel, Linear). Cmd+K pattern. |
| **YAML editor** | **Monaco Editor** | Keep. Best code editor. K8s-aware syntax highlighting. |
| **Charts (cost, HPA)** | **Recharts** | Keep. Good enough for the charts we need. |
| **Forms/panels** | **React + Tailwind** | Keep. Standard UI components. |

### Why NOT React Flow

React Flow is a **flowchart/workflow** library. K8s infrastructure is **not a flowchart** — it's a distributed system topology. Specific problems:

- Forces left-to-right flow mental model. K8s topology is a network, not a process
- No smart edge routing. Edges overlap and cross on complex graphs
- No built-in layout algorithms. You must manually position or write your own
- HTML-based nodes degrade at ~200 nodes. Cytoscape handles 1000+
- No compound/group nodes. Can't group Pods inside Deployments natively
- All edges look the same (just different colors). No curve style differentiation
- Designed for workflow builders (Zapier, n8n), not infrastructure visualization

### Migration Note

The current codebase uses `@xyflow/react` for the dependency graph. This must be fully replaced with Cytoscape.js. Affected files: `DependencyGraph.tsx`, `ResourceNode.tsx`, all edge/node mapping in the store, minimap, controls, background. React Flow's `useNodesState`/`useEdgesState` hooks must be replaced with Cytoscape's `cy.add()`/`cy.remove()` API. The `nodeTypes` custom component pattern must be replaced with Cytoscape node styling (CSS or style objects). Estimated effort: 2-3 days for a developer familiar with both libraries.

---

## PHASE A0 — ENGINE INTEGRATION & MIGRATION

> **PREREQUISITE:** Nothing in Phase B, C, or the visual builder works until these are done. Install libraries, remove React Flow, wire up Cytoscape as the primary rendering engine.

### A0.1. Dependency Installation

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| A0.1.1 | `pnpm add cytoscape cytoscape-dagre cytoscape-cose-bilkent` | [ ] | **P0** | Cytoscape core + layout plugins |
| A0.1.2 | `pnpm add @react-three/fiber @react-three/drei three` | [ ] | **P1** | Three.js for 3D view |
| A0.1.3 | `pnpm add -D @types/three` | [ ] | **P1** | TypeScript types for Three.js |
| A0.1.4 | `pnpm add react-arborist` | [ ] | **P0** | File tree component |
| A0.1.5 | `pnpm add cmdk` | [ ] | **P1** | Command palette |
| A0.1.6 | `pnpm remove @xyflow/react` | [ ] | **P0** | Remove React Flow |
| A0.1.7 | Verify all packages resolve and TypeScript compiles clean | [ ] | **P0** | Run `pnpm tsc --noEmit` |

### A0.2. Cytoscape Core Integration

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| A0.2.1 | Create `CytoscapeCanvas.tsx` component wrapping `cytoscape()` | [ ] | **P0** | Core Cytoscape container. Replaces `DependencyGraph.tsx` |
| A0.2.2 | Initialize Cytoscape with empty graph, panzoom, minimap | [ ] | **P0** | Basic interactive canvas |
| A0.2.3 | Port `KIND_COLORS` map to Cytoscape node style objects | [ ] | **P0** | Each K8s kind gets color, icon, label styling |
| A0.2.4 | Port all 5 edge types to Cytoscape edge style objects | [ ] | **P0** | Selector, ingress, env, volume, hpa edges with distinct colors and labels |
| A0.2.5 | Port node click handler → `setSelectedResource()` | [ ] | **P0** | Cytoscape `node:tap` event |
| A0.2.6 | Port node hover handler → `setHoveredResource()` (blast radius) | [ ] | **P0** | Cytoscape `node:mouseover` / `node:mouseout` events |
| A0.2.7 | Port pane click → deselect (`setSelectedResource(null)`) | [ ] | **P0** | Cytoscape `tap` on background |
| A0.2.8 | Implement `fitView` equivalent (Cytoscape `cy.fit()`) | [ ] | **P0** | Auto-zoom to show all nodes |
| A0.2.9 | Implement blast radius dimming via Cytoscape element styling | [ ] | **P0** | `cy.elements().style('opacity', 0.1)` for non-affected |
| A0.2.10 | Remove all `@xyflow/react` imports from codebase | [ ] | **P0** | Grep for `@xyflow` and remove every reference |
| A0.2.11 | Delete `ResourceNode.tsx` (React Flow custom node component) | [ ] | **P0** | Replaced by Cytoscape node styling |
| A0.2.12 | Verify all existing graph functionality works with Cytoscape | [ ] | **P0** | Manual QA: pan, zoom, click, hover, blast radius, minimap |

---

## PHASE A — CORE ENGINE (Foundation Must Work Perfectly)

### A1. YAML Parser & Multi-File Support

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| A1.1 | Parse single YAML document | [x] | — | `parser.ts` works |
| A1.2 | Parse multi-document YAML (`---` separators) | [x] | — | Works |
| A1.3 | Graceful error handling (never throw on malformed YAML) | [x] | — | Returns partial results |
| A1.4 | **File Explorer (VS Code-style sidebar)** | [ ] | **P0** | Tree view using `react-arborist`. All YAML files in workspace. Click to open. Create/rename/delete. #1 missing piece |
| A1.5 | **Multi-file workspace (directory of YAMLs)** | [ ] | **P0** | Load a directory of YAML files, parse all into unified graph. Real projects have 10-50+ files |
| A1.6 | **File tabs (like VS Code)** | [ ] | **P0** | Multiple open files with tab switching, dirty indicators, close buttons |
| A1.7 | **Drag-and-drop YAML import** | [ ] | **P1** | Drop .yaml/.yml files onto editor or file explorer to import |
| A1.8 | **Gitignore-aware file scanning** | [ ] | **P2** | Respect .gitignore patterns when loading directory |
| A1.9 | **YAML file templates (New File wizard)** | [ ] | **P2** | Pre-built templates: Deployment, Service, Ingress, CronJob, StatefulSet, etc. |
| A1.10 | **Auto-detect and merge Helm chart output** | [ ] | **P2** | When Helm chart directory loaded, auto-render templates and merge into graph |
| A1.11 | **File explorer uses react-arborist tree component** | [ ] | **P0** | Not a custom tree — use the library. Drag-drop, search, multi-select, keyboard nav |
| A1.12 | **File tree supports nested directories** | [ ] | **P1** | For Helm charts (templates/), Kustomize (base/, overlays/) |
| A1.13 | **File tree drag-and-drop reorder** | [ ] | **P3** | Reorder files within the tree |
| A1.14 | **File icons by type** | [ ] | **P2** | Different icons for .yaml, .yml, Chart.yaml, kustomization.yaml, values.yaml |

### A2. Dependency Graph

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| A2.1 | Ingress → Service edges | [x] | — | Works |
| A2.2 | Service → Deployment/StatefulSet/DaemonSet edges (matchLabels) | [x] | — | Works |
| A2.3 | Workload → ConfigMap/Secret edges (envFrom + volumes) | [x] | — | Works |
| A2.4 | Workload → PVC edges | [x] | — | Works |
| A2.5 | HPA → Workload edges | [x] | — | Works |
| A2.6 | **RBAC edges: RoleBinding → Role + ServiceAccount** | [ ] | **P1** | Type declared, code missing |
| A2.7 | **NetworkPolicy → Pod edges** | [ ] | **P2** | NetworkPolicy targets pods via podSelector |
| A2.8 | **Service → Endpoints/EndpointSlice edges** | [ ] | **P2** | Shows backing pods explicitly |
| A2.9 | **CronJob → Job → Pod lineage** | [ ] | **P1** | CronJob creates Jobs, Jobs create Pods |
| A2.10 | **Orphan resource highlighting** | [x] | — | Dashed border + label |
| A2.11 | **Edge labels with data flow direction** | [x] | — | "selects", "routes to", "mounts", etc. |
| A2.12 | **Auto-layout algorithm selection** | [ ] | **P1** | Dropdown to pick: dagre (hierarchical), cose (force-directed), concentric (hub-spoke), breadthfirst (tree) |
| A2.13 | **Cytoscape compound nodes: Pods grouped inside Deployments** | [ ] | **P1** | Parent-child grouping. Deployment node contains Pod nodes |
| A2.14 | **Namespace boundary regions** | [ ] | **P2** | Colored containers around namespace groups |
| A2.15 | **Edge type visual differentiation** | [ ] | **P1** | Different curve styles per relationship: orthogonal for ingress, bezier for selector, segments for env/volume |
| A2.16 | **Directed arrows on edges** | [ ] | **P1** | Arrow heads showing data flow direction |
| A2.17 | **Export topology as PNG/SVG** | [ ] | **P2** | Cytoscape built-in `cy.png()` / `cy.svg()` |
| A2.18 | **Print-friendly graph view** | [ ] | **P3** | Clean output for print/PDF |
| A2.19 | **Graph minimap (Cytoscape)** | [ ] | **P0** | Cytoscape minimap extension or custom overlay |
| A2.20 | **Zoom-to-fit with padding** | [ ] | **P0** | `cy.fit()` with padding option |
| A2.21 | **Cytoscape node data attributes for filtering** | [ ] | **P2** | Store kind, namespace, labels as data attributes for filter queries |

### A3. Real-Time Validation

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| A3.1 | 8 built-in validation rules (K8S-001–008) | [x] | — | All implemented |
| A3.2 | Custom rule support via JSON/YAML config | [x] | — | `kubetune.config.json` |
| A3.3 | Monaco inline squiggly markers | [x] | — | Errors/warnings appear in editor |
| A3.4 | Health score bar (0–100) | [x] | — | Color-coded |
| A3.5 | **kubeconform integration** | [ ] | **P1** | Run actual kubeconform (Go binary via WASM or server fn) for real schema validation |
| A3.6 | **OPA/Rego policy engine** | [ ] | **P2** | Execute Rego policies against manifests |
| A3.7 | **Auto-fix suggestions (one-click apply)** | [ ] | **P1** | Click suggestion → auto-insert fix into YAML |
| A3.8 | **Validation rule severity filtering** | [ ] | **P2** | Toggle error/warning/info visibility |
| A3.9 | **Validation rule search** | [ ] | **P3** | Search through rule IDs and messages |
| A3.10 | **Per-resource validation badge on graph nodes** | [ ] | **P2** | Show error/warning count as badge on each Cytoscape node |

### A4. Live Manifest Sync & Diff

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| A4.1 | YAML edit → instant graph re-render | [x] | — | Works via Zustand store |
| A4.2 | YAML edit → instant re-validation | [x] | — | Works |
| A4.3 | **Side-by-side diff view (before/after)** | [ ] | **P1** | Monaco diff editor showing what changed. Pitch promises "diff tracking" but it doesn't exist |
| A4.4 | **Undo/redo history** | [ ] | **P1** | Track edit history, allow stepping back/forward |
| A4.5 | **YAML auto-formatting** | [ ] | **P2** | Auto-indent, fix spacing, normalize quotes |
| A4.6 | **Generated YAML preview panel** | [ ] | **P2** | Clean, formatted, production-ready YAML output separate from editing view |
| A4.7 | **YAML download (single file or zip)** | [ ] | **P2** | Export all files as .tar.gz or individual downloads |
| A4.8 | **Copy-to-clipboard with formatting** | [ ] | **P2** | One-click copy clean YAML |

---

## PHASE B — VISUAL RESOURCE BUILDER (The Killer Feature)

> **This is what makes KubeTune a "Design Lab" not just an editor.**
> Users drag K8s resources onto a Cytoscape canvas, connect them visually, configure properties in a form panel, and get production-ready YAML.

### B1. Visual Canvas (Drag-and-Drop Builder)

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| B1.1 | **Cytoscape canvas with pan/zoom** | [ ] | **P0** | Same engine as topology view. Clean, infinite, smooth |
| B1.2 | **Resource palette (left sidebar)** | [ ] | **P0** | Draggable K8s resource types: Deployment, StatefulSet, DaemonSet, Service, Ingress, ConfigMap, Secret, PVC, HPA, CronJob, Job, NetworkPolicy, ServiceAccount, Role, ClusterRole, RoleBinding, ClusterRoleBinding |
| B1.3 | **Drag resource from palette → Cytoscape node** | [ ] | **P0** | Drop to create new resource node with smart defaults |
| B1.4 | **Cytoscape edge creation via handle-to-handle drag** | [ ] | **P0** | Drag from port to port to create edges (Service→Deployment, Ingress→Service, etc.) |
| B1.5 | **Auto-connect (smart port detection)** | [ ] | **P1** | When connecting Service to Deployment, auto-match labels, auto-set ports, auto-generate selector |
| B1.6 | **Node property panel (right sidebar)** | [ ] | **P0** | Click node → form-based editor for all fields (name, namespace, image, ports, resources, etc.) |
| B1.7 | **Schema-aware form fields** | [ ] | **P1** | Dropdowns for enums, required field markers, inline help text from K8s OpenAPI spec |
| B1.8 | **Resource grouping/stacks** | [ ] | **P2** | Select multiple nodes → group into a "stack" (e.g., "Web App Stack" = Deployment + Service + ConfigMap) |
| B1.9 | **Canvas undo/redo** | [ ] | **P1** | Full undo/redo for canvas operations (Cytoscape elements add/remove) |
| B1.10 | **Canvas auto-save** | [ ] | **P2** | Persist canvas state to localStorage or backend |

### B2. YAML Generation from Visual Builder

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| B2.1 | **Live YAML preview (right panel)** | [ ] | **P0** | As you build on canvas, see generated YAML update in real-time |
| B2.2 | **Generate multi-document YAML** | [ ] | **P0** | Output properly separated `---` documents |
| B2.3 | **Generate Helm chart structure** | [ ] | **P2** | Option to output as Helm chart with values.yaml + templates/ |
| B2.4 | **Generate Kustomize structure** | [ ] | **P2** | Option to output as kustomization.yaml + base resources |
| B2.5 | **Export as downloadable file(s)** | [ ] | **P1** | Download generated YAML or Helm/Kustomize structure |
| B2.6 | **Import existing YAML into canvas** | [ ] | **P1** | Paste or load YAML → auto-populate canvas with nodes and edges |
| B2.7 | **Bidirectional sync (YAML ↔ Canvas)** | [ ] | **P2** | Edit YAML → canvas updates. Edit canvas → YAML updates. Always in sync |

### B3. Pre-Built Resource Templates & Stacks

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| B3.1 | **One-click template: Deployment + Service** | [ ] | **P1** | Most common pattern. Creates both with correct selectors |
| B3.2 | **One-click template: Deployment + Service + Ingress** | [ ] | **P1** | Web app with external access |
| B3.3 | **One-click template: StatefulSet + Headless Service + PVC** | [ ] | **P1** | Database pattern |
| B3.4 | **One-click template: CronJob + ConfigMap** | [ ] | **P1** | Scheduled task pattern |
| B3.5 | **One-click template: Full web stack** | [ ] | **P1** | Ingress + Service + Deployment + ConfigMap + Secret + HPA |
| B3.6 | **One-click template: Monitoring stack** | [ ] | **P2** | Prometheus + Grafana + AlertManager (via Helm values) |
| B3.7 | **One-click template: Ingress + TLS Secret** | [ ] | **P2** | TLS termination pattern |
| B3.8 | **Community template library** | [ ] | **P3** | Users share templates, star/rate them |
| B3.9 | **Stack: Redis (standalone/cluster)** | [ ] | **P2** | Common dependency |
| B3.10 | **Stack: PostgreSQL** | [ ] | **P2** | Common dependency |
| B3.11 | **Stack: MongoDB** | [ ] | **P3** | Common dependency |
| B3.12 | **Stack: Kafka** | [ ] | **P3** | Common dependency |

---

## PHASE C — TOPOLOGY & VISUALIZATION (Multi-Engine)

> **Different views serve different purposes. Each uses the best rendering engine for that specific visualization type.**

### C1. Topology View (Cytoscape.js)

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| C1.1 | Cytoscape canvas with pan/zoom/minimap | [ ] | **P0** | Core topology canvas. Replaces React Flow graph |
| C1.2 | **Dagre layout** (hierarchical left-to-right) | [ ] | **P0** | Default layout. Replaces current column positioning |
| C1.3 | **Cose layout** (force-directed, organic) | [ ] | **P1** | Reveals natural clusters in the resource network |
| C1.4 | **Concentric layout** (hub-and-spoke) | [ ] | **P2** | Ingress at center, Services around, Pods at edge |
| C1.5 | **Breadthfirst layout** (tree from root) | [ ] | **P2** | Ingress → Service → Deployment tree view |
| C1.6 | **Layout algorithm selector dropdown** in graph toolbar | [ ] | **P1** | Switch between dagre/cose/concentric/breadthfirst |
| C1.7 | **Compound nodes: Pods grouped inside Deployments** | [ ] | **P1** | Cytoscape parent-child. Deployment is parent, Pods are children inside it |
| C1.8 | **Namespace boundary regions** | [ ] | **P2** | Colored containers around namespace groups. Visual separation |
| C1.9 | **Edge type differentiation: different curve styles per relationship** | [ ] | **P1** | Orthogonal for ingress, bezier for selector, segments for env/volume, straight for hpa |
| C1.10 | **Directed arrows on edges** showing data flow direction | [ ] | **P1** | Cytoscape `target-arrow-shape` and `target-arrow-color` |
| C1.11 | **Edge labels with Cytoscape built-in label rendering** | [ ] | **P0** | "selects", "routes to", "mounts", "scales", "env from" |
| C1.12 | **Node click → open properties panel + highlight YAML** | [ ] | **P0** | `node:tap` event → `setSelectedResource()` → scroll editor |
| C1.13 | **Node hover → blast radius highlight (BFS on Cytoscape elements)** | [ ] | **P0** | `node:mouseover` → BFS traversal → dim non-affected elements |
| C1.14 | **Node status indicators (colored dots)** | [ ] | **P1** | Green (healthy), yellow (pending), red (error), grey (unknown). Requires simulated or live status |
| C1.15 | **Filter by kind (toggle visibility)** | [ ] | **P2** | Checkboxes: show/hide Deployments, Services, ConfigMaps, etc. Cytoscape `element.visible()` |
| C1.16 | **Filter by namespace** | [ ] | **P2** | Dropdown: show only selected namespace(s) |
| C1.17 | **Search → highlight matching nodes** | [ ] | **P1** | Fuzzy search across resource names/kinds. Cytoscape `cy.elements().filter()` |
| C1.18 | **Export topology as PNG/SVG** | [ ] | **P2** | Cytoscape built-in `cy.png({ full: true })` / `cy.svg()` |
| C1.19 | **Node icons via Cytoscape `background-image`** | [ ] | **P0** | Map Lucide icons to Cytoscape node backgrounds (SVG data URIs) |
| C1.20 | **Node labels via Cytoscape `label` property** | [ ] | **P0** | Kind (uppercase, small) + name (bold) + namespace (small, muted) |
| C1.21 | **Node colors via Cytoscape `background-color` and `border-color`** | [ ] | **P0** | Use existing KIND_COLORS map |
| C1.22 | **Orphan node styling (dashed border)** | [ ] | **P0** | Cytoscape `border-style: dashed` for orphan nodes |
| C1.23 | **SPOF badge on nodes** | [ ] | **P0** | Red pill badge via Cytoscape overlay or HTML node |
| C1.24 | **Blast radius dimming** | [ ] | **P0** | `cy.elements().style('opacity', 0.1)` for non-affected, `1` for affected |
| C1.25 | **Empty state (no resources)** | [ ] | **P0** | Show message when graph is empty |

### C2. Architecture Diagram View (Custom SVG)

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| C2.1 | **Define layer schema: Edge → Service → Compute → Config → Storage → RBAC** | [ ] | **P1** | Fixed vertical layers. Each resource kind maps to a layer |
| C2.2 | **Auto-assign resources to layers based on kind** | [ ] | **P1** | Ingress/NetworkPolicy → Edge. Service → Service. Deployment/StatefulSet/DaemonSet/Job/CronJob → Compute. ConfigMap/Secret → Config. PVC → Storage. ServiceAccount/Role/RoleBinding → RBAC. HPA → Compute (attached to workload) |
| C2.3 | **Render resources as cards/boxes in their layer columns** | [ ] | **P1** | Each resource is a rounded rectangle with icon, kind badge, name, namespace |
| C2.4 | **Render connections as orthogonal lines between cards** | [ ] | **P1** | Clean right-angle lines, not bezier curves. Match edge colors from topology view |
| C2.5 | **Color-code cards by kind** (reuse KIND_COLORS) | [ ] | **P1** | Same color scheme as topology view for consistency |
| C2.6 | **Show labels on connections** ("selects", "mounts", "routes to") | [ ] | **P1** | Small text labels on the orthogonal lines |
| C2.7 | **Auto-calculate card positions within layers** | [ ] | **P1** | Stack cards vertically within each column. Space evenly |
| C2.8 | **Responsive: resize with panel width** | [ ] | **P2** | SVG viewBox scales with container. Layers reflow |
| C2.9 | **Export as PNG** | [ ] | **P2** | html-to-image or dom-to-image |
| C2.10 | **Export as SVG** | [ ] | **P2** | Native SVG export for documentation |
| C2.11 | **Export as Mermaid diagram syntax** | [ ] | **P3** | Generate Mermaid.js `graph LR` syntax for GitHub/GitLab rendering |
| C2.12 | **Click card → select resource** (sync with editor and properties panel) | [ ] | **P2** | Click SVG card → `setSelectedResource()` |
| C2.13 | **Layer headers** ("Edge", "Service", "Compute", "Config", "Storage", "RBAC") | [ ] | **P1** | Bold labels at top of each column |
| C2.14 | **Empty state (no resources)** | [ ] | **P1** | Show message when diagram is empty |

### C3. 3D Cluster View (React Three Fiber)

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| C3.1 | **Three.js scene setup with orbit controls** | [ ] | **P2** | React Three Fiber Canvas + OrbitControls. Rotate, zoom, tilt |
| C3.2 | **Cluster nodes as 3D platforms** (flat boxes) | [ ] | **P2** | Each K8s node (if connected to cluster) or abstract grouping rendered as a platform |
| C3.3 | **Namespaces as colored regions on platforms** | [ ] | **P2** | Colored floor areas on the platform representing namespaces |
| C3.4 | **Pods as colored cubes** (green/yellow/red by health status) | [ ] | **P2** | Small cubes on the platform. Color = health state |
| C3.5 | **Services as glowing connection lines between pods** | [ ] | **P2** | Animated lines (tubes) connecting Service to its target Pods |
| C3.6 | **ConfigMaps/Secrets as small orbs near their workloads** | [ ] | **P3** | Floating spheres near the Deployments that reference them |
| C3.7 | **Camera: orbit, zoom, tilt controls** | [ ] | **P2** | drei OrbitControls with damping |
| C3.8 | **Click 3D object → select resource** | [ ] | **P3** | Raycasting click detection → `setSelectedResource()` |
| C3.9 | **Health overlay: color gradient based on resource utilization** | [ ] | **P3** | Green (low usage) → yellow (medium) → red (high). Requires utilization data |
| C3.10 | **Timelapse: animate resource creation over time** | [ ] | **P3** | Resources appear one by one with animation. VpK-style replay |
| C3.11 | **Toggle: show/hide resource types in 3D** | [ ] | **P3** | Checkbox panel to hide ConfigMaps, show only Services, etc. |

### C4. View Mode Switcher

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| C4.1 | **Header tab bar: [Topology] [Architecture] [3D]** | [ ] | **P0** | Three tabs in the header. Active tab highlighted |
| C4.2 | **Tab click → swap active rendering engine in canvas area** | [ ] | **P0** | Unmount current engine, mount selected engine. Pass same data (parsed resources from store) |
| C4.3 | **Each view shares the same data source** (parsed resources from Zustand store) | [ ] | **P0** | All three engines read from `useEditorStore().graph` |
| C4.4 | **View preference persisted to localStorage** | [ ] | **P2** | Remember last selected view |

### C5. Interactive Exploration

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| C5.1 | **Hover → highlight dependency chain** | [x] | — | BFS blast radius works |
| C5.2 | **Click → open properties panel** | [x] | — | Slide-over drawer works (will convert to persistent sidebar) |
| C5.3 | **Click YAML → highlight in graph** | [ ] | **P1** | When editing resource in Monaco, highlight its Cytoscape node. Bidirectional link |
| C5.4 | **Click graph node → scroll YAML to that resource** | [ ] | **P1** | Reverse of C5.3. Jump to YAML section for clicked resource |
| C5.5 | **Search resources (Cmd+K)** | [ ] | **P1** | Fuzzy search across all resource names/kinds. Jump to in graph and editor |
| C5.6 | **Filter by kind** | [ ] | **P2** | Toggle visibility of resource types |
| C5.7 | **Filter by namespace** | [ ] | **P2** | Show only selected namespace(s) |
| C5.8 | **Filter by label** | [ ] | **P3** | Show only resources matching a label selector |
| C5.9 | **Resource relationship explorer** | [ ] | **P1** | Click resource → sidebar shows all related resources (upstream + downstream) with relationship types |
| C5.10 | **Blast radius visualization (current)** | [x] | — | Dim non-affected, highlight affected |

### C6. Graph Polish

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| C6.1 | **Per-kind icons on nodes** | [x] | — | 12 Lucide icons mapped |
| C6.2 | **Color-coded nodes by kind** | [x] | — | 12 colors |
| C6.3 | **Animated edges for data flow** | [x] | — | Selector edges animated |
| C6.4 | **Smooth-step edges with label backgrounds** | [x] | — | Enhanced |
| C6.5 | **Themed controls/minimap** | [x] | — | Light/dark support |
| C6.6 | **Export graph as PNG/SVG** | [ ] | **P2** | Cytoscape built-in export |
| C6.7 | **Full-screen graph mode** | [ ] | **P2** | Toggle to hide editor, expand graph to full screen |
| C6.8 | **Graph-only mode (no editor)** | [ ] | **P3** | For presentation/demo mode |
| C6.9 | **Resource status indicators** | [ ] | **P1** | Colored dot: green (healthy), yellow (pending), red (error), grey (unknown) |
| C6.10 | **Edge type legend** | [ ] | **P2** | Floating legend showing what each edge color/style means |

---

## PHASE D — SIMULATION & FINOPS

### D1. Resource Sliders & Guardrails

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| D1.1 | CPU slider (50–4000m) with presets | [x] | — | Works |
| D1.2 | Memory slider (64–8192Mi) with presets | [x] | — | Works |
| D1.3 | OOMKill risk warning | [x] | — | mem < 256Mi |
| D1.4 | CPU throttle warning | [x] | — | cpu > 2000m |
| D1.5 | **Auto-suggest safe ranges per workload type** | [ ] | **P1** | nginx → 100-500m CPU, 128-512Mi mem. DB → 500-2000m, 512-4096Mi |
| D1.6 | **Per-container resource editing** | [ ] | **P1** | Currently only first container. Show all containers with individual sliders |
| D1.7 | **Init container resource editing** | [ ] | **P2** | Show init containers separately |
| D1.8 | **Resource recommendation engine** | [ ] | **P2** | Based on workload type + traffic pattern, suggest optimal requests/limits |
| D1.9 | **Resource usage gauge (requests vs limits vs actual)** | [ ] | **P1** | Visual bar: allocated (requests) → used → limit. Highlights waste and risk |
| D1.10 | **Copy resource spec to clipboard** | [ ] | **P2** | One-click copy of the resources block |

### D2. Cost Estimator

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| D2.1 | AWS pricing | [x] | — | Works |
| D2.2 | GCP pricing | [x] | — | Works |
| D2.3 | Azure pricing | [x] | — | Works |
| D2.4 | Monthly + hourly cost display | [x] | — | Works |
| D2.5 | Compute vs memory breakdown | [x] | — | Works |
| D2.6 | Multi-cloud comparison grid | [x] | — | Works |
| D2.7 | **Instance family-aware pricing** | [ ] | **P1** | t3.medium, n2-standard-4, Standard_D2s_v3 — not generic $/vCPU-hr |
| D2.8 | **Total workspace cost summary** | [ ] | **P1** | Sum costs across all resources in workspace |
| D2.9 | **Cost per namespace breakdown** | [ ] | **P2** | Pie chart showing cost distribution by namespace |
| D2.10 | **Cost trend chart** | [ ] | **P2** | Line chart: cost over time as user adjusts resources |
| D2.11 | **Cost comparison: before vs after** | [ ] | **P1** | "Your changes will save $X/mo" or "cost $X/mo more" |
| D2.12 | **Storage cost estimation** | [ ] | **P2** | PVC pricing per GB/month per cloud |
| D2.13 | **Network cost estimation** | [ ] | **P3** | Data transfer costs (egress) |
| D2.14 | **Reserved instance / savings plan discount** | [ ] | **P3** | Show 1yr/3yr RI savings vs on-demand |
| D2.15 | **Cost anomaly alerts** | [ ] | **P3** | Flag when total cost exceeds a threshold |

### D3. HPA Simulator

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| D3.1 | HPA config inputs (min/max/target CPU) | [x] | — | Works |
| D3.2 | Scale up/down cooldown config | [x] | — | Works |
| D3.3 | Line chart (CPU load, actual replicas, recommended) | [x] | — | Works |
| D3.4 | Scale events timeline | [x] | — | Works |
| D3.5 | **User-configurable traffic profile** | [ ] | **P1** | Let user design custom load patterns (ramp, spike, sustained, wave) |
| D3.6 | **Multiple traffic scenarios (A/B comparison)** | [ ] | **P2** | Run two profiles side-by-side to compare scaling behavior |
| D3.7 | **Cost impact of scaling** | [ ] | **P1** | Show estimated cost per scenario (avg replica count × per-replica cost) |
| D3.8 | **HPA best-practice recommendations** | [ ] | **P2** | Auto-detect: minReplicas=1 (risk), targetCPU too high/low, cooldown too short |
| D3.9 | **VPA (Vertical Pod Autoscaler) simulator** | [ ] | **P3** | Simulate vertical scaling alongside HPA |
| D3.10 | **Cluster autoscaler simulator** | [ ] | **P3** | When pods can't schedule, simulate node addition |

### D4. Blast Radius & SPOF

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| D4.1 | Hover → BFS dependency chain highlight | [x] | — | Works |
| D4.2 | SPOF detection (red badge) | [x] | — | Works |
| D4.3 | Orphan detection | [x] | — | Works |
| D4.4 | **Click to pin blast radius view** | [ ] | **P2** | Don't un-highlight when mouse leaves |
| D4.5 | **Blast radius impact count** | [ ] | **P2** | "Removing this resource affects 12 other resources" |
| D4.6 | **Cascade failure simulation** | [ ] | **P2** | "If this Deployment fails, these Services lose traffic..." animated cascade |
| D4.7 | **Dependency depth indicator** | [ ] | **P3** | Show how many levels deep the dependency chain goes |

---

## PHASE E — HELM & KUSTOMIZE

### E1. Helm Integration

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| E1.1 | Helm template renderer (server-side) | [x] | — | `helm.fn.ts` works |
| E1.2 | HelmRenderer UI (3 textareas) | [x] | — | Works |
| E1.3 | **Helm chart directory loader** | [ ] | **P1** | Load full Helm chart directory (Chart.yaml + templates/ + values.yaml). Parse all rendered templates into graph |
| E1.4 | **Helm values editor (form-based)** | [ ] | **P1** | Instead of raw YAML textarea, render form based on Chart.yaml values.schema.json |
| E1.5 | **Helm values diff (before/after)** | [ ] | **P1** | When changing values, show diff of rendered output |
| E1.6 | **Helm chart dependency graph** | [ ] | **P1** | Visualize Chart.yaml dependencies as a graph |
| E1.7 | **Helm release history timeline** | [ ] | **P2** | Show revisions, values used, status per revision |
| E1.8 | **Helm lint integration** | [ ] | **P2** | Run `helm lint` and show results |
| E1.9 | **Helm chart explorer (artifacthub.io)** | [ ] | **P3** | Search and browse Helm charts from within UI |

### E2. Kustomize Integration

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| E2.1 | Kustomize server function | [x] | — | `kustomize.fn.ts` works |
| E2.2 | **KustomizeRenderer UI component** | [ ] | **P1** | Server fn exists, no UI. Needs: kustomization.yaml editor, overlays selector, rendered output |
| E2.3 | **Kustomize overlay diff** | [ ] | **P2** | Compare base vs overlay rendered output |
| E2.4 | **Kustomize directory navigator** | [ ] | **P2** | Tree view showing base/ → overlays/ (dev/, staging/, prod/) |
| E2.5 | **One-click overlay creation** | [ ] | **P2** | "Create staging overlay from base" auto-generates patches |

---

## PHASE F — FILE EXPLORER & WORKSPACE MANAGEMENT

### F1. VS Code-style File Explorer

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| F1.1 | **File tree sidebar using react-arborist** | [ ] | **P0** | Collapsible tree. Icons per file type. Badges for errors. Not a custom tree — use the library |
| F1.2 | **Create new file** | [ ] | **P0** | Right-click → New File. Templates available |
| F1.3 | **Rename file** | [ ] | **P1** | Right-click → Rename. Updates all internal references |
| F1.4 | **Delete file** | [ ] | **P1** | Right-click → Delete with confirmation |
| F1.5 | **File search (Cmd+P)** | [ ] | **P1** | Fuzzy file finder, like VS Code Cmd+P |
| F1.6 | **Recent files** | [ ] | **P3** | Show recently opened files |
| F1.7 | **File sorting (name, type, modified)** | [ ] | **P2** | Sort options for file tree |
| F1.8 | **Drag-and-drop file reorder** | [ ] | **P3** | Reorder files in tree |
| F1.9 | **Directory support (nested folders)** | [ ] | **P1** | For Helm charts, Kustomize bases/overlays |
| F1.10 | **File icons by type** | [ ] | **P2** | Different icons: .yaml, .yml, Chart.yaml, kustomization.yaml, values.yaml |

### F2. Multi-File Editor

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| F2.1 | **Tab bar for open files** | [ ] | **P0** | Horizontal tabs with file names, close buttons, dirty indicators |
| F2.2 | **Split editor (side-by-side)** | [ ] | **P1** | Open two files side by side in editor panel |
| F2.3 | **Multi-file graph** | [ ] | **P0** | All files contribute to single unified Cytoscape graph |
| F2.4 | **Per-file validation** | [ ] | **P1** | Show validation errors per file in file tree (red/yellow badges) |
| F2.5 | **Global search across files** | [ ] | **P1** | Search for resource names, labels, or text across all YAML files |
| F2.6 | **Find and replace across files** | [ ] | **P2** | Bulk rename a label or image across all files |
| F2.7 | **File diff between versions** | [ ] | **P2** | Compare current file state with last-saved state |

### F3. Workspace Persistence

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| F3.1 | **Save workspace to localStorage** | [ ] | **P1** | Auto-save all files to browser storage |
| F3.2 | **Load workspace from localStorage** | [ ] | **P1** | Restore session on page reload |
| F3.3 | **Export workspace as zip** | [ ] | **P1** | Download all files + metadata as .zip |
| F3.4 | **Import workspace from zip** | [ ] | **P1** | Upload .zip to restore workspace |
| F3.5 | **Export workspace as tar.gz** | [ ] | **P2** | Alternative archive format |
| F3.6 | **Workspace auto-save indicator** | [ ] | **P2** | Show "Saved" / "Unsaved" status in header |
| F3.7 | **Workspace settings (theme, layout preferences)** | [ ] | **P3** | Persist UI preferences |

---

## PHASE G — CI/CD & PR INTEGRATION

### G1. CLI Enhancements

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| G1.1 | CLI: `kubetune validate` command | [x] | — | Works |
| G1.2 | CLI: text/json/github output formats | [x] | — | Works |
| G1.3 | **CLI: `kubetune cost` command** | [ ] | **P1** | Estimate cost from YAML files |
| G1.4 | **CLI: `kubetune graph` command** | [ ] | **P2** | Output dependency graph as text/mermaid |
| G1.5 | **CLI: `kubetune diff` command** | [ ] | **P2** | Compare two sets of manifests |
| G1.6 | **CLI: `kubetune explain` command** | [ ] | **P3** | Explain a K8s resource (like `kubectl explain`) |
| G1.7 | **GitHub Actions: cost diff comment** | [ ] | **P1** | Post before/after cost comparison as PR comment |
| G1.8 | **GitHub Actions: graph visualization in PR** | [ ] | **P3** | Attach rendered graph image to PR |

### G2. PR Integration

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| G2.1 | GitHub Actions reusable workflow | [x] | — | Exists |
| G2.2 | **Inline PR comments with validation** | [ ] | **P1** | Post errors/warnings as PR review comments |
| G2.3 | **PR cost impact summary** | [ ] | **P1** | "This PR adds $X/mo in cloud costs" |
| G2.4 | **PR dependency graph diff** | [ ] | **P2** | Show what relationships changed |
| G2.5 | **GitLab CI integration** | [ ] | **P3** | `.gitlab-ci.yml` template |
| G2.6 | **PR approval gate (cost threshold)** | [ ] | **P3** | Block merge if cost increase > threshold |

---

## PHASE H — UI/UX POLISH & INNOVATION

### H1. Core UI Components

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| H1.1 | Light/dark mode toggle | [x] | — | Full theme system |
| H1.2 | Slide-over detail drawer | [x] | — | Right-side panel |
| H1.3 | Per-kind node icons | [x] | — | 12 Lucide icons |
| H1.4 | Collapsible sections | [x] | — | HPA, raw YAML |
| H1.5 | **Command palette using cmdk** | [ ] | **P1** | Fuzzy search: resources, files, actions, settings. Cmd+K pattern |
| H1.6 | **Keyboard shortcuts system** | [ ] | **P1** | Cmd+S save, Cmd+Z undo, Cmd+Shift+P command palette, Cmd+P file finder, arrow keys in graph |
| H1.7 | **Resizable panels** | [ ] | **P1** | Drag dividers to resize editor/graph/validation panels |
| H1.8 | **Panel layout presets** | [ ] | **P2** | "Editor focus", "Graph focus", "Split equal" layout buttons |
| H1.9 | **Status bar (bottom)** | [ ] | **P2** | Show: resource count, validation score, cost total, file count. Clickable |
| H1.10 | **Toast notifications** | [ ] | **P2** | Non-blocking feedback: "YAML copied", "Workspace saved", "3 errors found" |
| H1.11 | **Onboarding tour** | [ ] | **P2** | First-time user walkthrough highlighting key features |
| H1.12 | **Empty state illustrations** | [ ] | **P2** | Better empty states for: no files, no graph, no validation results |
| H1.13 | **Loading skeletons** | [ ] | **P3** | Skeleton placeholders while components load |
| H1.14 | **Responsive layout (tablet/mobile)** | [ ] | **P3** | Stack panels vertically on narrow screens |
| H1.15 | **View mode tabs in header** (Topology | Architecture | 3D) | [ ] | **P0** | Ties to C4.1–C4.4. Header tabs to switch rendering engines |
| H1.16 | **Graph toolbar: layout algorithm selector** | [ ] | **P1** | Dropdown to pick dagre/cose/concentric/breadthfirst |
| H1.17 | **Graph toolbar: filter by kind checkboxes** | [ ] | **P2** | Toggle visibility of resource types |
| H1.18 | **Graph toolbar: filter by namespace dropdown** | [ ] | **P2** | Show only selected namespace(s) |
| H1.19 | **Graph toolbar: search input** | [ ] | **P1** | Fuzzy search across resources in graph |

### H2. Interactive Learning & Documentation

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| H2.1 | **Inline K8s documentation** | [ ] | **P1** | Hover over field → show K8s docs tooltip (from OpenAPI spec) |
| H2.2 | **Resource type reference panel** | [ ] | **P2** | Sidebar showing all fields for selected resource type with descriptions |
| H2.3 | **Interactive tutorials** | [ ] | **P2** | Step-by-step guides: "Deploy a web app", "Set up an HPA", "Configure TLS" |
| H2.4 | **"What does this do?" tooltips** | [ ] | **P2** | Every field has a plain-English explanation |
| H2.5 | **Example YAML generator** | [ ] | **P1** | "Load Example" button generates realistic multi-resource manifest set |
| H2.6 | **K8s concept explorer** | [ ] | **P3** | Interactive diagrams explaining K8s concepts (pods, services, deployments) |

### H3. Collaboration & Sharing

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| H3.1 | **Share button (permalink)** | [ ] | **P1** | Generate shareable URL with workspace encoded (or uploaded) |
| H3.2 | **Export as PNG/SVG** | [ ] | **P2** | Export graph topology as image |
| H3.3 | **Export as Mermaid diagram** | [ ] | **P2** | Generate Mermaid.js syntax for dependency graph |
| H3.4 | **Export as draw.io XML** | [ ] | **P3** | Import into draw.io/Lucidchart |
| H3.5 | **Code snippet sharing** | [ ] | **P3** | Generate shareable code snippets of generated YAML |
| H3.6 | **Real-time collaboration (CRDT)** | [ ] | **P3** | Multiple users editing same workspace simultaneously |

### H4. Advanced Visualization

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| H4.1 | **Architecture diagram auto-generation** | [ ] | **P1** | Parse YAML → auto-generate clean layered architecture diagram (covered by C2) |
| H4.2 | **Sankey diagram for traffic flow** | [ ] | **P2** | Visualize request flow: Internet → Ingress → Service → Pods |
| H4.3 | **Gantt chart for scaling behavior** | [ ] | **P2** | Timeline showing replica count changes over time (from HPA simulator) |
| H4.4 | **Resource utilization heatmap** | [ ] | **P2** | Color-coded grid showing CPU/memory usage across all resources |
| H4.5 | **Cost treemap** | [ ] | **P2** | Rectangle-packing where area = cost, color = cloud provider |
| H4.6 | **Network latency overlay** | [ ] | **P3** | If connected to cluster, overlay latency data on edges |
| H4.7 | **Pod scheduling visualization** | [ ] | **P3** | Show which pods land on which nodes, resource contention |

### H5. Plugin System

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| H5.1 | **Plugin API design** | [ ] | **P2** | Define hooks: onResourceRender, onValidate, onExport, onNodeClick |
| H5.2 | **Plugin manifest schema** | [ ] | **P2** | JSON schema for plugin metadata, dependencies, entry points |
| H5.3 | **Plugin loader (ES modules)** | [ ] | **P3** | Dynamic import of plugin code at runtime |
| H5.4 | **Plugin marketplace** | [ ] | **P3** | Browse and install community plugins |
| H5.5 | **Sample plugins** | [ ] | **P3** | Custom validation rule, custom node type, custom export format |

---

## PHASE I — AUTH, WORKSPACES & SAAS (Last Priority)

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| I1.1 | Better Auth server config | [x] | — | Done but not priority |
| I1.2 | Prisma schema (User, Session, Workspace, etc.) | [x] | — | Done but not priority |
| I1.3 | Auth client setup | [x] | — | Done but not priority |
| I1.4 | **Login page (GitHub OAuth UI)** | [ ] | I3 | No login route exists |
| I1.5 | **Workspace CRUD (create, list, delete)** | [ ] | I3 | Workspace route is stub |
| I1.6 | **Workspace sharing (invite members)** | [ ] | I3 | Member model exists, no UI |
| I1.7 | **Workspace settings page** | [ ] | I3 | — |
| I1.8 | **Plan limits enforcement** | [ ] | I3 | `plan-limits.ts` exists, not wired |
| I1.9 | **Usage dashboard (per workspace)** | [ ] | I3 | — |
| I1.10 | **SSO/SAML support** | [ ] | I3 | Enterprise feature |

---

## PHASE J — INFRASTRUCTURE & DISTRIBUTION

| # | Task | Status | Priority | Notes |
|---|------|--------|----------|-------|
| J1.1 | Turborepo monorepo | [x] | — | Works |
| J1.2 | Dockerfile (multi-stage) | [x] | — | Works |
| J1.3 | **CI/CD pipeline (.github/workflows/ci.yml)** | [ ] | **P1** | Lint + typecheck + test + build on every PR |
| J1.4 | **LICENSE file** | [ ] | **P1** | Required for open-source |
| J1.5 | **Example manifests (examples/)** | [ ] | **P2** | 5 real-world K8s stacks |
| J1.6 | **Test fixture YAML files** | [ ] | **P3** | Empty fixtures/ dir |
| J1.7 | **CONTRIBUTING.md** | [ ] | **P3** | — |
| J1.8 | **GitHub issue templates** | [ ] | **P3** | Bug report, feature request |
| J1.9 | **Deployment configs (Railway/Fly.io)** | [ ] | **P3** | Beyond Dockerfile |
| J1.10 | **PostHog analytics** | [ ] | **P3** | .env vars exist, no code |
| J1.11 | **CLI npm publish** | [ ] | **P2** | Structurally ready, not published |

---

## Summary

| Phase | Tasks | Done | Not Done | Priority Range |
|-------|-------|------|----------|----------------|
| A0 — Engine Integration | 19 | 0 | 19 | P0–P1 |
| A — Core Engine | 42 | 14 | 28 | P0–P3 |
| B — Visual Builder | 29 | 0 | 29 | P0–P3 |
| C — Topology & Viz | 49 | 5 | 44 | P0–P3 |
| D — Simulation & FinOps | 27 | 14 | 13 | P1–P3 |
| E — Helm & Kustomize | 10 | 2 | 8 | P1–P3 |
| F — File Explorer & Workspace | 17 | 0 | 17 | P0–P3 |
| G — CI/CD & PR | 8 | 3 | 5 | P1–P3 |
| H — UI/UX Polish | 30 | 4 | 26 | P0–P3 |
| I — Auth & SaaS | 10 | 3 | 7 | I3 (last) |
| J — Infrastructure | 11 | 3 | 8 | P1–P3 |
| **Total** | **252** | **48** | **204** | — |

### What to Build First (Execution Order)

1. **Engine migration: React Flow → Cytoscape.js** (A0) — Without this, no graph works
2. **File Explorer + Multi-file workspace** (F1, F2, A1.4–A1.6) — Without this, nothing works for real projects
3. **Topology view with Cytoscape** (C1) — The core visualization
4. **Architecture diagram view** (C2) — Unique differentiator
5. **Visual Resource Builder** (B1, B2) — The design lab killer feature
6. **Resource templates & one-click stacks** (B3) — Makes the builder useful immediately
7. **RBAC graph edges + CronJob→Job lineage** (A2.6, A2.9) — Complete the graph
8. **Auto-fix suggestions** (A3.7) — Validates + fixes in one click
9. **Side-by-side diff view** (A4.3) — The pitch promises diff tracking
10. **Command palette + keyboard shortcuts** (H1.5, H1.6) — Power user efficiency
11. **Instance family-aware pricing + cost comparison** (D2.7, D2.11) — Real FinOps
12. **3D cluster view** (C3) — Wow factor for demos
13. **CI/CD pipeline + LICENSE** (J1.3, J1.4) — Needed for distribution
