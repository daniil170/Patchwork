"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { runStaticAnalysis } from "@/lib/analyzer";
import { computeLineDiff } from "@/lib/analyzer/diff";
import { DEMO_SCENARIOS, getDemoScenarioById } from "@/lib/demo-scenarios";
import { cn } from "@/lib/utils";
import type {
  AuditResult,
  CodePatch,
  DemoScenario,
  ProjectFile,
} from "@/types/patchwork";
import { CustomCodePanel } from "./CustomCodePanel";
import { FileInspector } from "./FileInspector";
import { ModuleGraph } from "./ModuleGraph";

function buildInitialScenarioResult(scenario: DemoScenario): AuditResult {
  const base = runStaticAnalysis(
    scenario.files.map((f) => ({ id: f.id, path: f.path, content: f.content })),
    { scenarioId: scenario.id, scenarioName: scenario.title }
  );

  const filesById = new Map<string, ProjectFile>(
    base.files.map((f) => [f.id, f])
  );

  const findings = base.findings.map((finding) => {
    const file = filesById.get(finding.location.fileId);
    const curated = scenario.fallbackInsights.find(
      (item) =>
        item.ruleId === finding.ruleId &&
        item.filePath === finding.location.filePath
    );

    if (!curated || !file) return finding;

    const patch: CodePatch = {
      id: `patch-${finding.id}`,
      findingId: finding.id,
      fileId: file.id,
      filePath: file.path,
      title: curated.patchTitle,
      rationale: curated.patchRationale,
      originalCode: file.content,
      patchedCode: curated.patchedContent,
      diffLines: computeLineDiff(file.content, curated.patchedContent),
      applied: false,
      source: "fallback",
    };

    return {
      ...finding,
      aiExplanation: curated.explanation,
      aiImpactSummary: curated.impactSummary,
      patch,
    };
  });

  return {
    ...base,
    findings,
    patches: findings
      .map((f) => f.patch)
      .filter((p): p is CodePatch => Boolean(p)),
    executiveSummary: scenario.fallbackSummary,
  };
}

export function PatchworkStudio() {
  const defaultScenario = DEMO_SCENARIOS[0];
  const [activeMode, setActiveMode] = useState<"scenario" | "custom">("scenario");
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    defaultScenario.id
  );
  const [auditResult, setAuditResult] = useState<AuditResult>(() =>
    buildInitialScenarioResult(defaultScenario)
  );
  const [selectedFileId, setSelectedFileId] = useState<string | null>(
    () =>
      auditResult.findings[0]?.location.fileId ??
      auditResult.files[0]?.id ??
      null
  );
  const [appliedPatchIds, setAppliedPatchIds] = useState<Set<string>>(
    () => new Set()
  );
  const [patchedFileIds, setPatchedFileIds] = useState<Set<string>>(
    () => new Set()
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const runServerAudit = useCallback(
    async (payload: {
      scenarioId?: string;
      scenarioName?: string;
      files?: Array<{ id?: string; path: string; content: string }>;
    }) => {
      setIsAnalyzing(true);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) return;
        const data = (await res.json()) as AuditResult;
        setAuditResult(data);
        setSelectedFileId(
          data.findings[0]?.location.fileId ?? data.files[0]?.id ?? null
        );
      } catch {
        // Keep current deterministic fallback view on network error
      } finally {
        setIsAnalyzing(false);
      }
    },
    []
  );

  const handleSelectScenario = (scenario: DemoScenario) => {
    setActiveMode("scenario");
    setActiveScenarioId(scenario.id);
    setAppliedPatchIds(new Set());
    setPatchedFileIds(new Set());

    const instant = buildInitialScenarioResult(scenario);
    setAuditResult(instant);
    setSelectedFileId(
      instant.findings[0]?.location.fileId ?? instant.files[0]?.id ?? null
    );

    void runServerAudit({
      scenarioId: scenario.id,
      scenarioName: scenario.title,
    });
  };

  const handleResetScenario = () => {
    if (activeMode === "custom") {
      setAppliedPatchIds(new Set());
      setPatchedFileIds(new Set());
      void runServerAudit({
        files: auditResult.files.map((f) => ({
          id: f.id,
          path: f.path,
          content: f.content,
        })),
        scenarioName: auditResult.scenarioName,
      });
      return;
    }

    const scenario = getDemoScenarioById(activeScenarioId) ?? defaultScenario;
    handleSelectScenario(scenario);
  };

  const handleApplyPatch = (patch: CodePatch) => {
    const nextApplied = new Set(appliedPatchIds);
    nextApplied.add(patch.id);
    setAppliedPatchIds(nextApplied);

    const nextPatchedFiles = new Set(patchedFileIds);
    nextPatchedFiles.add(patch.fileId);
    setPatchedFileIds(nextPatchedFiles);

    const updatedFiles = auditResult.files.map((file) =>
      file.id === patch.fileId
        ? { ...file, content: patch.patchedCode }
        : file
    );

    // Re-run deterministic analyzer immediately so graph status & score update live
    const refreshed = runStaticAnalysis(
      updatedFiles.map((f) => ({ id: f.id, path: f.path, content: f.content })),
      {
        scenarioId: auditResult.scenarioId,
        scenarioName: auditResult.scenarioName,
        patchedFileIds: nextPatchedFiles,
      }
    );

    // Preserve AI explanations/patches for remaining unpatched findings
    const prevFindingsMap = new Map(
      auditResult.findings.map((f) => [f.id, f])
    );
    const mergedFindings = refreshed.findings.map((f) => {
      const prev = prevFindingsMap.get(f.id);
      if (!prev) return f;
      return {
        ...f,
        aiExplanation: prev.aiExplanation,
        aiImpactSummary: prev.aiImpactSummary,
        patch: prev.patch ?? f.patch,
      };
    });

    setAuditResult({
      ...refreshed,
      aiMode: auditResult.aiMode,
      usedGemini: auditResult.usedGemini,
      model: auditResult.model,
      findings: mergedFindings,
      patches: mergedFindings
        .map((f) => f.patch)
        .filter((p): p is CodePatch => Boolean(p)),
    });
  };

  const selectedFile = useMemo(
    () => auditResult.files.find((f) => f.id === selectedFileId) ?? null,
    [auditResult.files, selectedFileId]
  );

  const selectedNode = useMemo(
    () => auditResult.graph.nodes.find((n) => n.id === selectedFileId) ?? null,
    [auditResult.graph.nodes, selectedFileId]
  );

  const selectedFileFindings = useMemo(
    () =>
      auditResult.findings.filter((f) => f.location.fileId === selectedFileId),
    [auditResult.findings, selectedFileId]
  );

  const scoreTone =
    auditResult.metrics.securityScore >= 80
      ? "safe"
      : auditResult.metrics.securityScore >= 50
        ? "warning"
        : "critical";

  return (
    <section
      id="studio"
      className="border-b border-[var(--pw-border)] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
              Interactive Workspace
            </span>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--pw-text)] sm:text-3xl">
              Patchwork Audit Studio
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={auditResult.usedGemini ? "safe" : "neutral"}>
              {auditResult.usedGemini ? (
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {auditResult.model ?? "Gemini 2.5 Flash"}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Wrench className="h-3 w-3" aria-hidden="true" />
                  Static + Fallback
                </span>
              )}
            </Badge>

            <Button
              size="sm"
              variant="secondary"
              onClick={handleResetScenario}
              disabled={isAnalyzing}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Сбросить сценарий
            </Button>

            <Button
              size="sm"
              variant="primary"
              disabled={isAnalyzing}
              onClick={() =>
                void runServerAudit({
                  scenarioId:
                    activeMode === "scenario" ? activeScenarioId : undefined,
                  scenarioName: auditResult.scenarioName,
                  files: auditResult.files.map((f) => ({
                    id: f.id,
                    path: f.path,
                    content: f.content,
                  })),
                })
              }
              className="gap-1.5"
            >
              {isAnalyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isAnalyzing ? "Аудит..." : "Запустить аудит"}
            </Button>
          </div>
        </div>

        <Card className="overflow-hidden">
          {/* Top Scenario Switcher + Metrics */}
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-4 py-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {DEMO_SCENARIOS.map((scenario) => {
                const isActive =
                  activeMode === "scenario" && activeScenarioId === scenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    onClick={() => handleSelectScenario(scenario)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                      isActive
                        ? "border-[var(--pw-border-strong)] bg-[var(--pw-bg-elevated)] text-[var(--pw-text)] shadow-[var(--pw-shadow-sm)]"
                        : "border-transparent text-[var(--pw-text-secondary)] hover:bg-[var(--pw-bg-elevated)]/60 hover:text-[var(--pw-text)]"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        scenario.tone === "critical" && "bg-[var(--pw-critical)]",
                        scenario.tone === "warning" && "bg-[var(--pw-warning)]",
                        scenario.tone === "safe" && "bg-[var(--pw-safe)]"
                      )}
                    />
                    <span>{scenario.title}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setActiveMode("custom")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                  activeMode === "custom"
                    ? "border-[var(--pw-border-strong)] bg-[var(--pw-bg-elevated)] text-[var(--pw-text)] shadow-[var(--pw-shadow-sm)]"
                    : "border-transparent text-[var(--pw-text-secondary)] hover:bg-[var(--pw-bg-elevated)]/60 hover:text-[var(--pw-text)]"
                )}
              >
                Свой код / JSON
              </button>
            </div>

            {/* Compact Metric Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={scoreTone} className="gap-1.5">
                <Activity className="h-3 w-3" aria-hidden="true" />
                Health {auditResult.metrics.securityScore}/100
              </Badge>
              <Badge tone="critical" dot>
                Critical: {auditResult.metrics.criticalCount}
              </Badge>
              <Badge tone="warning" dot>
                Warnings: {auditResult.metrics.warningCount}
              </Badge>
              <Badge tone="neutral">
                Cycles: {auditResult.metrics.circularDependencies}
              </Badge>
            </div>
          </div>

          {/* Executive Summary Strip */}
          {activeMode !== "custom" && (
            <div className="border-b border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] px-4 py-2.5 text-xs text-[var(--pw-text-secondary)]">
              <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-tertiary)]">
                Summary
              </span>
              {auditResult.executiveSummary}
            </div>
          )}

          {activeMode === "custom" ? (
            <CustomCodePanel
              isAnalyzing={isAnalyzing}
              onRunCustomAudit={(customFiles, label) => {
                setAppliedPatchIds(new Set());
                setPatchedFileIds(new Set());
                setActiveMode("scenario");
                setActiveScenarioId("custom");
                const instant = runStaticAnalysis(customFiles, {
                  scenarioName: label,
                });
                setAuditResult(instant);
                setSelectedFileId(
                  instant.findings[0]?.location.fileId ??
                    instant.files[0]?.id ??
                    null
                );
                void runServerAudit({
                  files: customFiles,
                  scenarioName: label,
                });
              }}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-[var(--pw-border)]">
              {/* Left: React Flow Blast Radius Graph */}
              <div className="min-w-0 lg:col-span-7">
                <ModuleGraph
                  graph={auditResult.graph}
                  selectedFileId={selectedFileId}
                  onSelectFile={(id) => setSelectedFileId(id)}
                />
              </div>

              {/* Right: File Inspector + Side-by-Side Diff */}
              <div className="min-w-0 border-t border-[var(--pw-border)] lg:col-span-5 lg:border-t-0 lg:h-[560px]">
                <FileInspector
                  key={selectedFileId ?? "empty"}
                  file={selectedFile}
                  node={selectedNode}
                  allFiles={auditResult.files}
                  findings={selectedFileFindings}
                  appliedPatchIds={appliedPatchIds}
                  onSelectFile={(id) => setSelectedFileId(id)}
                  onApplyPatch={handleApplyPatch}
                />
              </div>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
