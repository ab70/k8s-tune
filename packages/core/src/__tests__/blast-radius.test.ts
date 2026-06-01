import { describe, it, expect } from 'vitest';
import { computeBlastRadius } from '../blast-radius';
import { GraphEdge } from '../types';

describe('computeBlastRadius', () => {
  const edges: GraphEdge[] = [
    { id: '1→2', source: '1', target: '2', label: 'selects', edgeType: 'selector' },
    { id: '2→3', source: '2', target: '3', label: 'env from', edgeType: 'env' },
    { id: '2→4', source: '2', target: '4', label: 'routes to', edgeType: 'ingress' },
  ];
  const nodeIds = ['1', '2', '3', '4', '5'];

  it('returns downstream nodes correctly', () => {
    const result = computeBlastRadius('1', edges, nodeIds);
    expect(result.downstream.has('2')).toBe(true);
    expect(result.downstream.has('3')).toBe(true);
    expect(result.downstream.has('4')).toBe(true);
  });

  it('returns upstream nodes correctly', () => {
    const result = computeBlastRadius('3', edges, nodeIds);
    expect(result.upstream.has('1')).toBe(true);
    expect(result.upstream.has('2')).toBe(true);
  });

  it('detects SPOF node', () => {
    // Node '2' connects everything, so removing it should disconnect 3 and 4 from 1
    const result = computeBlastRadius('2', edges, nodeIds);
    expect(result.isSPOF).toBe(true);
  });

  it('orphan node is not a SPOF', () => {
    const result = computeBlastRadius('5', edges, nodeIds);
    expect(result.isSPOF).toBe(false);
  });
});
