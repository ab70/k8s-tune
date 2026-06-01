import { useState } from 'react';
import { useEditorStore } from '@/store/editor.store';
import { ResourceSliders } from '../finops/ResourceSliders';
import { HPASimulator } from '../simulator/HPASimulator';
import { parseCpuToMillicores, parseMemoryToMb } from '@kubetune/cost-engine';
import type { K8sResource } from '@kubetune/core';

interface ResourceSpec {
  cpu: number;
  mem: number;
  replicas: number;
}

function extractResourceSpec(r: K8sResource): ResourceSpec {
  const raw = r.raw as Record<string, unknown>;
  const spec = raw.spec as Record<string, unknown> | undefined;
  if (!spec) return { cpu: 100, mem: 128, replicas: 1 };

  const replicas = (spec.replicas as number) ?? 1;

  // Deployment/StatefulSet/DaemonSet: spec.template.spec.containers[0].resources.requests
  // Pod: spec.containers[0].resources.requests
  const template = spec.template as Record<string, unknown> | undefined;
  const podSpec = template?.spec as Record<string, unknown> | undefined;
  const containers = ((podSpec?.containers ?? spec.containers) as Array<Record<string, unknown>> | undefined) ?? [];
  const container = containers[0] ?? {};
  const resources = container.resources as Record<string, unknown> | undefined;
  const requests = (resources?.requests as Record<string, unknown> | undefined) ?? {};

  const cpuStr = (requests.cpu as string) ?? '';
  const memStr = (requests.memory as string) ?? '';

  return {
    cpu: cpuStr ? parseCpuToMillicores(cpuStr) : 100,
    mem: memStr ? parseMemoryToMb(memStr) : 128,
    replicas,
  };
}

export function ResourceDetailPanel() {
  const [hpaExpanded, setHpaExpanded] = useState(false);
  const { graph, selectedResourceUid, validationResult } = useEditorStore();

  if (!selectedResourceUid || !graph) {
    return (
      <div className="p-3 text-zinc-600 text-xs">Click any node to inspect its details</div>
    );
  }

  const node = graph.nodes.find(n => n.id === selectedResourceUid);
  if (!node) return null;

  const r = node.data;
  const issues = validationResult?.diagnostics.filter(d => d.uid === selectedResourceUid) ?? [];
  const spec = extractResourceSpec(r);

  return (
    <div className="h-full overflow-auto p-3 space-y-3">
      {/* Resource metadata */}
      <div className="flex items-center gap-2">
        <span className="font-bold text-sm text-white">{r.kind}</span>
        <span className="text-zinc-300">{r.name}</span>
        <span className="text-zinc-500">{r.namespace}</span>
      </div>

      {Object.keys(r.labels).length > 0 && (
        <div className="flex flex-wrap gap-1">
          {Object.entries(r.labels).map(([k, v]) => (
            <span key={k} className="bg-zinc-800 text-zinc-300 px-1.5 py-0.5 rounded font-mono">
              {k}={v}
            </span>
          ))}
        </div>
      )}

      {issues.length > 0 && (
        <div className="space-y-1">
          {issues.map((d, i) => (
            <div key={i} className={`text-[10px] ${d.severity === 'error' ? 'text-red-400' : 'text-yellow-400'}`}>
              [{d.ruleId}] {d.message}
            </div>
          ))}
        </div>
      )}

      {/* Cost estimation sliders */}
      <ResourceSliders
        resourceName={`${r.kind} / ${r.name}`}
        initialCpu={spec.cpu}
        initialMem={spec.mem}
        replicas={spec.replicas}
      />

      {/* HPA Simulator - collapsed by default */}
      <div className="border-t border-zinc-800 pt-2">
        <button
          onClick={() => setHpaExpanded(v => !v)}
          className="cursor-pointer hover:text-zinc-300 text-xs font-medium text-zinc-500 w-full text-left"
        >
          {hpaExpanded ? '▾' : '▸'} HPA Scaling Simulator
        </button>
        {hpaExpanded && (
          <div className="mt-2 -mx-1">
            <HPASimulator />
          </div>
        )}
      </div>

      {/* Raw YAML */}
      <details className="text-zinc-500">
        <summary className="cursor-pointer hover:text-zinc-300">Raw YAML fields</summary>
        <pre className="mt-1 text-[10px] font-mono overflow-auto max-h-28 text-zinc-400">
          {JSON.stringify(r.raw, null, 2)}
        </pre>
      </details>
    </div>
  );
}
