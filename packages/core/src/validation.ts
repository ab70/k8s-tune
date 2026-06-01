import type { K8sResource } from './types';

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
  check: (resource: K8sResource) => ValidationDiagnostic | null;
}
