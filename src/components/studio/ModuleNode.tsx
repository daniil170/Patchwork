"use client";

import { memo } from "react";
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { GraphNodeData, SecurityStatus } from "@/types/patchwork";

export type PatchworkFlowNode = Node<
  GraphNodeData & {
    isSelected?: boolean;
    isBlastImpacted?: boolean;
    isDependencyOfSelected?: boolean;
    isDimmed?: boolean;
    isScanningActive?: boolean;
    isScanningQueued?: boolean;
  },
  "moduleNode"
>;

const statusConfig: Record<
  SecurityStatus,
  {
    label: string;
    dotClass: string;
    pillClass: string;
    accentBorder: string;
  }
> = {
  critical: {
    label: "Critical",
    dotClass: "bg-[var(--pw-critical)]",
    pillClass:
      "bg-[var(--pw-critical-bg)] text-[var(--pw-critical)] border-[var(--pw-critical-border)]",
    accentBorder: "border-[var(--pw-critical-border)]",
  },
  warning: {
    label: "Warning",
    dotClass: "bg-[var(--pw-warning)]",
    pillClass:
      "bg-[var(--pw-warning-bg)] text-[var(--pw-warning)] border-[var(--pw-warning-border)]",
    accentBorder: "border-[var(--pw-warning-border)]",
  },
  safe: {
    label: "Safe",
    dotClass: "bg-[var(--pw-safe)]",
    pillClass:
      "bg-[var(--pw-safe-bg)] text-[var(--pw-safe)] border-[var(--pw-safe-border)]",
    accentBorder: "border-[var(--pw-border)]",
  },
  patched: {
    label: "Patched",
    dotClass: "bg-[var(--pw-safe)]",
    pillClass:
      "bg-[var(--pw-safe-bg)] text-[var(--pw-safe)] border-[var(--pw-safe-border)]",
    accentBorder: "border-[var(--pw-safe-border)]",
  },
};

function ModuleNodeComponent({ data }: NodeProps<PatchworkFlowNode>) {
  const cfg = statusConfig[data.status];
  const dirPath = data.filePath.includes("/")
    ? data.filePath.slice(0, data.filePath.lastIndexOf("/"))
    : "root";

  return (
    <div
      className={cn(
        "group relative w-[224px] rounded-xl border bg-[var(--pw-bg-elevated)] px-3.5 py-2.5 text-left shadow-[var(--pw-shadow-sm)] transition-all duration-300",
        data.isScanningQueued
          ? "border-[var(--pw-border)] opacity-75"
          : cfg.accentBorder,
        data.isScanningActive &&
          "ring-2 ring-[var(--pw-text)]/55 border-[var(--pw-border-strong)] shadow-[var(--pw-shadow-md)] scale-[1.015]",
        !data.isScanningActive &&
          data.isSelected &&
          "ring-2 ring-[var(--pw-text)] shadow-[var(--pw-shadow-md)]",
        !data.isScanningActive &&
          !data.isSelected &&
          data.isBlastImpacted &&
          "ring-2 ring-[var(--pw-critical)]/60 border-[var(--pw-critical-border)]",
        !data.isScanningActive &&
          !data.isSelected &&
          data.isDependencyOfSelected &&
          "border-[var(--pw-border-strong)]",
        !data.isScanningActive && data.isDimmed && "opacity-45"
      )}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-[var(--pw-border-strong)] !bg-[var(--pw-bg-elevated)]"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-mono text-[12px] font-semibold tracking-tight text-[var(--pw-text)]">
            {data.label}
          </div>
          <div className="truncate font-mono text-[10px] text-[var(--pw-text-tertiary)]">
            {dirPath}
          </div>
        </div>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium transition-colors duration-200",
            data.isScanningActive
              ? "border-[var(--pw-border-strong)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)]"
              : cfg.pillClass
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              data.isScanningActive
                ? "bg-[var(--pw-text)] animate-pulse"
                : cfg.dotClass
            )}
          />
          {data.isScanningActive ? "Scanning" : cfg.label}
        </span>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--pw-border)] pt-2 font-mono text-[10px] text-[var(--pw-text-secondary)]">
        <span>
          {data.findingCount > 0
            ? `${data.findingCount} ${data.findingCount === 1 ? "issue" : "issues"}`
            : "0 issues"}
        </span>

        <div className="flex items-center gap-1.5">
          {data.inCycle && (
            <span
              title="Part of circular dependency"
              className="inline-flex items-center gap-0.5 text-[var(--pw-critical)]"
            >
              <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
              Cycle
            </span>
          )}
          {data.isBlastImpacted && !data.isSelected ? (
            <span className="text-[var(--pw-critical)] font-medium">
              Impacted
            </span>
          ) : (
            <span>Blast: {data.blastRadiusScore}</span>
          )}
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2 !w-2 !border-[var(--pw-border-strong)] !bg-[var(--pw-bg-elevated)]"
      />
    </div>
  );
}

export const ModuleNode = memo(ModuleNodeComponent);
