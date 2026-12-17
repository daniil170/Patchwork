import { GoogleGenAI } from "@google/genai";
import type { VulnerabilityFinding } from "@/types/patchwork";

export interface GeminiConfigStatus {
  configured: boolean;
  model: string;
}

const DEFAULT_MODEL = "gemini-2.5-flash";

export function getGeminiStatus(): GeminiConfigStatus {
  const apiKey = process.env.GEMINI_API_KEY;
  return {
    configured: Boolean(apiKey && apiKey.trim().length > 0),
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
  };
}

export function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({ apiKey });
}

/**
 * Placeholder enrichment hook for Stage 2 Gemini integration with graceful fallback.
 */
export async function enrichFindingsWithGemini(
  findings: VulnerabilityFinding[]
): Promise<{ findings: VulnerabilityFinding[]; usedGemini: boolean; model?: string }> {
  const client = createGeminiClient();
  if (!client || findings.length === 0) {
    return { findings, usedGemini: false };
  }

  return {
    findings,
    usedGemini: false,
    model: DEFAULT_MODEL,
  };
}
