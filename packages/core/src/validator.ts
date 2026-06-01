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
