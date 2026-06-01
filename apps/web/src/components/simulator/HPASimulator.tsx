import { useState, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { simulateHPA } from '@kubetune/hpa-simulator';
import type { HPAConfig } from '@kubetune/hpa-simulator';

const DEFAULT_PROFILE = {
  durationSeconds: 900,
  baseLoadPercent: 25,
  peakMultiplier: 3.5,
  rampUpSeconds: 120,
  sustainSeconds: 300,
  rampDownSeconds: 180,
};

export function HPASimulator() {
  const [config, setConfig] = useState<HPAConfig>({
    minReplicas: 2,
    maxReplicas: 10,
    targetCPUUtilizationPercent: 70,
    scaleUpCooldownSeconds: 30,
    scaleDownCooldownSeconds: 300,
  });

  const ticks = useMemo(() => simulateHPA(config, DEFAULT_PROFILE), [config]);

  const chartData = ticks
    .filter(t => t.second % 15 === 0)
    .map(t => ({
      time: `${Math.floor(t.second / 60)}m${(t.second % 60).toString().padStart(2, '0')}s`,
      'CPU Load %': t.loadPercent,
      'Actual Replicas': t.actualReplicas,
      'Recommended': t.recommendedReplicas,
    }));

  const events = ticks.filter(t => t.event);

  const field = (label: string, key: keyof HPAConfig, min: number, max: number) => (
    <label key={key} className="flex flex-col gap-1">
      <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        value={config[key] as number}
        onChange={e => setConfig(p => ({ ...p, [key]: +e.target.value }))}
        className="rounded px-2 py-1 text-xs w-full"
        style={{
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border-primary)',
          color: 'var(--text-primary)',
        }}
      />
    </label>
  );

  return (
    <div className="space-y-4 p-4 text-xs">
      <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
        HPA Scaling Simulator
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {field('Min Replicas', 'minReplicas', 1, 20)}
        {field('Max Replicas', 'maxReplicas', 1, 100)}
        {field('Target CPU %', 'targetCPUUtilizationPercent', 10, 100)}
        {field('Scale Up Cooldown (s)', 'scaleUpCooldownSeconds', 0, 600)}
        {field('Scale Down Cooldown (s)', 'scaleDownCooldownSeconds', 0, 600)}
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height={224}>
          <LineChart data={chartData}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--border-primary)"
            />
            <XAxis
              dataKey="time"
              tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
              interval={4}
            />
            <YAxis
              yAxisId="l"
              tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
            />
            <YAxis
              yAxisId="r"
              orientation="right"
              tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--bg-panel)',
                border: '1px solid var(--border-primary)',
                borderRadius: 8,
                fontSize: 11,
                boxShadow: 'var(--shadow-md)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line yAxisId="l" dataKey="CPU Load %" stroke="#f59e0b" strokeWidth={2} dot={false} />
            <Line yAxisId="r" dataKey="Actual Replicas" stroke="#10b981" strokeWidth={2} dot={false} type="stepAfter" />
            <Line yAxisId="r" dataKey="Recommended" stroke="#94a3b8" strokeWidth={1} dot={false} strokeDasharray="4 2" type="stepAfter" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {events.length > 0 && (
        <div className="space-y-0.5">
          <p className="font-semibold" style={{ color: 'var(--text-secondary)' }}>Scale Events</p>
          {events.map((t, i) => (
            <div key={i} className="flex gap-2">
              <span className="font-mono w-14" style={{ color: 'var(--text-tertiary)' }}>
                {Math.floor(t.second / 60)}m{(t.second % 60).toString().padStart(2, '0')}s
              </span>
              <span className={t.event?.includes('\u2B06') ? 'text-green-500' : 'text-yellow-500'}>
                {t.event}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
