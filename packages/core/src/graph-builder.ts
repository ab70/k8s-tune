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
        // envFrom (inside containers[])
        const containers = (podSpec.containers ?? []) as unknown[];
        containers.forEach((c: unknown) => {
          const container = c as Record<string, unknown>;
          ((container.envFrom ?? []) as unknown[]).forEach((ef: unknown) => {
            const e = ef as Record<string, Record<string, string>>;
            if (e.configMapRef?.name)
              linkResource(resource, 'ConfigMap', e.configMapRef.name, 'env', byKey, edges, errors);
            if (e.secretRef?.name)
              linkResource(resource, 'Secret', e.secretRef.name, 'env', byKey, edges, errors);
          });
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
