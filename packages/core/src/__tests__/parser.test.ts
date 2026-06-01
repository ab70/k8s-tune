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
