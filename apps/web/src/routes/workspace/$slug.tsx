import { createFileRoute } from '@tanstack/react-router';

const createRoute = createFileRoute as unknown as (path: string) => (opts: Record<string, unknown>) => unknown;

const routeOptions = {
  component: WorkspacePage,
};

export const Route = createRoute('/workspace/$slug')(routeOptions);

function WorkspacePage() {
  return (
    <div className="p-6">
      <h1 className="text-xl font-bold text-white">KubeTune Workspace</h1>
      <p className="text-zinc-500 text-sm mt-1">Workspace page — open access mode</p>
    </div>
  );
}
