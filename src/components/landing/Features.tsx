import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";

const features = [
  {
    name: "Static Vulnerability Engine",
    detail:
      "Detects hardcoded secrets, eval/Function, dangerouslySetInnerHTML, SQL string interpolation, TLS bypass, and wildcard CORS.",
    status: "Deterministic",
  },
  {
    name: "Interactive Module Graph",
    detail:
      "Auto-laid-out React Flow topology with dagre ranking, DFS cycle detection, and live blast radius highlighting.",
    status: "Visual",
  },
  {
    name: "Gemini Context & Diffs",
    detail:
      "Structured @google/genai remediation with graceful deterministic fallback when offline or unconfigured.",
    status: "AI-Assisted",
  },
  {
    name: "Zero-Friction Demo & Custom Input",
    detail:
      "Switch 3 realistic multi-file scenarios in one click, or drag-and-drop your own .ts/.tsx/.js modules to audit.",
    status: "Interactive",
  },
];

export function Features() {
  return (
    <section
      id="features"
      className="border-b border-[var(--pw-border)] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal className="mb-10 flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
            Capabilities
          </span>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--pw-text)] sm:text-3xl">
            Precision tooling without visual noise.
          </h2>
        </Reveal>

        <Reveal delay={0.05}>
          <div className="divide-y divide-[var(--pw-border)] overflow-hidden rounded-2xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] shadow-[var(--pw-shadow-sm)]">
            {features.map((item) => (
              <div
                key={item.name}
                className="flex flex-col justify-between gap-3 p-6 transition-colors hover:bg-[var(--pw-bg-subtle)]/40 sm:flex-row sm:items-center"
              >
                <div className="max-w-2xl space-y-1">
                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--pw-text)]">
                    {item.name}
                  </h3>
                  <p className="text-sm text-[var(--pw-text-secondary)]">
                    {item.detail}
                  </p>
                </div>
                <Badge tone="neutral" className="self-start sm:self-center">
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
