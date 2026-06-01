import { useState, useCallback, useEffect } from 'react';
import { X, ChevronDown, ChevronRight, Code2, Copy, Check } from 'lucide-react';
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

const KIND_COLORS: Record<string, string> = {
  Deployment: '#3b82f6',
  StatefulSet: '#8b5cf6',
  DaemonSet: '#6366f1',
  Service: '#10b981',
  Ingress: '#f59e0b',
  ConfigMap: '#64748b',
  Secret: '#ef4444',
  PersistentVolumeClaim: '#f97316',
  HorizontalPodAutoscaler: '#ec4899',
  Job: '#14b8a6',
  CronJob: '#0ea5e9',
};

export function ResourceDetailDrawer() {
  const [hpaExpanded, setHpaExpanded] = useState(false);
  const [yamlExpanded, setYamlExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const { graph, selectedResourceUid, validationResult, setSelectedResource } = useEditorStore();

  const isOpen = !!selectedResourceUid && !!graph;
  const node = isOpen ? graph.nodes.find(n => n.id === selectedResourceUid) : null;
  const r = node?.data;

  const handleClose = useCallback(() => {
    setSelectedResource(null);
  }, [setSelectedResource]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) handleClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, handleClose]);

  if (!isOpen || !r) return null;

  const issues = validationResult?.diagnostics.filter(d => d.uid === selectedResourceUid) ?? [];
  const spec = extractResourceSpec(r);
  const color = KIND_COLORS[r.kind] ?? '#64748b';
  const rawYaml = JSON.stringify(r.raw, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(rawYaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 overlay-enter"
        style={{ backgroundColor: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(2px)' }}
        onClick={handleClose}
      />

      {/* Drawer */}
      <div
        className="fixed top-0 right-0 bottom-0 z-50 w-[420px] max-w-[90vw] flex flex-col drawer-enter"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderLeft: '1px solid var(--border-primary)',
          boxShadow: 'var(--drawer-shadow)',
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--border-primary)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: color + '18' }}
            >
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded"
                  style={{ color, backgroundColor: color + '12' }}
                >
                  {r.kind}
                </span>
              </div>
              <h2
                className="text-sm font-semibold truncate mt-0.5"
                style={{ color: 'var(--text-primary)' }}
              >
                {r.name}
              </h2>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-tertiary)' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* Metadata */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span style={{ color: 'var(--text-tertiary)' }}>Namespace</span>
              <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>{r.namespace}</span>
            </div>

            {Object.keys(r.labels).length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                  Labels
                </span>
                <div className="flex flex-wrap gap-1">
                  {Object.entries(r.labels).map(([k, v]) => (
                    <span
                      key={k}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono"
                      style={{
                        backgroundColor: 'var(--bg-tertiary)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {k}={v}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Validation Issues */}
          {issues.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                Issues ({issues.length})
              </span>
              {issues.map((d, i) => (
                <div
                  key={i}
                  className="px-3 py-2 rounded-lg text-[11px] border-l-2"
                  style={{
                    backgroundColor: d.severity === 'error' ? 'rgba(239,68,68,0.08)' : 'rgba(245,158,11,0.08)',
                    borderLeftColor: d.severity === 'error' ? '#ef4444' : '#f59e0b',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span className="font-mono text-[9px] px-1 py-0.5 rounded mr-1.5"
                    style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
                    {d.ruleId}
                  </span>
                  {d.message}
                  {d.suggestion && (
                    <p className="mt-1 opacity-60 font-mono text-[10px]">{d.suggestion}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Resource Sliders */}
          <ResourceSliders
            resourceName={`${r.kind} / ${r.name}`}
            initialCpu={spec.cpu}
            initialMem={spec.mem}
            replicas={spec.replicas}
          />

          {/* HPA Simulator - Collapsible */}
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border-primary)' }}>
            <button
              onClick={() => setHpaExpanded(v => !v)}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {hpaExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              HPA Scaling Simulator
            </button>
            {hpaExpanded && (
              <div style={{ borderTop: '1px solid var(--border-primary)' }}>
                <HPASimulator />
              </div>
            )}
          </div>

          {/* Raw YAML - Collapsible */}
          <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border-primary)' }}>
            <button
              onClick={() => setYamlExpanded(v => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <div className="flex items-center gap-2">
                {yamlExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                <Code2 size={13} />
                Raw YAML
              </div>
              {yamlExpanded && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleCopy(); }}
                  className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded transition-colors hover:bg-[var(--bg-tertiary)]"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  {copied ? <Check size={11} /> : <Copy size={11} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </button>
            {yamlExpanded && (
              <div style={{ borderTop: '1px solid var(--border-primary)' }}>
                <pre
                  className="p-3 text-[11px] font-mono overflow-auto max-h-64 leading-relaxed"
                  style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-tertiary)' }}
                >
                  {rawYaml}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
