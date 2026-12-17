import * as React from "react";
import { cn } from "@/lib/utils";
import type { SecuritySeverity, SecurityStatus } from "@/types/patchwork";

export type BadgeTone = SecurityStatus | SecuritySeverity | "neutral";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

const toneStyles: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--pw-bg-subtle)] text-[var(--pw-text-secondary)] border-[var(--pw-border)]",
  info:
    "bg-[var(--pw-bg-subtle)] text-[var(--pw-text)] border-[var(--pw-border-strong)]",
  critical:
    "bg-[var(--pw-critical-bg)] text-[var(--pw-critical)] border-[var(--pw-critical-border)]",
  warning:
    "bg-[var(--pw-warning-bg)] text-[var(--pw-warning)] border-[var(--pw-warning-border)]",
  safe:
    "bg-[var(--pw-safe-bg)] text-[var(--pw-safe)] border-[var(--pw-safe-border)]",
  patched:
    "bg-[var(--pw-safe-bg)] text-[var(--pw-safe)] border-[var(--pw-safe-border)]",
};

const dotColors: Record<BadgeTone, string> = {
  neutral: "bg-[var(--pw-text-tertiary)]",
  info: "bg-[var(--pw-text-secondary)]",
  critical: "bg-[var(--pw-critical)]",
  warning: "bg-[var(--pw-warning)]",
  safe: "bg-[var(--pw-safe)]",
  patched: "bg-[var(--pw-safe)]",
};

export function Badge({
  className,
  tone = "neutral",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium leading-4 tracking-tight",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotColors[tone])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
