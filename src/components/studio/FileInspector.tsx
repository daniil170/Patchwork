"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileCode2,
  GitFork,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import type {
  CodePatch,
  GraphNode,
  ProjectFile,
  VulnerabilityFinding,
} from "@/types/patchwork";
import { DiffViewer } from "./DiffViewer";

interface FileInspectorProps {
  file: ProjectFile | null;
  node: GraphNode | null;
  allFiles: ProjectFile[];
  findings: VulnerabilityFinding[];
  appliedPatchIds: Set<string>;
  onSelectFile: (fileId: string) => void;
  onApplyPatch: (patch: CodePatch) => void;
}

type InspectorTab = "findings" | "diff";

export function FileInspector({
  file,
  node,
  allFiles,
  findings,
  appliedPatchIds,
  onSelectFile,
  onApplyPatch,
}: FileInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("findings");
  const [selectedPatchId, setSelectedPatchId] = useState<string | null>(null);

  if (!file || !node) {
    return (
      <div className="flex h-full min-h-[440px] flex-col items-center justify-center p-8 text-center">
        <FileCode2
          className="mb-3 h-7 w-7 text-[var(--pw-text-tertiary)]"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-[var(--pw-text)]">
          Select a module node on the graph
        </p>
        <p className="mt-1 max-w-xs text-xs text-[var(--pw-text-secondary)]">
          Inspect deterministic findings, blast radius impact, and side-by-side
          Gemini patches.
        </p>
      </div>
    );
  }

  const patches = findings
    .map((f) => f.patch)
    .filter((p): p is CodePatch => Boolean(p));

  const activePatch =
    patches.find((p) => p.id === selectedPatchId) ?? patches[0] ?? null;

  const filesById = new Map(allFiles.map((f) => [f.id, f]));
  const impactedFiles = node.data.blastRadiusFileIds
    .map((id) => filesById.get(id))
    .filter((f): f is ProjectFile => Boolean(f));

  const statusTone =
    node.data.status === "patched" ? "patched" : node.data.status;

  return (
    <div className="flex h-full flex-col">
      {/* File Header */}
      <div className="border-b border-[var(--pw-border)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileCode2
                className="h-4 w-4 shrink-0 text-[var(--pw-text-secondary)]"
                aria-hidden="true"
              />
              <h3 className="truncate font-mono text-sm font-semibold text-[var(--pw-text)]">
                {file.path}
              </h3>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--pw-text-secondary)]">
              <span>Imports: {node.data.outDegree}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <GitFork className="h-3 w-3" aria-hidden="true" />
                Blast Radius: {node.data.blastRadiusScore}
              </span>
            </div>
          </div>

          <Badge tone={statusTone} dot className="shrink-0 capitalize">
            {node.data.status}
          </Badge>
        </div>

        {/* Clickable Blast Radius Dependents */}
        {impactedFiles.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-tertiary)]">
              Impacts:
            </span>
            {impactedFiles.map((dep) => (
              <button
                key={dep.id}
                type="button"
                onClick={() => onSelectFile(dep.id)}
                className="inline-flex items-center gap-0.5 rounded-md border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-2 py-0.5 font-mono text-[10px] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:text-[var(--pw-text)] cursor-pointer"
              >
                {dep.name}
                <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Accessible Inspector Tabs */}
      <div
        role="tablist"
        aria-label="File inspector views"
        className="flex border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)]/60 px-4"
      >
        <button
          type="button"
          role="tab"
          id="tab-findings"
          aria-selected={activeTab === "findings"}
          onClick={() => setActiveTab("findings")}
          className={cn(
            "relative px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
            activeTab === "findings"
              ? "text-[var(--pw-text)] after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-[var(--pw-text)]"
              : "text-[var(--pw-text-secondary)] hover:text-[var(--pw-text)]"
          )}
        >
          Findings ({findings.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-diff"
          aria-selected={activeTab === "diff"}
          onClick={() => setActiveTab("diff")}
          className={cn(
            "relative px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer",
            activeTab === "diff"
              ? "text-[var(--pw-text)] after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-[var(--pw-text)]"
              : "text-[var(--pw-text-secondary)] hover:text-[var(--pw-text)]"
          )}
        >
          Patch / Diff ({patches.length})
        </button>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "findings" ? (
          <div role="tabpanel" aria-labelledby="tab-findings" className="space-y-3">
            {findings.length === 0 ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-[var(--pw-safe-border)] bg-[var(--pw-safe-bg)] p-3.5">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pw-safe)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[var(--pw-safe)]">
                      {node.data.status === "patched"
                        ? "Module patched & verified"
                        : "No security issues detected"}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--pw-text-secondary)]">
                      Static security rules and cycle checks pass cleanly on{" "}
                      <span className="font-mono">{file.name}</span>.
                    </p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)]">
                  <div className="border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-secondary)]">
                    Module Source Preview
                  </div>
                  <pre className="max-h-[280px] overflow-auto p-3 font-mono text-[11px] leading-relaxed text-[var(--pw-text-secondary)]">
                    <code>{file.content}</code>
                  </pre>
                </div>
              </div>
            ) : (
              findings.map((finding) => {
                const Icon =
                  finding.severity === "critical"
                    ? ShieldAlert
                    : AlertTriangle;

                return (
                  <div
                    key={finding.id}
                    className="rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)] p-3.5 transition-colors hover:border-[var(--pw-border-strong)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            finding.severity === "critical"
                              ? "text-[var(--pw-critical)]"
                              : "text-[var(--pw-warning)]"
                          )}
                          aria-hidden="true"
                        />
                        <h4 className="text-xs font-semibold text-[var(--pw-text)]">
                          {finding.title}
                        </h4>
                      </div>
                      <Badge tone={finding.severity} className="shrink-0">
                        L{finding.location.line} · {finding.severity}
                      </Badge>
                    </div>

                    <div className="mt-2 overflow-x-auto rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--pw-text)]">
                      {finding.location.snippet}
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-tertiary)]">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        Contextual Analysis
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--pw-text-secondary)]">
                        {finding.aiExplanation ?? finding.message}
                      </p>
                      {finding.aiImpactSummary && (
                        <p className="font-mono text-[11px] text-[var(--pw-text-tertiary)]">
                          {finding.aiImpactSummary}
                        </p>
                      )}
                    </div>

                    {finding.patch && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPatchId(finding.patch!.id);
                            setActiveTab("diff");
                          }}
                          className="font-mono text-[11px] font-medium text-[var(--pw-text)] underline-offset-4 hover:underline cursor-pointer"
                        >
                          Inspect Patch / Diff →
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div role="tabpanel" aria-labelledby="tab-diff" className="space-y-3">
            {patches.length === 0 || !activePatch ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-[var(--pw-border)] p-6 text-center">
                <p className="text-xs font-medium text-[var(--pw-text)]">
                  No pending patches for {file.name}
                </p>
                <p className="mt-1 text-xs text-[var(--pw-text-secondary)]">
                  This module is already clean or requires manual architectural
                  review.
                </p>
              </div>
            ) : (
              <>
                {patches.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {patches.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPatchId(p.id)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer",
                          activePatch.id === p.id
                            ? "border-[var(--pw-text)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)]"
                            : "border-[var(--pw-border)] text-[var(--pw-text-secondary)] hover:text-[var(--pw-text)]"
                        )}
                      >
                        Patch #{idx + 1}
                      </button>
                    ))}
                  </div>
                )}
                <DiffViewer
                  patch={activePatch}
                  isApplied={appliedPatchIds.has(activePatch.id)}
                  onApplyPatch={onApplyPatch}
                />
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
