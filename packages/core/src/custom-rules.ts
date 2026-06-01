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
