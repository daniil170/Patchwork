"use client";

import { useEffect, useMemo } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { DependencyGraph } from "@/types/patchwork";
import { ModuleNode, type PatchworkFlowNode } from "./ModuleNode";

const nodeTypes = {
  moduleNode: ModuleNode,
};

interface InnerGraphProps {
  graph: DependencyGraph;
  selectedFileId: string | null;
  onSelectFile: (fileId: string) => void;
}

function InnerModuleGraph({
  graph,
  selectedFileId,
  onSelectFile,
}: InnerGraphProps) {
  const { fitView } = useReactFlow();

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedFileId) ?? null,
    [graph.nodes, selectedFileId]
  );

  const blastSet = useMemo(
    () => new Set(selectedNode?.data.blastRadiusFileIds ?? []),
    [selectedNode]
  );
  const depsSet = useMemo(
    () => new Set(selectedNode?.data.dependsOnFileIds ?? []),
    [selectedNode]
  );

  const flowNodes: PatchworkFlowNode[] = useMemo(() => {
    return graph.nodes.map((node) => {
      const isSelected = node.id === selectedFileId;
      const isBlastImpacted = blastSet.has(node.id);
      const isDependencyOfSelected = depsSet.has(node.id);
      const isDimmed =
        Boolean(selectedFileId) &&
        !isSelected &&
        !isBlastImpacted &&
        !isDependencyOfSelected;

      return {
        id: node.id,
        type: "moduleNode",
        position: node.position,
        data: {
          ...node.data,
          isSelected,
          isBlastImpacted,
          isDependencyOfSelected,
          isDimmed,
        },
      };
    });
  }, [graph.nodes, selectedFileId, blastSet, depsSet]);

  const flowEdges: Edge[] = useMemo(() => {
    return graph.edges.map((edge) => {
      const touchesSelected =
        Boolean(selectedFileId) &&
        (edge.source === selectedFileId ||
          edge.target === selectedFileId ||
          (blastSet.has(edge.source) &&
            (blastSet.has(edge.target) || edge.target === selectedFileId)));

      const strokeColor = edge.isCycle
        ? "var(--pw-critical)"
        : touchesSelected
          ? "var(--pw-text)"
          : "var(--pw-border-strong)";

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        animated: edge.isCycle || touchesSelected,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 15,
          height: 15,
          color: strokeColor,
        },
        style: {
          stroke: strokeColor,
          strokeWidth: edge.isCycle ? 2 : touchesSelected ? 1.8 : 1.25,
          strokeDasharray: edge.isCycle ? "5 4" : undefined,
          opacity:
            selectedFileId && !touchesSelected && !edge.isCycle ? 0.35 : 0.95,
        },
      };
    });
  }, [graph.edges, selectedFileId, blastSet]);

  const nodeSignature = graph.nodes.map((n) => n.id).join(",");

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      fitView({ padding: 0.22, duration: 280 });
    });
    return () => window.cancelAnimationFrame(id);
  }, [fitView, nodeSignature]);

  return (
    <div className="relative h-[360px] w-full bg-[var(--pw-bg)] sm:h-[440px] lg:h-[560px]">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onSelectFile(node.id)}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        minZoom={0.45}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="var(--pw-border-strong)"
        />
        <Controls
          showInteractive={false}
          className="pw-flow-controls"
        />
      </ReactFlow>

      {/* Graph Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)]/90 px-3 py-1.5 font-mono text-[10px] text-[var(--pw-text-secondary)] backdrop-blur-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--pw-critical)]" />
          Critical
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--pw-warning)]" />
          Warning
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--pw-safe)]" />
          Safe
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4 border-t-2 border-dashed border-[var(--pw-critical)]" />
          Cycle
        </span>
      </div>
    </div>
  );
}

export function ModuleGraph(props: InnerGraphProps) {
  return (
    <ReactFlowProvider>
      <InnerModuleGraph {...props} />
    </ReactFlowProvider>
  );
}
