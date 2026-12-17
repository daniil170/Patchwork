import type { AuditResult, ProjectFile } from "@/types/patchwork";

/**
 * Deterministic static code & dependency analyzer entry point.
 * Full rule engine and graph builder will be implemented in Stage 2.
 */
export function runStaticAnalysis(
  rawFiles: Array<{ path: string; content: string }>,
  scenarioName?: string
): AuditResult {
  const files: ProjectFile[] = rawFiles.map((f, index) => ({
    id: `file-${index + 1}`,
    path: f.path,
    name: f.path.split("/").pop() ?? f.path,
    content: f.content,
    language: "typescript",
  }));

  return {
    id: `audit-${Date.now()}`,
    scenarioName,
    analyzedAt: new Date().toISOString(),
    usedGemini: false,
    files,
    findings: [],
    patches: [],
    graph: {
      nodes: [],
      edges: [],
      circularPaths: [],
    },
    metrics: {
      totalFiles: files.length,
      totalDependencies: 0,
      circularDependencies: 0,
      criticalCount: 0,
      warningCount: 0,
      safeFilesCount: files.length,
      securityScore: 100,
      maxBlastRadius: 0,
    },
    executiveSummary:
      "Static analyzer scaffold initialized. Full rule engine connects in Stage 2.",
  };
}
