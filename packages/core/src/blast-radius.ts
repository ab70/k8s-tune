import { GraphEdge } from './types';

export interface BlastRadiusResult {
  affected: Set<string>;
  upstream: Set<string>;
  downstream: Set<string>;
  isSPOF: boolean;
}

export function computeBlastRadius(
  nodeId: string,
  allEdges: GraphEdge[],
  allNodeIds: string[]
): BlastRadiusResult {
  const downstream = bfs(nodeId, allEdges, 'forward');
  const upstream   = bfs(nodeId, allEdges, 'backward');
  const affected   = new Set([...downstream, ...upstream, nodeId]);
  const isSPOF     = checkSPOF(nodeId, allEdges, allNodeIds);
  return { affected, upstream, downstream, isSPOF };
}

function bfs(start: string, edges: GraphEdge[], dir: 'forward' | 'backward'): Set<string> {
  const visited = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    edges
      .filter(e => dir === 'forward' ? e.source === cur : e.target === cur)
      .map(e => dir === 'forward' ? e.target : e.source)
      .filter(id => !visited.has(id) && id !== start)
      .forEach(id => { visited.add(id); queue.push(id); });
  }
  return visited;
}

/**
 * SPOF: removing this node disconnects at least one other node from the main component.
 * Uses BFS on the remaining graph from an arbitrary non-removed starting node.
 */
function checkSPOF(nodeId: string, edges: GraphEdge[], allIds: string[]): boolean {
  const remaining = allIds.filter(id => id !== nodeId);
  if (remaining.length < 2) return false;

  const filteredEdges = edges.filter(e => e.source !== nodeId && e.target !== nodeId);
  const reachable = bfsUndirected(remaining[0], filteredEdges);
  return reachable.size < remaining.length;
}

function bfsUndirected(start: string, edges: GraphEdge[]): Set<string> {
  const visited = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    edges
      .filter(e => e.source === cur || e.target === cur)
      .map(e => e.source === cur ? e.target : e.source)
      .filter(id => !visited.has(id))
      .forEach(id => queue.push(id));
  }
  return visited;
}
