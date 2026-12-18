import Link from "next/link";
import { PatchworkLogo } from "@/components/brand/PatchworkLogo";
import { ReplayIntroButton } from "@/components/brand/ReplayIntroButton";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Badge } from "@/components/ui/Badge";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--pw-border)] bg-[var(--pw-bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]"
          >
            <PatchworkLogo size={26} withWordmark />
          </Link>
          <Badge tone="neutral" className="hidden sm:inline-flex">
            GenHacks
          </Badge>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-[13px] font-medium text-[var(--pw-text-secondary)] md:flex"
        >
          <Link
            href="/studio"
            className="transition-colors hover:text-[var(--pw-text)]"
          >
            Studio
          </Link>
          <a
            href="#how-it-works"
            className="transition-colors hover:text-[var(--pw-text)]"
          >
            Architecture
          </a>
          <a
            href="#for-who"
            className="transition-colors hover:text-[var(--pw-text)]"
          >
            Built For
          </a>
          <a
            href="#features"
            className="transition-colors hover:text-[var(--pw-text)]"
          >
            Capabilities
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/studio"
            className="inline-flex rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] px-3 py-1.5 text-[13px] font-medium text-[var(--pw-text)] transition-colors hover:border-[var(--pw-border-strong)] hover:bg-[var(--pw-bg-subtle)]"
          >
            Launch Studio
          </Link>
          <ReplayIntroButton variant="icon" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
