import { Layers } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";

export function StudioPlaceholder() {
  return (
    <section id="studio" className="border-b border-[var(--pw-border)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
              Workspace
            </span>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--pw-text)] sm:text-3xl">
              Patchwork Audit Studio
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="critical" dot>
              Critical
            </Badge>
            <Badge tone="warning" dot>
              Warning
            </Badge>
            <Badge tone="safe" dot>
              Safe
            </Badge>
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--pw-text-secondary)]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono">studio://workspace-initialized</span>
            </div>
            <Badge tone="neutral">Stage 1 Foundation</Badge>
          </div>
          <CardContent className="flex min-h-[260px] flex-col items-center justify-center gap-3 p-10 text-center">
            <p className="max-w-md text-sm font-medium text-[var(--pw-text)]">
              Interactive Blast Radius Graph, Finding Inspector &amp; Side-by-Side
              Gemini Diff Viewer
            </p>
            <p className="max-w-lg text-xs leading-relaxed text-[var(--pw-text-secondary)]">
              Design tokens, type contracts, and module boundaries are ready. The
              deterministic analyzer engine, Gemini integration, and React Flow
              canvas will mount here next.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
