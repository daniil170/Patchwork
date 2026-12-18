import { Suspense } from "react";
import type { Metadata } from "next";
import { PatchworkStudio } from "@/components/studio/PatchworkStudio";

export const metadata: Metadata = {
  title: "Studio — Patchwork",
  description:
    "Interactive dependency blast radius graph, deterministic static security auditor, and Gemini patch synthesis.",
};

function StudioLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--pw-bg)] font-mono text-xs text-[var(--pw-text-secondary)]">
      Loading Patchwork Studio...
    </div>
  );
}

async function StudioWithParams({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string }>;
}) {
  const params = await searchParams;
  return (
    <PatchworkStudio
      key={params.scenario ?? "default"}
      initialScenarioId={params.scenario}
    />
  );
}

export default function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string }>;
}) {
  return (
    <Suspense fallback={<StudioLoader />}>
      <StudioWithParams searchParams={searchParams} />
    </Suspense>
  );
}
