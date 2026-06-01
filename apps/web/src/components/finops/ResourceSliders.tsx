import { useState } from 'react';
import { estimateCost } from '@kubetune/cost-engine';

const CPU_PRESETS = [100, 250, 500, 1000, 2000, 4000];
const MEM_PRESETS = [128, 256, 512, 1024, 2048, 4096];

interface Props {
  resourceName: string;
  initialCpu?: number;
  initialMem?: number;
  replicas?: number;
}

export function ResourceSliders({ resourceName, initialCpu = 100, initialMem = 128, replicas = 1 }: Props) {
  const [cpu, setCpu] = useState(initialCpu);
  const [mem, setMem] = useState(initialMem);
  const [provider, setProvider] = useState<'aws' | 'gcp' | 'azure'>('aws');

  const REGIONS = { aws: 'us-east-1', gcp: 'us-central1', azure: 'eastus' };

  const costs = {
    aws:   estimateCost({ cpuMillicores: cpu, memoryMb: mem, replicas }, 'aws',   REGIONS.aws),
    gcp:   estimateCost({ cpuMillicores: cpu, memoryMb: mem, replicas }, 'gcp',   REGIONS.gcp),
    azure: estimateCost({ cpuMillicores: cpu, memoryMb: mem, replicas }, 'azure', REGIONS.azure),
  };

  const active = costs[provider];
  const oomRisk  = mem < 256;
  const cpuHeavy = cpu > 2000;

  return (
    <div
      className="rounded-xl p-4 space-y-4 text-xs"
      style={{
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-primary)',
      }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {resourceName}
        </h3>
        <span className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
          {replicas} replica{replicas !== 1 ? 's' : ''}
        </span>
      </div>

      {/* CPU slider */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span style={{ color: 'var(--text-secondary)' }}>CPU Request</span>
          <span className="font-mono text-blue-500">{cpu}m ({(cpu / 1000).toFixed(2)} cores)</span>
        </div>
        <input
          type="range"
          min={50}
          max={4000}
          step={50}
          value={cpu}
          onChange={e => setCpu(+e.target.value)}
          className="w-full"
          style={{ accentColor: '#3b82f6' }}
        />
        <div className="flex flex-wrap gap-1">
          {CPU_PRESETS.map(p => (
            <button
              key={p}
              onClick={() => setCpu(p)}
              className="px-2 py-0.5 rounded text-[10px] font-medium transition-colors"
              style={{
                backgroundColor: cpu === p ? '#3b82f6' : 'var(--bg-input)',
                color: cpu === p ? 'white' : 'var(--text-tertiary)',
              }}
            >
              {p}m
            </button>
          ))}
        </div>
        {cpuHeavy && (
          <p className="text-yellow-500 text-[10px]">
            High CPU - may cause noisy-neighbor issues on shared nodes
          </p>
        )}
      </div>

      {/* Memory slider */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <span style={{ color: 'var(--text-secondary)' }}>Memory Request</span>
          <span className="font-mono text-purple-500">
            {mem >= 1024 ? `${(mem / 1024).toFixed(1)}Gi` : `${mem}Mi`}
          </span>
        </div>
        <input
          type="range"
          min={64}
          max={8192}
          step={64}
          value={mem}
          onChange={e => setMem(+e.target.value)}
          className="w-full"
          style={{ accentColor: '#a855f7' }}
        />
        <div className="flex flex-wrap gap-1">
          {MEM_PRESETS.map(p => (
            <button
              key={p}
              onClick={() => setMem(p)}
              className="px-2 py-0.5 rounded text-[10px] font-medium transition-colors"
              style={{
                backgroundColor: mem === p ? '#a855f7' : 'var(--bg-input)',
                color: mem === p ? 'white' : 'var(--text-tertiary)',
              }}
            >
              {p >= 1024 ? `${p / 1024}Gi` : `${p}Mi`}
            </button>
          ))}
        </div>
        {oomRisk && (
          <p className="text-red-500 text-[10px]">
            Low memory - high OOMKill risk for JVM/Node.js workloads
          </p>
        )}
      </div>

      {/* Cost estimate */}
      <div className="pt-3 space-y-2" style={{ borderTop: '1px solid var(--border-primary)' }}>
        <div className="flex gap-1.5">
          {(['aws', 'gcp', 'azure'] as const).map(p => (
            <button
              key={p}
              onClick={() => setProvider(p)}
              className="text-[11px] px-2.5 py-0.5 rounded-full capitalize font-medium transition-colors"
              style={{
                backgroundColor: provider === p ? 'var(--text-primary)' : 'var(--bg-input)',
                color: provider === p ? 'var(--bg-primary)' : 'var(--text-tertiary)',
              }}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex items-end justify-between">
          <div>
            <p className="text-2xl font-bold text-green-500">
              ${active.monthlyUsd.toFixed(2)}
              <span className="text-sm font-normal" style={{ color: 'var(--text-tertiary)' }}>/mo</span>
            </p>
            <p className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
              ${active.hourlyUsd.toFixed(4)}/hr
            </p>
          </div>
          <div className="text-right text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
            <p>Compute ${active.breakdown.compute.toFixed(2)}</p>
            <p>Memory  ${active.breakdown.memory.toFixed(2)}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-1 text-center text-[10px]">
          {(['aws', 'gcp', 'azure'] as const).map(p => (
            <div
              key={p}
              className="rounded-lg p-1.5"
              style={{ backgroundColor: 'var(--bg-input)' }}
            >
              <p className="uppercase font-medium" style={{ color: 'var(--text-tertiary)' }}>{p}</p>
              <p className="font-mono font-semibold" style={{ color: 'var(--text-secondary)' }}>
                ${costs[p].monthlyUsd.toFixed(2)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
