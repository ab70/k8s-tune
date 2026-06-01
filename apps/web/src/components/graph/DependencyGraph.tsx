import { useMemo, useCallback, useEffect } from 'react';
import {
  ReactFlow, Background, Controls, MiniMap,
  useNodesState, useEdgesState,
  BackgroundVariant, NodeMouseHandler,
} from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useEditorStore } from '@/store/editor.store';
import { ResourceNode } from './ResourceNode';

const nodeTypes = { resource: ResourceNode };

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
  NetworkPolicy: '#6366f1',
  ServiceAccount: '#8b5cf6',
  Unknown: '#64748b',
};

const EDGE_COLORS: Record<string, string> = {
  ingress: '#f59e0b',
  hpa: '#ec4899',
  env: '#94a3b8',
  selector: '#3b82f6',
  volume: '#f97316',
  rbac: '#8b5cf6',
};

export function DependencyGraphCanvas() {
  const { graph, blastAffected, blastIsSPOF, hoveredResourceUid, setSelectedResource, setHoveredResource } = useEditorStore();

  const rfNodes: Node[] = useMemo(() => {
    if (!graph) return [];
    return graph.nodes.map(n => ({
      id: n.id,
      type: 'resource',
      position: n.position,
      data: {
        uid: n.id,
        kind: n.type,
        name: n.data.name,
        namespace: n.data.namespace,
        color: KIND_COLORS[n.type] ?? '#64748b',
        isOrphan: graph.orphans.includes(n.id),
        isDimmed: blastAffected.size > 0 && !blastAffected.has(n.id),
        isSPOF: blastIsSPOF && n.id === hoveredResourceUid,
        onSelect: setSelectedResource,
      },
    }));
  }, [graph, blastAffected, blastIsSPOF, hoveredResourceUid, setSelectedResource]);

  const rfEdges: Edge[] = useMemo(() => {
    if (!graph) return [];
    return graph.edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: e.edgeType === 'selector',
      type: 'smoothstep',
      style: {
        stroke: EDGE_COLORS[e.edgeType] ?? '#94a3b8',
        strokeWidth: 1.5,
        opacity: blastAffected.size > 0
          ? (blastAffected.has(e.source) && blastAffected.has(e.target) ? 1 : 0.06)
          : 0.7,
      },
      labelStyle: {
        fill: 'var(--text-tertiary)',
        fontSize: 10,
        fontWeight: 500,
        fontFamily: 'inherit',
      },
      labelBgStyle: {
        fill: 'var(--bg-panel)',
        fillOpacity: 0.9,
      },
      labelBgPadding: [4, 2] as [number, number],
      labelBgBorderRadius: 4,
    }));
  }, [graph, blastAffected]);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  useEffect(() => {
    setNodes(rfNodes);
  }, [rfNodes, setNodes]);

  useEffect(() => {
    setEdges(rfEdges);
  }, [rfEdges, setEdges]);

  const onNodeClick: NodeMouseHandler = useCallback((_, node) => {
    setSelectedResource(node.id);
  }, [setSelectedResource]);

  const onNodeMouseEnter: NodeMouseHandler = useCallback((_, node) => {
    setHoveredResource(node.id);
  }, [setHoveredResource]);

  const onNodeMouseLeave: NodeMouseHandler = useCallback(() => {
    setHoveredResource(null);
  }, [setHoveredResource]);

  const onPaneClick = useCallback(() => {
    setSelectedResource(null);
  }, [setSelectedResource]);

  if (!graph || graph.nodes.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3" style={{ color: 'var(--text-tertiary)' }}>
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
          style={{ backgroundColor: 'var(--bg-tertiary)' }}
        >
          <span className="opacity-60">&#x2388;</span>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
            No resources to visualize
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-tertiary)' }}>
            Paste Kubernetes YAML in the editor to see the dependency graph
          </p>
        </div>
      </div>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      onNodeMouseEnter={onNodeMouseEnter}
      onNodeMouseLeave={onNodeMouseLeave}
      onPaneClick={onPaneClick}
      fitView
      fitViewOptions={{ padding: 0.3 }}
      proOptions={{ hideAttribution: true }}
      defaultEdgeOptions={{
        type: 'smoothstep',
      }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={24}
        size={1}
        color="var(--text-muted)"
      />
      <Controls
        showInteractive={false}
        position="bottom-left"
      />
      <MiniMap
        nodeColor={n => (n.data?.color as string) ?? '#64748b'}
        nodeStrokeWidth={0}
        maskColor="var(--graph-bg)"
        position="bottom-right"
        pannable
        zoomable
      />
    </ReactFlow>
  );
}
