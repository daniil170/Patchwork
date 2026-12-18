"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { PatchworkLogo } from "@/components/brand/PatchworkLogo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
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
import { AnimatedNumber } from "./AnimatedNumber";
import {
  CustomCodePanel,
  type CustomCodePanelHandle,
} from "./CustomCodePanel";
import { FileInspector } from "./FileInspector";
import { ModuleGraph } from "./ModuleGraph";
import { ScanProgressBar } from "./ScanProgressBar";

function buildInitialScenarioResult(
  scenario: DemoScenario,
  patchedFileIds?: Set<string>
): AuditResult {
  const base = runStaticAnalysis(
    scenario.files.map((f) => ({ id: f.id, path: f.path, content: f.content })),
    {
      scenarioId: scenario.id,
      scenarioName: scenario.title,
      patchedFileIds,
    }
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

interface PatchworkStudioProps {
  initialScenarioId?: string;
}

export function PatchworkStudio({ initialScenarioId }: PatchworkStudioProps) {
  const prefersReducedMotion = useReducedMotion();
  const initialScenario =
    (initialScenarioId ? getDemoScenarioById(initialScenarioId) : undefined) ??
    DEMO_SCENARIOS[0];

  const [activeTab, setActiveTab] = useState<"workspace" | "custom">(
    "workspace"
  );
  const [activeSource, setActiveSource] = useState<"scenario" | "custom">(
    "scenario"
  );
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    initialScenario.id
  );
  const [auditResult, setAuditResult] = useState<AuditResult>(() =>
    buildInitialScenarioResult(initialScenario)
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
  const [scanStep, setScanStep] = useState(0); // 0..3 scanning, 4 complete
  const [scanningNodeIndex, setScanningNodeIndex] = useState(-1);
  const [apiError, setApiError] = useState<string | null>(null);

  const customPanelRef = useRef<CustomCodePanelHandle>(null);
  const auditRunIdRef = useRef(0);

  const runServerAudit = useCallback(
    async (payload: {
      scenarioId?: string;
      scenarioName?: string;
      patchedFileIds?: string[];
      files?: Array<{ id?: string; path: string; content: string }>;
    }) => {
      const runId = ++auditRunIdRef.current;
      setApiError(null);
      setIsAnalyzing(true);
      setScanStep(0);

      const nodeCount = Math.max(
        1,
        payload.files?.length ?? auditResult.graph.nodes.length
      );

      // Cycle pulse highlight across graph nodes while scanning
      let nodeTicker: number | undefined;
      if (!prefersReducedMotion) {
        let cursor = 0;
        setScanningNodeIndex(0);
        nodeTicker = window.setInterval(() => {
          cursor = (cursor + 1) % nodeCount;
          setScanningNodeIndex(cursor);
        }, 260);
      }

      const fetchPromise = (async (): Promise<
        { ok: true; data: AuditResult } | { ok: false; error: string }
      > => {
        try {
          const res = await fetch("/api/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            let errMsg = `Analyze endpoint returned HTTP ${res.status}`;
            try {
              const errJson = (await res.json()) as { error?: string };
              if (errJson?.error) errMsg = errJson.error;
            } catch {
              // ignore non-JSON body
            }
            return { ok: false, error: errMsg };
          }
          const data = (await res.json()) as AuditResult;
          return { ok: true, data };
        } catch {
          return {
            ok: false,
            error: "Network error reaching /api/analyze — showing deterministic fallback.",
          };
        }
      })();

      try {
        if (!prefersReducedMotion) {
          await sleep(460);
          if (auditRunIdRef.current !== runId) return;
          setScanStep(1);

          await sleep(480);
          if (auditRunIdRef.current !== runId) return;
          setScanStep(2);

          await sleep(480);
          if (auditRunIdRef.current !== runId) return;
          setScanStep(3);

          const [outcome] = await Promise.all([fetchPromise, sleep(500)]);
          if (auditRunIdRef.current !== runId) return;

          if (outcome.ok) {
            setAuditResult(outcome.data);
            setSelectedFileId((prev) => {
              const stillExists = outcome.data.files.some((f) => f.id === prev);
              if (stillExists && prev) return prev;
              return (
                outcome.data.findings[0]?.location.fileId ??
                outcome.data.files[0]?.id ??
                null
              );
            });
          } else {
            setApiError(outcome.error);
          }
        } else {
          setScanStep(3);
          const outcome = await fetchPromise;
          if (auditRunIdRef.current !== runId) return;

          if (outcome.ok) {
            setAuditResult(outcome.data);
            setSelectedFileId((prev) => {
              const stillExists = outcome.data.files.some((f) => f.id === prev);
              if (stillExists && prev) return prev;
              return (
                outcome.data.findings[0]?.location.fileId ??
                outcome.data.files[0]?.id ??
                null
              );
            });
          } else {
            setApiError(outcome.error);
          }
        }

        if (auditRunIdRef.current === runId) {
          setScanStep(4);
        }
      } finally {
        if (nodeTicker !== undefined) {
          window.clearInterval(nodeTicker);
        }
        if (auditRunIdRef.current === runId) {
          setScanningNodeIndex(-1);
          setIsAnalyzing(false);
        }
      }
    },
    [auditResult.graph.nodes.length, prefersReducedMotion]
  );

  const handleSelectScenario = (scenario: DemoScenario) => {
    setActiveTab("workspace");
    setActiveSource("scenario");
    setActiveScenarioId(scenario.id);
    setAppliedPatchIds(new Set());
    setPatchedFileIds(new Set());
    setApiError(null);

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

  const handleRunAuditClick = () => {
    if (activeTab === "custom") {
      customPanelRef.current?.submit();
      return;
    }

    void runServerAudit({
      scenarioId: activeSource === "scenario" ? activeScenarioId : undefined,
      scenarioName: auditResult.scenarioName,
      patchedFileIds: Array.from(patchedFileIds),
      files: auditResult.files.map((f) => ({
        id: f.id,
        path: f.path,
        content: f.content,
      })),
    });
  };

  const handleResetScenario = () => {
    setApiError(null);
    if (activeSource === "custom") {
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

    const scenario =
      getDemoScenarioById(activeScenarioId) ?? DEMO_SCENARIOS[0];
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

    const refreshed = runStaticAnalysis(
      updatedFiles.map((f) => ({ id: f.id, path: f.path, content: f.content })),
      {
        scenarioId: auditResult.scenarioId,
        scenarioName: auditResult.scenarioName,
        patchedFileIds: nextPatchedFiles,
      }
    );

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
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[var(--pw-bg)] text-[var(--pw-text)] lg:h-dvh lg:overflow-hidden">
      {/* Top Studio App Bar */}
      <header className="shrink-0 border-b border-[var(--pw-border)] bg-[var(--pw-bg-elevated)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
          {/* Brand & Home Return */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg pr-1 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]"
              title="Back to landing page"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-[var(--pw-text-secondary)]"
                aria-hidden="true"
              />
              <PatchworkLogo size={20} withWordmark />
            </Link>
            <span className="hidden h-4 w-px bg-[var(--pw-border)] sm:inline-block" />
            <span className="hidden font-mono text-[11px] text-[var(--pw-text-secondary)] sm:inline">
              Studio
            </span>
          </div>

          {/* Scenario Switcher + Custom Code Tab */}
          <div className="order-3 flex w-full items-center gap-1 overflow-x-auto pb-1 lg:order-2 lg:w-auto lg:pb-0">
            {DEMO_SCENARIOS.map((scenario) => {
              const isActive =
                activeTab === "workspace" &&
                activeSource === "scenario" &&
                activeScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => handleSelectScenario(scenario)}
                  className={cn(
                    "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
                    isActive
                      ? "border-[var(--pw-border-strong)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)] shadow-[var(--pw-shadow-sm)]"
                      : "border-transparent text-[var(--pw-text-secondary)] hover:bg-[var(--pw-bg-subtle)]/60 hover:text-[var(--pw-text)]"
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
              onClick={() => setActiveTab("custom")}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
                activeTab === "custom"
                  ? "border-[var(--pw-border-strong)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)] shadow-[var(--pw-shadow-sm)]"
                  : "border-transparent text-[var(--pw-text-secondary)] hover:bg-[var(--pw-bg-subtle)]/60 hover:text-[var(--pw-text)]"
              )}
            >
              Custom Code / JSON
            </button>
          </div>

          {/* Actions & Theme */}
          <div className="order-2 flex items-center gap-2 lg:order-3">
            <Badge
              tone={auditResult.usedGemini ? "safe" : "neutral"}
              className="hidden sm:inline-flex"
            >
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
              <span className="hidden sm:inline">Reset</span>
            </Button>

            <Button
              size="sm"
              variant="primary"
              disabled={isAnalyzing}
              onClick={handleRunAuditClick}
              className="gap-1.5"
            >
              {isAnalyzing ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isAnalyzing ? "Auditing..." : "Run Audit"}
            </Button>

            <ThemeToggle />
          </div>
        </div>

        {/* Metrics & Executive Summary Strip */}
        <div className="flex flex-col justify-between gap-2 border-t border-[var(--pw-border)] bg-[var(--pw-bg-subtle)]/70 px-4 py-2 sm:flex-row sm:items-center sm:px-5">
          <div className="min-w-0 truncate text-xs text-[var(--pw-text-secondary)]">
            <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-tertiary)]">
              Summary
            </span>
            {auditResult.executiveSummary}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <Badge tone={scoreTone} className="gap-1.5">
              <Activity className="h-3 w-3" aria-hidden="true" />
              Health <AnimatedNumber value={auditResult.metrics.securityScore} />
              /100
            </Badge>
            <Badge tone="critical" dot>
              Critical: <AnimatedNumber value={auditResult.metrics.criticalCount} />
            </Badge>
            <Badge tone="warning" dot>
              Warnings: <AnimatedNumber value={auditResult.metrics.warningCount} />
            </Badge>
            <Badge tone="neutral">
              Cycles: <AnimatedNumber value={auditResult.metrics.circularDependencies} />
            </Badge>
          </div>
        </div>

        {/* Inline Error Notification (Graceful Fallback Kept) */}
        {apiError && (
          <div className="flex items-center justify-between gap-2 border-t border-[var(--pw-warning-border)] bg-[var(--pw-warning-bg)] px-4 py-1.5 text-xs text-[var(--pw-warning)] sm:px-5">
            <span className="inline-flex items-center gap-2 font-mono text-[11px]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {apiError}
            </span>
            <button
              type="button"
              onClick={() => setApiError(null)}
              aria-label="Dismiss warning"
              className="cursor-pointer rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">
        {activeTab === "custom" ? (
          <div className="h-full overflow-y-auto">
            <CustomCodePanel
              ref={customPanelRef}
              isAnalyzing={isAnalyzing}
              onRunCustomAudit={(customFiles, label) => {
                setAppliedPatchIds(new Set());
                setPatchedFileIds(new Set());
                setActiveSource("custom");
                setActiveTab("workspace");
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
          </div>
        ) : (
          <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-[var(--pw-border)]">
            {/* Left / Center: Scan Progress + Interactive Blast Radius Graph */}
            <div className="flex min-w-0 flex-col min-h-0 lg:col-span-7">
              <ScanProgressBar
                isScanning={isAnalyzing}
                activeStep={scanStep}
                usedGemini={auditResult.usedGemini}
              />
              <div className="flex-1 min-h-[360px]">
                <ModuleGraph
                  graph={auditResult.graph}
                  selectedFileId={selectedFileId}
                  onSelectFile={(id) => setSelectedFileId(id)}
                  isScanning={isAnalyzing}
                  scanningNodeIndex={scanningNodeIndex}
                  className="h-[360px] sm:h-[440px] lg:h-full"
                />
              </div>
            </div>

            {/* Right: Scrollable File Inspector + Side-by-Side Diff */}
            <div className="flex min-w-0 flex-col min-h-0 border-t border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] lg:col-span-5 lg:border-t-0">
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
      </main>
    </div>
  );
}
