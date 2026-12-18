import Link from "next/link";
import { ArrowRight, GitFork, Layers, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";
import { DEMO_SCENARIOS } from "@/lib/demo-scenarios";
import { cn } from "@/lib/utils";

export function StudioCTA() {
  return (
    <section className="border-b border-[var(--pw-border)] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          <Card className="overflow-hidden">
            <div className="flex flex-col justify-between gap-4 border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-6 py-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Full-Viewport Workspace</span>
                </div>
                <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--pw-text)] sm:text-2xl">
                  Launch Patchwork Studio
                </h2>
              </div>

              <Link
                href="/studio"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--pw-accent-ink)] px-4 text-sm font-medium text-[var(--pw-accent-ink-contrast)] shadow-[var(--pw-shadow-sm)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]"
              >
                Launch Studio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 p-6 md:grid-cols-3">
              {DEMO_SCENARIOS.map((scenario) => (
                <Link
                  key={scenario.id}
                  href={`/studio?scenario=${scenario.id}`}
                  className="group flex flex-col justify-between gap-4 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)] p-4 transition-all hover:border-[var(--pw-border-strong)] hover:bg-[var(--pw-bg-subtle)]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[var(--pw-text-tertiary)]">
                        {scenario.files.length} modules
                      </span>
                      <Badge tone={scenario.tone} dot>
                        {scenario.badge}
                      </Badge>
                    </div>
                    <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--pw-text)]">
                      {scenario.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--pw-text-secondary)]">
                      {scenario.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--pw-border)] pt-3 font-mono text-[11px] text-[var(--pw-text-secondary)] group-hover:text-[var(--pw-text)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          scenario.tone === "critical" &&
                            "bg-[var(--pw-critical)]",
                          scenario.tone === "warning" &&
                            "bg-[var(--pw-warning)]",
                          scenario.tone === "safe" && "bg-[var(--pw-safe)]"
                        )}
                      />
                      {scenario.subtitle}
                    </span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pw-border)] bg-[var(--pw-bg-subtle)]/50 px-6 py-3 font-mono text-[11px] text-[var(--pw-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <GitFork className="h-3.5 w-3.5" aria-hidden="true" />
                Dagre DAG + Blast Radius Inspector
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Gemini 2.5 Flash + Deterministic Fallback
              </span>
            </div>
          </Card>
        </Reveal>
      </div>
    </section>
  );
}
