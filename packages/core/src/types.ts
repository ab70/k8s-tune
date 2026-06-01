export type K8sKind =
  | 'Deployment' | 'StatefulSet' | 'DaemonSet'
  | 'Service' | 'Ingress'
  | 'ConfigMap' | 'Secret' | 'PersistentVolumeClaim'
  | 'HorizontalPodAutoscaler'
  | 'ServiceAccount' | 'ClusterRole' | 'ClusterRoleBinding' | 'Role' | 'RoleBinding'
  | 'NetworkPolicy' | 'CronJob' | 'Job'
  | 'Unknown';

export interface K8sResource {
  uid: string;
  apiVersion: string;
  kind: K8sKind;
  name: string;
  namespace: string;
  labels: Record<string, string>;
  annotations: Record<string, string>;
  raw: Record<string, unknown>;
  sourceIndex: number;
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
  orphans: string[];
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
