export const PLAN_LIMITS = {
  FREE:       { workspaces: 1,        manifests: 10,       members: 1,        customRules: 0,   ci: false },
  PRO:        { workspaces: 5,        manifests: 200,      members: 1,        customRules: 20,  ci: true  },
  TEAM:       { workspaces: 20,       manifests: 2000,     members: 25,       customRules: 100, ci: true  },
  ENTERPRISE: { workspaces: Infinity, manifests: Infinity, members: Infinity, customRules: Infinity, ci: true },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;
