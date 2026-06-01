import { memo, useCallback } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import {
  Box, Server, Network, FileText, Key, HardDrive,
  Activity, Briefcase, Clock, HelpCircle, Shield, Globe,
} from 'lucide-react';

interface NodeData {
  kind: string;
  name: string;
  namespace: string;
  color: string;
  isOrphan: boolean;
  isDimmed: boolean;
  isSPOF: boolean;
  onSelect?: (uid: string) => void;
  uid?: string;
}

const KIND_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
  Deployment: Box,
  StatefulSet: Server,
  DaemonSet: Server,
  Service: Network,
  Ingress: Globe,
  ConfigMap: FileText,
  Secret: Key,
  PersistentVolumeClaim: HardDrive,
  HorizontalPodAutoscaler: Activity,
  Job: Briefcase,
  CronJob: Clock,
  NetworkPolicy: Shield,
  ServiceAccount: Shield,
  Unknown: HelpCircle,
};

export const ResourceNode = memo(function ResourceNode({ data }: NodeProps) {
  const d = data as unknown as NodeData;
  const Icon = KIND_ICONS[d.kind] ?? HelpCircle;

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    d.onSelect?.(d.uid ?? '');
  }, [d.onSelect, d.uid]);

  return (
    <div
      data-node-id={d.name}
      onClick={handleClick}
      className="resource-node group relative min-w-[180px] cursor-pointer select-none transition-all duration-200"
      style={{ opacity: d.isDimmed ? 0.1 : 1 }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !border-2 !rounded-full"
        style={{
          background: 'var(--bg-panel)',
          borderColor: d.color,
        }}
      />

      {/* Card */}
      <div
        className="rounded-xl border px-3.5 py-2.5 transition-all duration-200 group-hover:scale-[1.02]"
        style={{
          background: 'var(--node-bg)',
          borderColor: d.isOrphan ? 'var(--border-secondary)' : d.color + '55',
          borderWidth: d.isOrphan ? '1px' : '1.5px',
          borderStyle: d.isOrphan ? 'dashed' : 'solid',
          boxShadow: `0 2px 8px ${d.color}15, 0 1px 3px rgba(0,0,0,0.06)`,
        }}
      >
        {/* Header row: icon + kind badge */}
        <div className="flex items-center gap-2 mb-1.5">
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: d.color + '18' }}
          >
            <Icon size={13} style={{ color: d.color }} />
          </div>
          <span
            className="text-[9px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-md"
            style={{
              color: d.color,
              backgroundColor: d.color + '12',
            }}
          >
            {d.kind}
          </span>
        </div>

        {/* Name */}
        <div
          className="text-[13px] font-semibold truncate max-w-[165px]"
          style={{ color: 'var(--text-primary)' }}
        >
          {d.name}
        </div>

        {/* Namespace */}
        <div
          className="text-[10px] mt-0.5"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {d.namespace}
        </div>

        {/* Orphan indicator */}
        {d.isOrphan && (
          <div className="flex items-center gap-1 mt-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-yellow-500/60" />
            <span className="text-[9px] font-medium text-yellow-600 dark:text-yellow-400/70">
              No connections
            </span>
          </div>
        )}
      </div>

      {/* SPOF Badge */}
      {d.isSPOF && (
        <div className="absolute -top-2 -right-2 flex items-center gap-1 bg-red-500 text-white text-[8px] font-bold px-2 py-0.5 rounded-full shadow-lg tracking-wide">
          SPOF
        </div>
      )}

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !border-2 !rounded-full"
        style={{
          background: 'var(--bg-panel)',
          borderColor: d.color,
        }}
      />
    </div>
  );
});
