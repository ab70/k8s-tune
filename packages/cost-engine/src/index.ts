export interface ResourceSpec {
  cpuMillicores: number;
  memoryMb: number;
  replicas: number;
  storageGb?: number;
}

export interface CostEstimate {
  provider: 'aws' | 'gcp' | 'azure';
  region: string;
  monthlyUsd: number;
  hourlyUsd: number;
  breakdown: { compute: number; memory: number; storage: number };
}

const PRICING = {
  aws:   { cpuPerCoreHour: 0.048, memPerGbHour: 0.006,  storagePerGbMonth: 0.10 },
  gcp:   { cpuPerCoreHour: 0.045, memPerGbHour: 0.006,  storagePerGbMonth: 0.085 },
  azure: { cpuPerCoreHour: 0.050, memPerGbHour: 0.0065, storagePerGbMonth: 0.11 },
};

const REGION_MULTIPLIERS: Record<string, Record<string, number>> = {
  aws:   { 'us-east-1': 1.0, 'us-west-2': 1.0, 'eu-west-1': 1.08, 'ap-southeast-1': 1.12 },
  gcp:   { 'us-central1': 1.0, 'europe-west1': 1.08, 'asia-southeast1': 1.12 },
  azure: { 'eastus': 1.0, 'westeurope': 1.10, 'southeastasia': 1.14 },
};

const HOURS_PER_MONTH = 730;

export function estimateCost(
  spec: ResourceSpec,
  provider: 'aws' | 'gcp' | 'azure',
  region: string
): CostEstimate {
  const p = PRICING[provider];
  const m = REGION_MULTIPLIERS[provider]?.[region] ?? 1.0;
  const cores = spec.cpuMillicores / 1000;
  const memGb = spec.memoryMb / 1024;

  const computeHourly = cores * spec.replicas * p.cpuPerCoreHour * m;
  const memHourly     = memGb  * spec.replicas * p.memPerGbHour   * m;
  const storageMonthly = (spec.storageGb ?? 0) * p.storagePerGbMonth * m;

  const hourlyUsd  = computeHourly + memHourly;
  const monthlyUsd = hourlyUsd * HOURS_PER_MONTH + storageMonthly;

  return {
    provider, region,
    monthlyUsd: round(monthlyUsd, 2),
    hourlyUsd:  round(hourlyUsd, 4),
    breakdown: {
      compute: round(computeHourly * HOURS_PER_MONTH, 2),
      memory:  round(memHourly    * HOURS_PER_MONTH, 2),
      storage: round(storageMonthly, 2),
    },
  };
}

export function parseCpuToMillicores(cpu: string): number {
  if (!cpu) return 0;
  return cpu.endsWith('m') ? parseInt(cpu, 10) : parseFloat(cpu) * 1000;
}

export function parseMemoryToMb(mem: string): number {
  if (!mem) return 0;
  if (mem.endsWith('Gi')) return parseFloat(mem) * 1024;
  if (mem.endsWith('Mi')) return parseFloat(mem);
  if (mem.endsWith('Ki')) return parseFloat(mem) / 1024;
  if (mem.endsWith('G'))  return parseFloat(mem) * 953.67;
  return parseFloat(mem) / (1024 * 1024);
}

function round(n: number, dp: number) {
  return Math.round(n * 10 ** dp) / 10 ** dp;
}
