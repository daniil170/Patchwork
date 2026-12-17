import { Code2, ShieldAlert, Users } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";

const audiences = [
  {
    title: "Vibe-Coders & Indie Builders",
    description:
      "Catch hardcoded API keys, permissive CORS, and unsafe DOM sinks generated during rapid AI prototyping before deploying to production.",
    icon: Code2,
  },
  {
    title: "Full-Stack Engineers",
    description:
      "Inspect cross-file blast radius and circular import knots at a glance instead of wading through noisy linear linter logs.",
    icon: Users,
  },
  {
    title: "Security-Conscious Teams",
    description:
      "Combine reproducible rule-based detection with grounded Gemini remediation diffs you can audit line-by-line.",
    icon: ShieldAlert,
  },
];

export function ForWho() {
  return (
    <section
      id="for-who"
      className="border-b border-[var(--pw-border)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mb-10 flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
            Built For
          </span>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--pw-text)] sm:text-3xl">
            Clarity from first prompt to production PR.
          </h2>
        </Reveal>

        <div className="grid gap-4 md:grid-cols-3">
          {audiences.map(({ title, description, icon: Icon }, index) => (
            <Reveal key={title} delay={index * 0.06} className="h-full">
              <Card className="h-full transition-colors hover:border-[var(--pw-border-strong)]">
                <CardHeader>
                  <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)]">
                    <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-[var(--pw-text)]">
                    {title}
                  </h3>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-[var(--pw-text-secondary)]">
                    {description}
                  </p>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
