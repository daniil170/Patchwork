import { GitFork, SearchCode, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Reveal } from "@/components/ui/Reveal";

const steps = [
  {
    step: "01",
    title: "Deterministic Scan",
    description:
      "Parses imports, circular dependency chains, secret leaks, XSS sinks, eval calls, open CORS, and SQL injection patterns without LLM guesswork.",
    icon: SearchCode,
  },
  {
    step: "02",
    title: "Blast Radius Graph",
    description:
      "Constructs an interactive dependency topology highlighting vulnerable nodes, upstream callers, and architectural bottlenecks.",
    icon: GitFork,
  },
  {
    step: "03",
    title: "Gemini Patch Synthesis",
    description:
      "Passes verified findings and module context to Google Gemini to explain real exploitability and produce minimal side-by-side diffs.",
    icon: Sparkles,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-b border-[var(--pw-border)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mb-10 flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
            Pipeline
          </span>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--pw-text)] sm:text-3xl">
            Facts first. AI reasoning second.
          </h2>
        </Reveal>

        <div className="grid gap-4 md:grid-cols-3">
          {steps.map(({ step, title, description, icon: Icon }, index) => (
            <Reveal key={step} delay={index * 0.06} className="h-full">
              <Card className="h-full transition-colors hover:border-[var(--pw-border-strong)]">
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] text-[var(--pw-text)]">
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs text-[var(--pw-text-tertiary)]">
                      {step}
                    </span>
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
