"use client";

import { Check, Sparkles, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import type { CodePatch } from "@/types/patchwork";

interface DiffViewerProps {
  patch: CodePatch;
  isApplied: boolean;
  onApplyPatch: (patch: CodePatch) => void;
}

export function DiffViewer({
  patch,
  isApplied,
  onApplyPatch,
}: DiffViewerProps) {
  const removedOrContext = patch.diffLines.filter((l) => l.type !== "added");
  const addedOrContext = patch.diffLines.filter((l) => l.type !== "removed");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--pw-text)]">
              {patch.title}
            </span>
          </div>
          <Badge tone={patch.source === "gemini" ? "safe" : "neutral"}>
            {patch.source === "gemini" ? (
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Gemini Patch
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Wrench className="h-3 w-3" aria-hidden="true" />
                Verified Patch
              </span>
            )}
          </Badge>
        </div>
        <p className="text-xs leading-relaxed text-[var(--pw-text-secondary)]">
          {patch.rationale}
        </p>
      </div>

      {/* Side-by-side diff */}
      <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] md:grid-cols-2 md:divide-x md:divide-[var(--pw-border)]">
        {/* Before */}
        <div className="min-w-0">
          <div className="flex items-center justify-between border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-secondary)]">
            <span>Before (Vulnerable)</span>
            <span className="text-[var(--pw-critical)]">−</span>
          </div>
          <div className="max-h-[260px] overflow-auto py-1 font-mono text-[11px] leading-[1.6]">
            {removedOrContext.map((line, index) => (
              <div
                key={`old-${index}`}
                className={cn(
                  "flex gap-2 px-3 whitespace-pre",
                  line.type === "removed" &&
                    "bg-[var(--pw-critical-bg)] text-[var(--pw-critical)]"
                )}
              >
                <span className="w-6 shrink-0 select-none text-right text-[var(--pw-text-tertiary)]">
                  {line.oldLineNumber ?? ""}
                </span>
                <span className="w-3 shrink-0 select-none">
                  {line.type === "removed" ? "-" : " "}
                </span>
                <span className="min-w-0">{line.content || " "}</span>
              </div>
            ))}
          </div>
        </div>

        {/* After */}
        <div className="min-w-0 border-t border-[var(--pw-border)] md:border-t-0">
          <div className="flex items-center justify-between border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--pw-text-secondary)]">
            <span>After (Hardened)</span>
            <span className="text-[var(--pw-safe)]">+</span>
          </div>
          <div className="max-h-[260px] overflow-auto py-1 font-mono text-[11px] leading-[1.6]">
            {addedOrContext.map((line, index) => (
              <div
                key={`new-${index}`}
                className={cn(
                  "flex gap-2 px-3 whitespace-pre",
                  line.type === "added" &&
                    "bg-[var(--pw-safe-bg)] text-[var(--pw-safe)]"
                )}
              >
                <span className="w-6 shrink-0 select-none text-right text-[var(--pw-text-tertiary)]">
                  {line.newLineNumber ?? ""}
                </span>
                <span className="w-3 shrink-0 select-none">
                  {line.type === "added" ? "+" : " "}
                </span>
                <span className="min-w-0">{line.content || " "}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <Button
          size="sm"
          variant={isApplied ? "secondary" : "primary"}
          disabled={isApplied}
          onClick={() => onApplyPatch(patch)}
          className="gap-1.5"
        >
          {isApplied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--pw-safe)]" aria-hidden="true" />
              Патч применён
            </>
          ) : (
            "Применить патч в демо"
          )}
        </Button>
      </div>
    </div>
  );
}
