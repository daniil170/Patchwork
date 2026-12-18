"use client";

import Link from "next/link";
import { ArrowRight, MousePointerClick, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Badge } from "@/components/ui/Badge";

const quickScenarios = [
  { id: "ecommerce-checkout", label: "E-Commerce Checkout" },
  { id: "auth-middleware", label: "Auth Middleware" },
  { id: "ai-saas-starter", label: "AI SaaS Starter" },
];

export function Hero() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden border-b border-[var(--pw-border)]">
      <div
        aria-hidden="true"
        className="pw-grid-bg pointer-events-none absolute inset-0 opacity-[0.35] [mask-image:radial-gradient(ellipse_65%_65%_at_50%_20%,#000_40%,transparent_100%)]"
      />
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pb-24 sm:pt-24">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-start gap-6"
        >
          <Badge tone="neutral" dot>
            Deterministic Static Analysis + Gemini 2.5 Flash
          </Badge>

          <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-[-0.035em] text-[var(--pw-text)] sm:text-5xl md:text-6xl md:leading-[1.06]">
            See the blast radius before shipping AI-generated code.
          </h1>

          <p className="max-w-2xl text-pretty text-base leading-relaxed text-[var(--pw-text-secondary)] sm:text-lg">
            Patchwork runs deterministic static security &amp; dependency checks
            first, maps module blast radius across your codebase, and uses
            Google Gemini to explain context and synthesize clean side-by-side
            patches.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/studio"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--pw-accent-ink)] px-5 text-sm font-medium text-[var(--pw-accent-ink-contrast)] shadow-[var(--pw-shadow-sm)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]"
            >
              Launch Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] px-5 text-sm font-medium text-[var(--pw-text)] shadow-[var(--pw-shadow-sm)] transition-colors hover:border-[var(--pw-border-strong)] hover:bg-[var(--pw-bg-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]"
            >
              <ShieldCheck
                className="h-4 w-4 text-[var(--pw-safe)]"
                aria-hidden="true"
              />
              How It Works
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)]/90 px-3 py-2 text-xs text-[var(--pw-text-secondary)] shadow-[var(--pw-shadow-sm)]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--pw-text)]">
              <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
              Try live demo in 1 click:
            </span>
            {quickScenarios.map((item) => (
              <Link
                key={item.id}
                href={`/studio?scenario=${item.id}`}
                className="rounded-md border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:text-[var(--pw-text)]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone="critical" dot>
              Secret Leaks &amp; Injections
            </Badge>
            <Badge tone="warning" dot>
              Circular Imports &amp; CORS
            </Badge>
            <Badge tone="safe" dot>
              Verified Side-by-Side Diffs
            </Badge>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
