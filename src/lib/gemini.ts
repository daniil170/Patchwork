import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { computeLineDiff } from "@/lib/analyzer/diff";
import type {
  AuditResult,
  CodePatch,
  DemoScenario,
  ProjectFile,
  VulnerabilityFinding,
} from "@/types/patchwork";

const DEFAULT_MODEL = "gemini-2.5-flash";
const GEMINI_TIMEOUT_MS = 12_000;

const GeminiItemSchema = z.object({
  findingId: z.string(),
  explanation: z.string(),
  impactSummary: z.string(),
  patchTitle: z.string(),
  patchRationale: z.string(),
  patchedContent: z.string(),
});

const GeminiResponseSchema = z.object({
  executiveSummary: z.string(),
  items: z.array(GeminiItemSchema),
});

export function getGeminiStatus() {
  const apiKey = process.env.GEMINI_API_KEY;
  return {
    configured: Boolean(apiKey && apiKey.trim().length > 0),
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
  };
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({ apiKey });
}

function applyFallbackInsights(
  result: AuditResult,
  scenario?: DemoScenario
): AuditResult {
  const filesById = new Map<string, ProjectFile>(
    result.files.map((f) => [f.id, f])
  );

  const enrichedFindings: VulnerabilityFinding[] = result.findings.map(
    (finding) => {
      const file = filesById.get(finding.location.fileId);
      const curated = scenario?.fallbackInsights.find(
        (item) =>
          item.ruleId === finding.ruleId &&
          item.filePath === finding.location.filePath
      );

      if (curated && file) {
        const patch: CodePatch = {
          id: `patch-${finding.id}`,
          findingId: finding.id,
          fileId: file.id,
          filePath: file.path,
          title: curated.patchTitle,
          rationale: curated.patchRationale,
          originalCode: file.content,
          patchedCode: curated.patchedContent,
          diffLines: computeLineDiff(file.content, curated.patchedContent),
          applied: false,
          source: "fallback",
        };

        return {
          ...finding,
          aiExplanation: curated.explanation,
          aiImpactSummary: curated.impactSummary,
          patch,
        };
      }

      const blastNames = finding.blastRadiusFileIds
        .map((id) => filesById.get(id)?.name ?? id)
        .join(", ");

      return {
        ...finding,
        aiExplanation: finding.message,
        aiImpactSummary:
          finding.blastRadiusCount > 0
            ? `Blast Radius: ${finding.blastRadiusCount} downstream module(s) (${blastNames}).`
            : "Isolated module (0 downstream dependents).",
      };
    }
  );

  const patches = enrichedFindings
    .map((f) => f.patch)
    .filter((p): p is CodePatch => Boolean(p));

  const useScenarioSummary =
    Boolean(scenario?.fallbackSummary) &&
    enrichedFindings.length > 0 &&
    result.files.every((f) => {
      const orig = scenario?.files.find((sf) => sf.path === f.path);
      return orig && orig.content === f.content;
    });

  return {
    ...result,
    aiMode: "fallback",
    usedGemini: false,
    findings: enrichedFindings,
    patches,
    executiveSummary: useScenarioSummary
      ? scenario!.fallbackSummary
      : result.executiveSummary,
  };
}

function buildGeminiPrompt(result: AuditResult): string {
  const filesById = new Map(result.files.map((f) => [f.id, f]));

  const findingsPayload = result.findings.slice(0, 8).map((finding) => {
    const file = filesById.get(finding.location.fileId);
    const dependents = finding.blastRadiusFileIds.map(
      (id) => filesById.get(id)?.path ?? id
    );
    return {
      findingId: finding.id,
      ruleId: finding.ruleId,
      severity: finding.severity,
      filePath: finding.location.filePath,
      line: finding.location.line,
      evidence: finding.deterministicEvidence,
      blastRadiusDependents: dependents,
      fileContent: file?.content ?? "",
    };
  });

  return [
    "You are Patchwork's security & architecture auditor.",
    "You receive deterministic static analysis findings and module blast-radius context.",
    "For each finding, explain why it is dangerous in this specific dependency graph and provide complete, clean, drop-in patched file content that fixes the issue without breaking exports.",
    "Return strict JSON matching the schema. Do not invent findings not listed.",
    JSON.stringify({
      metrics: result.metrics,
      circularPaths: result.graph.circularPaths.map((cycle) =>
        cycle.map((id) => filesById.get(id)?.path ?? id)
      ),
      findings: findingsPayload,
    }),
  ].join("\n\n");
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Gemini request timed out after ${ms}ms`));
    }, ms);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function enrichAuditWithGemini(
  baseResult: AuditResult,
  options?: { scenario?: DemoScenario; includeAiInsights?: boolean }
): Promise<AuditResult> {
  const fallbackResult = applyFallbackInsights(baseResult, options?.scenario);

  if (options?.includeAiInsights === false || baseResult.findings.length === 0) {
    return fallbackResult;
  }

  const client = createGeminiClient();
  if (!client) {
    return fallbackResult;
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;

  try {
    const response = await withTimeout(
      client.models.generateContent({
        model,
        contents: buildGeminiPrompt(baseResult),
        config: {
          temperature: 0.15,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    findingId: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                    impactSummary: { type: Type.STRING },
                    patchTitle: { type: Type.STRING },
                    patchRationale: { type: Type.STRING },
                    patchedContent: { type: Type.STRING },
                  },
                  required: [
                    "findingId",
                    "explanation",
                    "impactSummary",
                    "patchTitle",
                    "patchRationale",
                    "patchedContent",
                  ],
                },
              },
            },
            required: ["executiveSummary", "items"],
          },
        },
      }),
      GEMINI_TIMEOUT_MS
    );

    const rawText = response.text?.trim();
    if (!rawText) {
      return fallbackResult;
    }

    const parsed = GeminiResponseSchema.safeParse(JSON.parse(rawText));
    if (!parsed.success) {
      return fallbackResult;
    }

    const itemByFindingId = new Map(
      parsed.data.items.map((item) => [item.findingId, item])
    );
    const filesById = new Map(fallbackResult.files.map((f) => [f.id, f]));

    const geminiFindings: VulnerabilityFinding[] = fallbackResult.findings.map(
      (finding) => {
        const aiItem = itemByFindingId.get(finding.id);
        const file = filesById.get(finding.location.fileId);
        if (!aiItem || !file) return finding;

        const hasMeaningfulPatch =
          aiItem.patchedContent.trim().length > 0 &&
          aiItem.patchedContent.trim() !== file.content.trim();

        const patch: CodePatch | undefined = hasMeaningfulPatch
          ? {
              id: `patch-${finding.id}`,
              findingId: finding.id,
              fileId: file.id,
              filePath: file.path,
              title: aiItem.patchTitle,
              rationale: aiItem.patchRationale,
              originalCode: file.content,
              patchedCode: aiItem.patchedContent,
              diffLines: computeLineDiff(file.content, aiItem.patchedContent),
              applied: false,
              source: "gemini",
            }
          : finding.patch;

        return {
          ...finding,
          aiExplanation: aiItem.explanation,
          aiImpactSummary: aiItem.impactSummary,
          patch,
        };
      }
    );

    const patches = geminiFindings
      .map((f) => f.patch)
      .filter((p): p is CodePatch => Boolean(p));

    return {
      ...fallbackResult,
      aiMode: "gemini",
      usedGemini: true,
      model,
      findings: geminiFindings,
      patches,
      executiveSummary:
        parsed.data.executiveSummary || fallbackResult.executiveSummary,
    };
  } catch {
    return fallbackResult;
  }
}
