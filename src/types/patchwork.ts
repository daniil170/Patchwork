export type SecuritySeverity = "critical" | "warning" | "safe";

export type SecurityStatus = "critical" | "warning" | "safe" | "patched";

export type VulnerabilityCategory =
  | "secret-leak"
  | "xss"
  | "code-injection"
  | "sql-injection"
  | "cors-misconfig"
  | "circular-dependency"
  | "prototype-pollution"
  | "insecure-auth"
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
  aiExplanation?: string;
  aiImpactSummary?: string;
  patch?: CodePatch;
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
  source: "gemini" | "fallback";
}

export interface GraphNodeData {
  fileId: string;
  label: string;
  filePath: string;
  status: SecurityStatus;
  findingCount: number;
  criticalCount: number;
  warningCount: number;
  inDegree: number;
  outDegree: number;
  blastRadiusScore: number;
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
  isCircular?: boolean;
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
  safeFilesCount: number;
  securityScore: number; // 0 - 100
  maxBlastRadius: number;
}

export interface AuditResult {
  id: string;
  scenarioName?: string;
  analyzedAt: string;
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
  files: Array<{
    path: string;
    content: string;
  }>;
  scenarioName?: string;
  includeAiInsights?: boolean;
}

export interface DemoScenario {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  files: ProjectFile[];
}

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
