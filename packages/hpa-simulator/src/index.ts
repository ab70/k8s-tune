export interface HPAConfig {
  minReplicas: number;
  maxReplicas: number;
  targetCPUUtilizationPercent: number;
  scaleUpCooldownSeconds?: number;
  scaleDownCooldownSeconds?: number;
}

export interface TrafficProfile {
  durationSeconds: number;
  baseLoadPercent: number;
  peakMultiplier: number;
  rampUpSeconds: number;
  sustainSeconds: number;
  rampDownSeconds: number;
}

export interface SimTick {
  second: number;
  loadPercent: number;
  recommendedReplicas: number;
  actualReplicas: number;
  event?: string;
}

/**
 * Simulates the Kubernetes HPA control loop.
 * Algorithm: desiredReplicas = ceil(currentReplicas × (currentLoad / targetLoad))
 * This matches the actual kube-controller-manager algorithm (KEP-0542).
 */
export function simulateHPA(config: HPAConfig, profile: TrafficProfile): SimTick[] {
  const {
    minReplicas, maxReplicas, targetCPUUtilizationPercent,
    scaleUpCooldownSeconds = 30,
    scaleDownCooldownSeconds = 300,
  } = config;

  const ticks: SimTick[] = [];
  let currentReplicas = minReplicas;
  let lastScaleUp = -scaleUpCooldownSeconds;
  let lastScaleDown = -scaleDownCooldownSeconds;

  for (let s = 0; s <= profile.durationSeconds; s++) {
    const loadPercent = getLoad(s, profile);
    const desired = Math.ceil(currentReplicas * (loadPercent / targetCPUUtilizationPercent));
    const bounded = Math.max(minReplicas, Math.min(maxReplicas, desired));

    let actualReplicas = currentReplicas;
    let event: string | undefined;

    if (bounded > currentReplicas && s - lastScaleUp >= scaleUpCooldownSeconds) {
      event = `⬆ Scale up ${currentReplicas}→${bounded}`;
      actualReplicas = bounded;
      lastScaleUp = s;
    } else if (bounded < currentReplicas && s - lastScaleDown >= scaleDownCooldownSeconds) {
      event = `⬇ Scale down ${currentReplicas}→${bounded}`;
      actualReplicas = bounded;
      lastScaleDown = s;
    }

    currentReplicas = actualReplicas;
    ticks.push({ second: s, loadPercent: Math.round(loadPercent * 10) / 10, recommendedReplicas: bounded, actualReplicas, event });
  }

  return ticks;
}

function getLoad(s: number, p: TrafficProfile): number {
  const base = p.baseLoadPercent;
  const peak = base * p.peakMultiplier;
  if (s < p.rampUpSeconds) return base + (peak - base) * (s / p.rampUpSeconds);
  if (s < p.rampUpSeconds + p.sustainSeconds) return peak;
  const rd = s - p.rampUpSeconds - p.sustainSeconds;
  if (rd < p.rampDownSeconds) return peak * (1 - rd / p.rampDownSeconds) + base * (rd / p.rampDownSeconds);
  return base;
}
