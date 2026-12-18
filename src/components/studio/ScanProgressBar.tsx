"use client";

import { Check, Loader2 } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export const SCAN_STEPS = [
  "1. Parsing imports & building DAG...",
  "2. Running static security rules...",
  "3. Detecting cycles & blast radius...",
  "4. Synthesizing explanations & patches (Gemini / Fallback)...",
] as const;

interface ScanProgressBarProps {
  isScanning: boolean;
  activeStep: number; // 0..3 while scanning, 4 when complete
  usedGemini?: boolean;
}

export function ScanProgressBar({
  isScanning,
  activeStep,
  usedGemini,
}: ScanProgressBarProps) {
  const prefersReducedMotion = useReducedMotion();

  if (!isScanning && activeStep === 0) {
    return null;
  }

  const progressPercent = isScanning
    ? Math.min(94, ((activeStep + 1) / SCAN_STEPS.length) * 90)
    : 100;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] px-4 py-2.5"
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--pw-text)]">
            {isScanning ? (
              <Loader2
                className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--pw-text-secondary)]"
                aria-hidden="true"
              />
            ) : (
              <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--pw-safe-bg)] text-[var(--pw-safe)]">
                <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
              </span>
            )}
            <span>
              {isScanning
                ? SCAN_STEPS[Math.min(activeStep, SCAN_STEPS.length - 1)]
                : `Audit complete · ${usedGemini ? "Gemini 2.5 Flash" : "Deterministic Static + Fallback"}`}
            </span>
          </div>

          <div className="hidden items-center gap-1.5 sm:flex">
            {SCAN_STEPS.map((label, idx) => {
              const isDone = !isScanning || idx < activeStep;
              const isCurrent = isScanning && idx === activeStep;
              return (
                <span
                  key={label}
                  title={label}
                  className={cn(
                    "inline-flex h-5 items-center gap-1 rounded-md border px-1.5 font-mono text-[10px] transition-colors",
                    isDone
                      ? "border-[var(--pw-safe-border)] bg-[var(--pw-safe-bg)] text-[var(--pw-safe)]"
                      : isCurrent
                        ? "border-[var(--pw-border-strong)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)]"
                        : "border-[var(--pw-border)] bg-transparent text-[var(--pw-text-tertiary)]"
                  )}
                >
                  {isDone ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </span>
              );
            })}
          </div>
        </div>

        {/* Thin Linear/Apple progress track */}
        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--pw-bg-subtle)]">
          <motion.div
            className={cn(
              "h-full rounded-full",
              isScanning ? "bg-[var(--pw-text)]" : "bg-[var(--pw-safe)]"
            )}
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </div>
      </div>
    </div>
  );
}
