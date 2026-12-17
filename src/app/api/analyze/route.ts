import { NextResponse } from "next/server";
import { z } from "zod";
import { runStaticAnalysis } from "@/lib/analyzer";
import { enrichFindingsWithGemini } from "@/lib/gemini";

const AnalyzeRequestSchema = z.object({
  files: z
    .array(
      z.object({
        path: z.string().min(1),
        content: z.string(),
      })
    )
    .min(1, "At least one file is required"),
  scenarioName: z.string().optional(),
  includeAiInsights: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = AnalyzeRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const baseResult = runStaticAnalysis(
      parsed.data.files,
      parsed.data.scenarioName
    );

    if (!parsed.data.includeAiInsights) {
      return NextResponse.json(baseResult);
    }

    const enriched = await enrichFindingsWithGemini(baseResult.findings);
    return NextResponse.json({
      ...baseResult,
      findings: enriched.findings,
      usedGemini: enriched.usedGemini,
      model: enriched.model,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to process audit request" },
      { status: 500 }
    );
  }
}
