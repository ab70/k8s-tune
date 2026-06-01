import { describe, it, expect } from 'vitest';
import { validateResources } from '../validator';
import { parseManifests } from '../parser';

const VALID_YAML = `
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:1.25.3
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
`;

const NO_RESOURCES_YAML = `
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: nginx:latest
`;

const DEPRECATED_API_YAML = `
apiVersion: extensions/v1beta1
kind: Deployment
metadata:
  name: legacy
spec:
  template:
    spec:
      containers:
        - name: app
          image: app:1.0
`;

describe('validateResources', () => {
  it('passes valid YAML with minimal issues', () => {
    const { resources } = parseManifests(VALID_YAML);
    const result = validateResources(resources);
    expect(result.score).toBeGreaterThanOrEqual(80);
  });

  it('detects missing resources (K8S-001)', () => {
    const { resources } = parseManifests(NO_RESOURCES_YAML);
    const result = validateResources(resources);
    expect(result.diagnostics.some(d => d.ruleId === 'K8S-001')).toBe(true);
  });

  it('detects :latest tag (K8S-003)', () => {
    const { resources } = parseManifests(NO_RESOURCES_YAML);
    const result = validateResources(resources);
    expect(result.diagnostics.some(d => d.ruleId === 'K8S-003')).toBe(true);
  });

  it('detects deprecated API version (K8S-006)', () => {
    const { resources } = parseManifests(DEPRECATED_API_YAML);
    const result = validateResources(resources);
    expect(result.diagnostics.some(d => d.ruleId === 'K8S-006')).toBe(true);
  });

  it('supports ignoring specific rules', () => {
    const { resources } = parseManifests(DEPRECATED_API_YAML);
    const result = validateResources(resources, [], ['K8S-006']);
    expect(result.diagnostics.some(d => d.ruleId === 'K8S-006')).toBe(false);
  });
});
