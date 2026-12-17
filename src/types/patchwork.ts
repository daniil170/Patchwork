export type SecuritySeverity = "critical" | "warning" | "info";

export type SecurityStatus = "critical" | "warning" | "safe" | "patched";

export type AiMode = "gemini" | "fallback";

export type VulnerabilityCategory =
  | "secret-leak"
  | "xss"
  | "code-injection"
  | "sql-injection"
  | "cors-misconfig"
  | "tls-misconfig"
  | "missing-validation"
  | "circular-dependency"
  | "architecture";

export type SupportedLanguage =
  | "typescript"
  | "tsx"
  | "javascript"
  | "jsx"
  | "json"
  | "env"
  | "sql"
  | "other";

export interface ProjectFile {
  id: string;
  path: string;
  name: string;
  content: string;
  language: SupportedLanguage;
}

export interface CodeLocation {
  fileId: string;
  filePath: string;
  line: number;
  column?: number;
  endLine?: number;
  snippet: string;
}

export interface DiffLine {
  type: "context" | "removed" | "added";
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export interface CodePatch {
  id: string;
  findingId: string;
  fileId: string;
  filePath: string;
  title: string;
  rationale: string;
  originalCode: string;
  patchedCode: string;
  diffLines: DiffLine[];
  applied?: boolean;
  source: AiMode;
}

export interface VulnerabilityFinding {
  id: string;
  ruleId: string;
  title: string;
  category: VulnerabilityCategory;
  severity: SecuritySeverity;
  location: CodeLocation;
  message: string;
  deterministicEvidence: string;
  blastRadiusFileIds: string[];
  blastRadiusCount: number;
  aiExplanation?: string;
  aiImpactSummary?: string;
  patch?: CodePatch;
}

export interface GraphNodeData extends Record<string, unknown> {
  fileId: string;
  label: string;
  filePath: string;
  status: SecurityStatus;
  findingCount: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  inDegree: number;
  outDegree: number;
  blastRadiusScore: number;
  blastRadiusFileIds: string[];
  dependsOnFileIds: string[];
  inCycle: boolean;
}

export interface GraphNode {
  id: string;
  type: "moduleNode";
  data: GraphNodeData;
  position: { x: number; y: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  isCycle: boolean;
  isBlastRadius?: boolean;
  label?: string;
}

export interface DependencyGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  circularPaths: string[][];
}

export interface AuditMetrics {
  totalFiles: number;
  totalDependencies: number;
  circularDependencies: number;
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  safeFilesCount: number;
  securityScore: number; // 0 - 100
  maxBlastRadius: number;
}

export interface AuditResult {
  id: string;
  scenarioId?: string;
  scenarioName?: string;
  analyzedAt: string;
  aiMode: AiMode;
  usedGemini: boolean;
  model?: string;
  files: ProjectFile[];
  findings: VulnerabilityFinding[];
  patches: CodePatch[];
  graph: DependencyGraph;
  metrics: AuditMetrics;
  executiveSummary: string;
}

export interface AnalyzeRequest {
  files?: Array<{
    path: string;
    content: string;
  }>;
  scenarioId?: string;
  scenarioName?: string;
  includeAiInsights?: boolean;
}

export interface ScenarioFallbackInsight {
  ruleId: string;
  filePath: string;
  explanation: string;
  impactSummary: string;
  patchTitle: string;
  patchRationale: string;
  patchedContent: string;
}

export interface DemoScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  tone: "critical" | "warning" | "safe";
  description: string;
  files: ProjectFile[];
  fallbackSummary: string;
  fallbackInsights: ScenarioFallbackInsight[];
}

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
