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
