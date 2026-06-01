import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { ParseResult, DependencyGraph, ValidationResult } from '@kubetune/core';

interface EditorState {
  yamlContent: string;
  parseResult: ParseResult | null;
  graph: DependencyGraph | null;
  validationResult: ValidationResult | null;
  selectedResourceUid: string | null;
  hoveredResourceUid: string | null;
  blastAffected: Set<string>;
  blastIsSPOF: boolean;

  setYamlContent: (yaml: string) => void;
  setSelectedResource: (uid: string | null) => void;
  setHoveredResource: (uid: string | null) => void;
}

const useEditorStoreBase = create<EditorState>()(
  subscribeWithSelector((set, get) => ({
    yamlContent: '',
    parseResult: null,
    graph: null,
    validationResult: null,
    selectedResourceUid: null,
    hoveredResourceUid: null,
    blastAffected: new Set(),
    blastIsSPOF: false,

    setYamlContent: (yaml) => {
      set({ yamlContent: yaml });

      import('@kubetune/core').then(({ parseManifests, buildDependencyGraph, validateResources }) => {
        if (!yaml.trim()) {
          set({ parseResult: null, graph: null, validationResult: null });
          return;
        }
        const parseResult = parseManifests(yaml);
        const graph = buildDependencyGraph(parseResult.resources);
        const validationResult = validateResources(parseResult.resources);
        set({ parseResult, graph, validationResult });
      });
    },

    setSelectedResource: (uid) => set({ selectedResourceUid: uid }),

    setHoveredResource: (uid) => {
      if (!uid) {
        set({ hoveredResourceUid: null, blastAffected: new Set(), blastIsSPOF: false });
        return;
      }
      import('@kubetune/core').then(({ computeBlastRadius }) => {
        const { graph } = get();
        if (!graph) return;
        const result = computeBlastRadius(uid, graph.edges, graph.nodes.map(n => n.id));
        set({
          hoveredResourceUid: uid,
          blastAffected: result.affected,
          blastIsSPOF: result.isSPOF,
        });
      });
    },
  }))
);

export const useEditorStore = useEditorStoreBase;

// Expose store for e2e testing
if (typeof window !== 'undefined' && import.meta.env.DEV) {
  (window as any).__KUBETUNE_STORE__ = useEditorStoreBase;
}

