"use client";

import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerIntroReplay } from "./IntroSplash";

interface ReplayIntroButtonProps {
  variant?: "icon" | "pill";
  className?: string;
}

export function ReplayIntroButton({
  variant = "icon",
  className,
}: ReplayIntroButtonProps) {
  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={() => triggerIntroReplay()}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] px-2.5 py-1 font-mono text-[11px] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:text-[var(--pw-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]",
          className
        )}
      >
        <Play className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
        Replay intro
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => triggerIntroReplay()}
      aria-label="Replay intro animation"
      title="Replay intro animation"
      className={cn(
        "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:bg-[var(--pw-bg-subtle)] hover:text-[var(--pw-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]",
        className
      )}
    >
      <Play className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
