import { useEffect, useRef } from 'react';
import Editor, { OnMount, OnChange } from '@monaco-editor/react';
import type { editor } from 'monaco-editor';
import { useEditorStore } from '@/store/editor.store';
import { useTheme } from '../theme/ThemeProvider';

const STARTER_YAML = `# Paste any Kubernetes YAML here (single or multi-document with ---)
apiVersion: apps/v1
kind: Deployment
metadata:
  name: my-app
  namespace: default
  labels:
    app: my-app
spec:
  replicas: 2
  selector:
    matchLabels:
      app: my-app
  template:
    metadata:
      labels:
        app: my-app
    spec:
      containers:
        - name: app
          image: nginx:1.25.3
          ports:
            - containerPort: 80
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
---
apiVersion: v1
kind: Service
metadata:
  name: my-service
  namespace: default
spec:
  selector:
    app: my-app
  ports:
    - port: 80
      targetPort: 80
`;

export function YamlEditor() {
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof import('monaco-editor') | null>(null);
  const { setYamlContent, validationResult } = useEditorStore();
  const { theme } = useTheme();

  const handleMount: OnMount = (editorInstance, monaco) => {
    editorRef.current = editorInstance;
    monacoRef.current = monaco;
    editorInstance.setValue(STARTER_YAML);
    setYamlContent(STARTER_YAML);
  };

  const handleChange: OnChange = (value) => {
    setYamlContent(value ?? '');
  };

  // Sync Monaco theme with app theme
  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco) return;
    monaco.editor.setTheme(theme === 'dark' ? 'vs-dark' : 'vs');
  }, [theme]);

  useEffect(() => {
    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel();
    if (!monaco || !model || !validationResult) return;

    const markers: editor.IMarkerData[] = validationResult.diagnostics.map(d => ({
      severity:
        d.severity === 'error'   ? monaco.MarkerSeverity.Error :
        d.severity === 'warning' ? monaco.MarkerSeverity.Warning :
                                   monaco.MarkerSeverity.Info,
      message: `[${d.ruleId}] ${d.message}`,
      startLineNumber: d.line ?? 1,
      startColumn: 1,
      endLineNumber: d.line ?? 1,
      endColumn: 200,
      source: 'KubeTune',
    }));

    monaco.editor.setModelMarkers(model, 'kubetune', markers);
  }, [validationResult]);

  return (
    <div className="h-full w-full rounded-none overflow-hidden">
      <Editor
        height="100%"
        defaultLanguage="yaml"
        theme={theme === 'dark' ? 'vs-dark' : 'vs'}
        onChange={handleChange}
        onMount={handleMount}
        options={{
          fontSize: 13,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          tabSize: 2,
          renderWhitespace: 'boundary',
          glyphMargin: true,
          lineNumbers: 'on',
          folding: true,
          automaticLayout: true,
          padding: { top: 12 },
        }}
      />
    </div>
  );
}
