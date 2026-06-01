import { createFileRoute } from '@tanstack/react-router';
import { lazy, Suspense } from 'react';
import { ThemeToggle } from '../components/theme/ThemeToggle';

const YamlEditor = lazy(() => import('../components/editor/YamlEditor').then(m => ({ default: m.YamlEditor })));
const DependencyGraphCanvas = lazy(() => import('../components/graph/DependencyGraph').then(m => ({ default: m.DependencyGraphCanvas })));
const ValidationPanel = lazy(() => import('../components/validation/ValidationPanel').then(m => ({ default: m.ValidationPanel })));
const ResourceDetailDrawer = lazy(() => import('../components/graph/ResourceDetailDrawer').then(m => ({ default: m.ResourceDetailDrawer })));

export const Route = createFileRoute('/')({
  component: PlaygroundPage,
});

function PlaygroundPage() {
  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Top nav */}
      <header
        className="h-11 flex-shrink-0 flex items-center justify-between px-4"
        style={{ borderBottom: '1px solid var(--border-primary)', backgroundColor: 'var(--bg-secondary)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md flex items-center justify-center bg-blue-500/15">
            <span className="text-blue-500 text-sm font-bold">&#x2388;</span>
          </div>
          <span className="font-semibold text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>
            KubeTune
          </span>
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-500 hidden sm:block">
            Design Lab
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            className="text-[11px] font-medium px-3 py-1.5 rounded-lg transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Load Example
          </button>
          <button
            className="text-[11px] font-medium px-3 py-1.5 rounded-lg bg-blue-500 hover:bg-blue-600 text-white transition-colors"
          >
            Share
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left column: editor + validation */}
        <div
          className="w-[45%] flex flex-col min-w-0"
          style={{ borderRight: '1px solid var(--border-primary)' }}
        >
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<PanelLoading label="Loading editor..." />}>
              <YamlEditor />
            </Suspense>
          </div>
          <div className="h-44 flex-shrink-0" style={{ borderTop: '1px solid var(--border-primary)' }}>
            <Suspense fallback={<PanelLoading label="Running validation..." />}>
              <ValidationPanel />
            </Suspense>
          </div>
        </div>

        {/* Right column: graph (full height, drawer overlays) */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<PanelLoading label="Building graph..." />}>
              <DependencyGraphCanvas />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Detail Drawer (renders as overlay when node selected) */}
      <Suspense fallback={null}>
        <ResourceDetailDrawer />
      </Suspense>
    </div>
  );
}

function PanelLoading({ label }: { label: string }) {
  return (
    <div className="h-full flex items-center justify-center text-sm" style={{ color: 'var(--text-tertiary)' }}>
      {label}
    </div>
  );
}
