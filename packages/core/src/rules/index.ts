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
