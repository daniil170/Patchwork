import { PatchworkLogo } from "@/components/brand/PatchworkLogo";
import { ReplayIntroButton } from "@/components/brand/ReplayIntroButton";

export function Footer() {
  return (
    <footer className="border-t border-[var(--pw-border)] bg-[var(--pw-bg)]">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-[13px] text-[var(--pw-text-secondary)] sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3">
          <PatchworkLogo size={20} withWordmark wordmarkClassName="text-[13px]" />
          <span className="text-[var(--pw-text-tertiary)]">·</span>
          <span>Visual Architecture & Security Auditor</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--pw-text-tertiary)]">
          <span>Deterministic AST + Google Gemini</span>
          <span>·</span>
          <span>GenHacks 2026</span>
          <ReplayIntroButton variant="pill" />
        </div>
      </div>
    </footer>
  );
}
