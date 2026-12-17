import dagre from "dagre";
import type {
  DependencyGraph,
  GraphEdge,
  GraphNode,
  ProjectFile,
  SecurityStatus,
  VulnerabilityFinding,
} from "@/types/patchwork";

const IMPORT_PATTERNS = [
  /import\s+(?!type\b)(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/g,
  /export\s+(?!type\b)(?:[\s\S]*?\s+from\s+)["']([^"']+)["']/g,
  /require\s*\(\s*["']([^"']+)["']\s*\)/g,
  /import\s*\(\s*["']([^"']+)["']\s*\)/g,
];

function normalizePath(path: string): string {
  const parts = path.replace(/\\/g, "/").split("/");
  const stack: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack.join("/");
}

function stripExtension(path: string): string {
  return path.replace(/\.(tsx?|jsx?|mjs|cjs|json)$/i, "");
}

function resolveImportTarget(
  fromPath: string,
  specifier: string,
  filesByNormalizedPath: Map<string, ProjectFile>
): ProjectFile | null {
  if (
    !specifier.startsWith("./") &&
    !specifier.startsWith("../") &&
    !specifier.startsWith("@/")
  ) {
    return null;
  }

  let candidateBase = "";
  if (specifier.startsWith("@/")) {
    const sub = specifier.slice(2);
    candidateBase = normalizePath(`src/${sub}`);
    // Also support repos without src/ prefix
    if (!hasMatchingFile(candidateBase, filesByNormalizedPath)) {
      candidateBase = normalizePath(sub);
    }
  } else {
    const dir = fromPath.includes("/")
      ? fromPath.slice(0, fromPath.lastIndexOf("/"))
      : "";
    candidateBase = normalizePath(dir ? `${dir}/${specifier}` : specifier);
  }

  const candidates = [
    candidateBase,
    `${candidateBase}.ts`,
    `${candidateBase}.tsx`,
    `${candidateBase}.js`,
    `${candidateBase}.jsx`,
    `${candidateBase}/index.ts`,
    `${candidateBase}/index.tsx`,
    `${candidateBase}/index.js`,
  ];

  for (const c of candidates) {
    const hit = filesByNormalizedPath.get(c);
    if (hit) return hit;
  }

  // Fallback match by stripped extension
  const strippedCandidate = stripExtension(candidateBase);
  for (const [normPath, file] of filesByNormalizedPath.entries()) {
    if (stripExtension(normPath) === strippedCandidate) {
      return file;
    }
  }

  return null;
}

function hasMatchingFile(
  base: string,
  filesByNormalizedPath: Map<string, ProjectFile>
): boolean {
  const extensions = ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"];
  return extensions.some((ext) => filesByNormalizedPath.has(`${base}${ext}`));
}

export function extractRawImports(content: string): string[] {
  const found = new Set<string>();
  // Remove block and line comments before scanning imports
  const stripped = content
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

  for (const pattern of IMPORT_PATTERNS) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(stripped)) !== null) {
      if (match[1]) {
        found.add(match[1].trim());
      }
    }
  }

  return Array.from(found);
}

/**
 * Finds all elementary cycles in a directed graph using DFS with recursion stack.
 */
function findCircularPaths(
  nodeIds: string[],
  adjacency: Map<string, string[]>
): { circularPaths: string[][]; cycleEdges: Set<string>; cycleNodes: Set<string> } {
  const visited = new Set<string>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const seenCycleKeys = new Set<string>();
  const circularPaths: string[][] = [];
  const cycleEdges = new Set<string>();
  const cycleNodes = new Set<string>();

  function dfs(current: string) {
    visited.add(current);
    onStack.add(current);
    stack.push(current);

    const neighbors = adjacency.get(current) ?? [];
    for (const next of neighbors) {
      if (!visited.has(next)) {
        dfs(next);
      } else if (onStack.has(next)) {
        const startIdx = stack.indexOf(next);
        if (startIdx !== -1) {
          const cycle = [...stack.slice(startIdx), next];
          // Canonicalize cycle key (smallest ID first among ring members)
          const ring = cycle.slice(0, -1);
          const minIdx = ring.reduce(
            (best, id, idx) => (id < ring[best] ? idx : best),
            0
          );
          const canonical = [
            ...ring.slice(minIdx),
            ...ring.slice(0, minIdx),
          ].join("->");

          if (!seenCycleKeys.has(canonical)) {
            seenCycleKeys.add(canonical);
            circularPaths.push(cycle);
          }

          for (let i = 0; i < cycle.length - 1; i++) {
            cycleNodes.add(cycle[i]);
            cycleEdges.add(`${cycle[i]}->${cycle[i + 1]}`);
          }
        }
      }
    }

    stack.pop();
    onStack.delete(current);
  }

  for (const id of nodeIds) {
    if (!visited.has(id)) {
      dfs(id);
    }
  }

  return { circularPaths, cycleEdges, cycleNodes };
}

/**
 * Computes transitive dependents (blast radius) for each file via reverse BFS.
 */
function computeBlastRadiusMap(
  nodeIds: string[],
  reverseAdjacency: Map<string, string[]>
): Map<string, string[]> {
  const map = new Map<string, string[]>();

  for (const startId of nodeIds) {
    const affected = new Set<string>();
    const queue: string[] = [startId];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const dependents = reverseAdjacency.get(curr) ?? [];
      for (const dep of dependents) {
        if (dep !== startId && !affected.has(dep)) {
          affected.add(dep);
          queue.push(dep);
        }
      }
    }

    map.set(startId, Array.from(affected));
  }

  return map;
}

export function layoutGraphWithDagre(
  nodes: GraphNode[],
  edges: GraphEdge[]
): GraphNode[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({
    rankdir: "LR",
    nodesep: 42,
    ranksep: 88,
    marginx: 24,
    marginy: 24,
  });

  const nodeWidth = 224;
  const nodeHeight = 92;

  for (const node of nodes) {
    g.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  }

  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: Math.round((pos?.x ?? 0) - nodeWidth / 2),
        y: Math.round((pos?.y ?? 0) - nodeHeight / 2),
      },
    };
  });
}

export interface GraphBuildOutput {
  graph: DependencyGraph;
  blastRadiusByFileId: Map<string, string[]>;
  cycleNodes: Set<string>;
}

export function buildDependencyGraph(
  files: ProjectFile[],
  findingsByFileId: Map<string, VulnerabilityFinding[]>,
  patchedFileIds: Set<string> = new Set()
): GraphBuildOutput {
  const filesByNormalizedPath = new Map<string, ProjectFile>();
  for (const file of files) {
    filesByNormalizedPath.set(normalizePath(file.path), file);
  }

  const adjacency = new Map<string, string[]>();
  const reverseAdjacency = new Map<string, string[]>();
  for (const file of files) {
    adjacency.set(file.id, []);
    reverseAdjacency.set(file.id, []);
  }

  const rawEdges: Array<{ source: string; target: string }> = [];
  const edgeKeys = new Set<string>();

  for (const file of files) {
    const specifiers = extractRawImports(file.content);
    for (const spec of specifiers) {
      const target = resolveImportTarget(file.path, spec, filesByNormalizedPath);
      if (target && target.id !== file.id) {
        const key = `${file.id}->${target.id}`;
        if (!edgeKeys.has(key)) {
          edgeKeys.add(key);
          rawEdges.push({ source: file.id, target: target.id });
          adjacency.get(file.id)!.push(target.id);
          reverseAdjacency.get(target.id)!.push(file.id);
        }
      }
    }
  }

  const nodeIds = files.map((f) => f.id);
  const { circularPaths, cycleEdges, cycleNodes } = findCircularPaths(
    nodeIds,
    adjacency
  );
  const blastRadiusByFileId = computeBlastRadiusMap(nodeIds, reverseAdjacency);

  const edges: GraphEdge[] = rawEdges.map((e) => {
    const key = `${e.source}->${e.target}`;
    return {
      id: `edge-${e.source}-${e.target}`,
      source: e.source,
      target: e.target,
      isCycle: cycleEdges.has(key),
    };
  });

  const rawNodes: GraphNode[] = files.map((file) => {
    const fileFindings = findingsByFileId.get(file.id) ?? [];
    const criticalCount = fileFindings.filter((f) => f.severity === "critical").length;
    const warningCount = fileFindings.filter((f) => f.severity === "warning").length;
    const infoCount = fileFindings.filter((f) => f.severity === "info").length;
    const inCycle = cycleNodes.has(file.id);

    let status: SecurityStatus = "safe";
    if (criticalCount > 0) {
      status = "critical";
    } else if (warningCount > 0 || inCycle) {
      status = "warning";
    } else if (patchedFileIds.has(file.id)) {
      status = "patched";
    }

    const blastRadiusFileIds = blastRadiusByFileId.get(file.id) ?? [];
    const dependsOnFileIds = adjacency.get(file.id) ?? [];

    return {
      id: file.id,
      type: "moduleNode",
      position: { x: 0, y: 0 },
      data: {
        fileId: file.id,
        label: file.name,
        filePath: file.path,
        status,
        findingCount: fileFindings.length,
        criticalCount,
        warningCount,
        infoCount,
        inDegree: (reverseAdjacency.get(file.id) ?? []).length,
        outDegree: dependsOnFileIds.length,
        blastRadiusScore: blastRadiusFileIds.length,
        blastRadiusFileIds,
        dependsOnFileIds,
        inCycle,
      },
    };
  });

  const nodes = layoutGraphWithDagre(rawNodes, edges);

  return {
    graph: {
      nodes,
      edges,
      circularPaths,
    },
    blastRadiusByFileId,
    cycleNodes,
  };
}
