import { useState } from 'react';
import { renderHelm } from '@/server/helm.fn';
import { useEditorStore } from '@/store/editor.store';

type RenderHelmResult =
  | { ok: true; rendered: string; warnings: string }
  | { ok: false; error: string };

const DEFAULT_CHART = `apiVersion: v2
name: my-app
description: My application
version: 0.1.0
`;

const DEFAULT_VALUES = `image:
  tag: "1.0.0"
replicas: 2
resources:
  requests:
    cpu: "100m"
    memory: "128Mi"
`;

const DEFAULT_TEMPLATE = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-app
spec:
  replicas: {{ .Values.replicas }}
  template:
    spec:
      containers:
        - name: app
          image: my-app:{{ .Values.image.tag }}
          resources:
            requests:
              cpu: {{ .Values.resources.requests.cpu | quote }}
              memory: {{ .Values.resources.requests.memory | quote }}
`;

export function HelmRenderer() {
  const [chartYaml, setChartYaml]     = useState(DEFAULT_CHART);
  const [valuesYaml, setValuesYaml]   = useState(DEFAULT_VALUES);
  const [templateYaml, setTemplate]   = useState(DEFAULT_TEMPLATE);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState<string | null>(null);
  const { setYamlContent }            = useEditorStore();

  async function handleRender() {
    setLoading(true);
    setError(null);
    try {
      const result = await renderHelm({ data: { chartYaml, valuesYaml, templateYaml } }) as RenderHelmResult;
      if (result.ok) {
        setYamlContent(result.rendered);
      } else {
        setError(result.error ?? 'Render failed');
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  const textareaClass = "w-full rounded p-2 font-mono resize-none text-xs";
  const textareaStyle = {
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--border-primary)',
    color: 'var(--text-primary)',
  };

  return (
    <div className="space-y-3 p-4 text-xs">
      <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
        Helm Template Renderer
      </h2>

      <label className="block space-y-1">
        <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Chart.yaml</span>
        <textarea
          value={chartYaml}
          onChange={e => setChartYaml(e.target.value)}
          rows={4}
          className={textareaClass}
          style={textareaStyle}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>values.yaml</span>
        <textarea
          value={valuesYaml}
          onChange={e => setValuesYaml(e.target.value)}
          rows={6}
          className={textareaClass}
          style={textareaStyle}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>Template</span>
        <textarea
          value={templateYaml}
          onChange={e => setTemplate(e.target.value)}
          rows={8}
          className={textareaClass}
          style={textareaStyle}
        />
      </label>

      {error && <p className="text-red-500 text-[11px]">Error: {error}</p>}

      <button
        onClick={handleRender}
        disabled={loading}
        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg font-medium w-full transition-colors"
      >
        {loading ? 'Rendering...' : 'Render & Load into Editor'}
      </button>
    </div>
  );
}
