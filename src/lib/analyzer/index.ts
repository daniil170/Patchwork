import type {
  AuditMetrics,
  AuditResult,
  CodePatch,
  ProjectFile,
  SupportedLanguage,
  VulnerabilityFinding,
} from "@/types/patchwork";
import { buildDependencyGraph } from "./dependency-graph";
import {
  buildDeterministicPatchedContent,
  computeLineDiff,
} from "./diff";
import { scanFileForSecurityIssues } from "./rules";

function detectLanguage(path: string): SupportedLanguage {
  const lower = path.toLowerCase();
  if (lower.endsWith(".tsx")) return "tsx";
  if (lower.endsWith(".ts")) return "typescript";
  if (lower.endsWith(".jsx")) return "jsx";
  if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "javascript";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".env") || lower.includes(".env.")) return "env";
  if (lower.endsWith(".sql")) return "sql";
  return "other";
}

function normalizeInputFiles(
  rawFiles: Array<{ path: string; content: string; id?: string }>
): ProjectFile[] {
  return rawFiles.map((f, idx) => {
    const cleanPath = f.path.trim().replace(/^\/+/, "");
    return {
      id: f.id ?? `file-${idx + 1}`,
      path: cleanPath,
      name: cleanPath.split("/").pop() ?? cleanPath,
      content: f.content,
      language: detectLanguage(cleanPath),
    };
  });
}

function computeSecurityScore(
  criticalCount: number,
  warningCount: number,
  infoCount: number,
  circularCount: number
): number {
  const penalty =
    criticalCount * 22 +
    warningCount * 9 +
    infoCount * 3 +
    circularCount * 10;
  return Math.max(8, Math.min(100, 100 - penalty));
}

export interface StaticAnalysisOptions {
  auditId?: string;
  analyzedAt?: string;
  scenarioId?: string;
  scenarioName?: string;
  patchedFileIds?: Set<string>;
}

/**
 * Runs deterministic static security & dependency graph analysis on project files.
 * No LLM calls are performed in this layer.
 */
export function runStaticAnalysis(
  rawFiles: Array<{ path: string; content: string; id?: string }>,
  options: StaticAnalysisOptions | string = {}
): AuditResult {
  const normalizedOptions: StaticAnalysisOptions =
    typeof options === "string" ? { scenarioName: options } : options;

  const files = normalizeInputFiles(rawFiles);
  const filesById = new Map<string, ProjectFile>(files.map((f) => [f.id, f]));

  // 1. Scan individual files for deterministic security patterns
  const findingsByFileId = new Map<string, VulnerabilityFinding[]>();
  const allFindings: VulnerabilityFinding[] = [];

  for (const file of files) {
    const fileFindings = scanFileForSecurityIssues(file);
    findingsByFileId.set(file.id, fileFindings);
    allFindings.push(...fileFindings);
  }

  // 2. Build dependency graph + detect circular dependencies + compute blast radius
  const initialGraph = buildDependencyGraph(
    files,
    findingsByFileId,
    normalizedOptions.patchedFileIds
  );

  // 3. Emit deterministic architectural findings for circular dependency chains
  for (const cycle of initialGraph.graph.circularPaths) {
    const entryFileId = cycle[0];
    const entryFile = filesById.get(entryFileId);
    if (!entryFile) continue;

    const cycleNames = cycle
      .map((id) => filesById.get(id)?.name ?? id)
      .join(" -> ");

    const cycleFinding: VulnerabilityFinding = {
      id: `finding-${entryFileId}-ARCH_CIRCULAR_DEPENDENCY-${cycle.join("-")}`,
      ruleId: "ARCH_CIRCULAR_DEPENDENCY",
      title: "Circular Module Dependency Chain",
      category: "circular-dependency",
      severity: "warning",
      location: {
        fileId: entryFile.id,
        filePath: entryFile.path,
        line: 1,
        snippet: `Cycle: ${cycleNames}`,
      },
      message: `Detected a cyclic import loop (${cycleNames}). Circular dependencies cause undefined module exports at runtime and amplify blast radius.`,
      deterministicEvidence: `Dependency cycle: ${cycleNames}`,
      blastRadiusFileIds: [],
      blastRadiusCount: 0,
    };

    const existing = findingsByFileId.get(entryFileId) ?? [];
    existing.push(cycleFinding);
    findingsByFileId.set(entryFileId, existing);
    allFindings.push(cycleFinding);
  }

  // 4. Rebuild graph with cycle findings included and attach blast radius + fallback patches
  const finalGraphOutput = buildDependencyGraph(
    files,
    findingsByFileId,
    normalizedOptions.patchedFileIds
  );

  const patches: CodePatch[] = [];

  for (const finding of allFindings) {
    const blastIds =
      finalGraphOutput.blastRadiusByFileId.get(finding.location.fileId) ?? [];
    finding.blastRadiusFileIds = blastIds;
    finding.blastRadiusCount = blastIds.length;

    const file = filesById.get(finding.location.fileId);
    if (file) {
      const deterministicPatch = buildDeterministicPatchedContent(
        finding.ruleId,
        file.content
      );

      // Only attach an automatic patch if code actually changes
      if (deterministicPatch.patchedCode !== file.content) {
        const patch: CodePatch = {
          id: `patch-${finding.id}`,
          findingId: finding.id,
          fileId: file.id,
          filePath: file.path,
          title: deterministicPatch.title,
          rationale: deterministicPatch.rationale,
          originalCode: file.content,
          patchedCode: deterministicPatch.patchedCode,
          diffLines: computeLineDiff(
            file.content,
            deterministicPatch.patchedCode
          ),
          applied: false,
          source: "fallback",
        };
        finding.patch = patch;
        patches.push(patch);
      }
    }
  }

  // Sort findings: critical -> warning -> info, then highest blast radius first
  const severityRank = { critical: 0, warning: 1, info: 2 };
  allFindings.sort((a, b) => {
    const sevDiff = severityRank[a.severity] - severityRank[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return b.blastRadiusCount - a.blastRadiusCount;
  });

  const criticalCount = allFindings.filter((f) => f.severity === "critical").length;
  const warningCount = allFindings.filter((f) => f.severity === "warning").length;
  const infoCount = allFindings.filter((f) => f.severity === "info").length;
  const circularDependencies = finalGraphOutput.graph.circularPaths.length;
  const safeFilesCount = finalGraphOutput.graph.nodes.filter(
    (n) => n.data.status === "safe" || n.data.status === "patched"
  ).length;
  const maxBlastRadius = finalGraphOutput.graph.nodes.reduce(
    (max, n) => Math.max(max, n.data.blastRadiusScore),
    0
  );
  const securityScore = computeSecurityScore(
    criticalCount,
    warningCount,
    infoCount,
    circularDependencies
  );

  const metrics: AuditMetrics = {
    totalFiles: files.length,
    totalDependencies: finalGraphOutput.graph.edges.length,
    circularDependencies,
    criticalCount,
    warningCount,
    infoCount,
    safeFilesCount,
    securityScore,
    maxBlastRadius,
  };

  const executiveSummary =
    allFindings.length === 0
      ? `Scanned ${files.length} modules with ${metrics.totalDependencies} edges. No deterministic security issues or circular dependencies detected.`
      : `Scanned ${files.length} modules across ${metrics.totalDependencies} dependency edges: found ${criticalCount} critical, ${warningCount} warning issues, and ${circularDependencies} circular dependency chain(s). Max blast radius reaches ${maxBlastRadius} downstream module(s).`;

  return {
    id:
      normalizedOptions.auditId ??
      `audit-${normalizedOptions.scenarioId ?? "workspace"}`,
    scenarioId: normalizedOptions.scenarioId,
    scenarioName: normalizedOptions.scenarioName,
    analyzedAt: normalizedOptions.analyzedAt ?? "",
    aiMode: "fallback",
    usedGemini: false,
    files,
    findings: allFindings,
    patches,
    graph: finalGraphOutput.graph,
    metrics,
    executiveSummary,
  };
}
