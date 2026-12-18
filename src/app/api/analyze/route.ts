import { NextResponse } from "next/server";
import { z } from "zod";
import { runStaticAnalysis } from "@/lib/analyzer";
import { getDemoScenarioById } from "@/lib/demo-scenarios";
import { enrichAuditWithGemini } from "@/lib/gemini";

const AnalyzeRequestSchema = z
  .object({
    scenarioId: z.string().min(1).optional(),
    scenarioName: z.string().optional(),
    includeAiInsights: z.boolean().optional().default(true),
    patchedFileIds: z.array(z.string()).optional(),
    files: z
      .array(
        z.object({
          id: z.string().optional(),
          path: z.string().min(1),
          content: z.string(),
        })
      )
      .optional(),
  })
  .refine(
    (data) => Boolean(data.scenarioId) || Boolean(data.files && data.files.length > 0),
    {
      message: "Provide either scenarioId or a non-empty files array",
    }
  );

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

    const scenario = parsed.data.scenarioId
      ? getDemoScenarioById(parsed.data.scenarioId)
      : undefined;

    if (parsed.data.scenarioId && !scenario && (!parsed.data.files || parsed.data.files.length === 0)) {
      return NextResponse.json(
        { error: `Unknown scenarioId: ${parsed.data.scenarioId}` },
        { status: 404 }
      );
    }

    const inputFiles =
      parsed.data.files && parsed.data.files.length > 0
        ? parsed.data.files
        : scenario!.files.map((f) => ({
            id: f.id,
            path: f.path,
            content: f.content,
          }));

    const baseResult = runStaticAnalysis(inputFiles, {
      auditId: `audit-${Date.now()}`,
      analyzedAt: new Date().toISOString(),
      scenarioId: scenario?.id ?? parsed.data.scenarioId,
      scenarioName: parsed.data.scenarioName ?? scenario?.title,
      patchedFileIds: parsed.data.patchedFileIds
        ? new Set(parsed.data.patchedFileIds)
        : undefined,
    });

    const finalResult = await enrichAuditWithGemini(baseResult, {
      scenario,
      includeAiInsights: parsed.data.includeAiInsights,
    });

    return NextResponse.json(finalResult);
  } catch {
    return NextResponse.json(
      { error: "Failed to process audit request" },
      { status: 500 }
    );
  }
}
