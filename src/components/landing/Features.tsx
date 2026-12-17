import { Badge } from "@/components/ui/Badge";

const features = [
  {
    name: "Static Vulnerability Engine",
    detail: "Detects hardcoded secrets, eval/Function, dangerouslySetInnerHTML, SQL string interpolation, and wildcard CORS.",
    status: "Deterministic",
  },
  {
    name: "Interactive Module Graph",
    detail: "Auto-laid-out React Flow topology with dagre ranking, cycle detection, and node-level security status.",
    status: "Visual",
  },
  {
    name: "Gemini Context & Diffs",
    detail: "Structured @google/genai remediation with graceful deterministic fallback when offline or unconfigured.",
    status: "AI-Assisted",
  },
  {
    name: "Zero-Friction Demo Scenarios",
    detail: "Preloaded real-world vulnerabilities ready to audit, inspect, and patch directly in the browser.",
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
        <div className="mb-10 flex flex-col gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--pw-text-secondary)]">
            Capabilities
          </span>
          <h2 className="text-2xl font-semibold tracking-[-0.025em] text-[var(--pw-text)] sm:text-3xl">
            Precision tooling without visual noise.
          </h2>
        </div>

        <div className="divide-y divide-[var(--pw-border)] overflow-hidden rounded-2xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)]">
          {features.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between gap-3 p-6 sm:flex-row sm:items-center"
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
      </div>
    </section>
  );
}
