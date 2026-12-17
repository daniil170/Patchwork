import type {
  ProjectFile,
  SecuritySeverity,
  VulnerabilityCategory,
  VulnerabilityFinding,
} from "@/types/patchwork";

interface SecurityRule {
  ruleId: string;
  title: string;
  category: VulnerabilityCategory;
  severity: SecuritySeverity;
  pattern: RegExp;
  message: string;
  excludePattern?: RegExp;
  filePathFilter?: RegExp;
  wholeFileCheck?: (content: string) => boolean;
}

const RULES: SecurityRule[] = [
  {
    ruleId: "SECRET_GOOGLE_API_KEY",
    title: "Exposed Google / Gemini API Key",
    category: "secret-leak",
    severity: "critical",
    pattern: /AIza[0-9A-Za-z_-]{16,}/,
    message:
      "Hardcoded Google API key detected in source code. Anyone inspecting the repository or client bundle can abuse quota and incur billing charges.",
    excludePattern: /process\.env|import\.meta\.env/,
  },
  {
    ruleId: "SECRET_STRIPE_OR_OPENAI_KEY",
    title: "Exposed Secret API Token",
    category: "secret-leak",
    severity: "critical",
    pattern: /(?:sk|pk)_(?:live|test)_[0-9A-Za-z]{12,}|sk-[A-Za-z0-9_-]{18,}/,
    message:
      "Hardcoded Stripe or OpenAI-style secret token found in code. Secret keys must remain in server-only environment variables.",
    excludePattern: /process\.env|import\.meta\.env/,
  },
  {
    ruleId: "SECRET_GITHUB_TOKEN",
    title: "Exposed GitHub Personal Access Token",
    category: "secret-leak",
    severity: "critical",
    pattern: /ghp_[A-Za-z0-9]{18,}/,
    message:
      "Hardcoded GitHub token detected. Rotate this credential immediately and load tokens from environment secrets.",
  },
  {
    ruleId: "SECRET_HARDCODED_KEY",
    title: "Hardcoded Credential or Signing Secret",
    category: "secret-leak",
    severity: "critical",
    pattern:
      /\b(?:API_KEY|JWT_SECRET|SECRET_KEY|DB_PASSWORD|ADMIN_PASSWORD|STRIPE_SECRET|STRIPE_SECRET_KEY|GEMINI_API_KEY)\b\s*[:=]\s*["'`][^"'`\s]{6,}["'`]/i,
    message:
      "Sensitive secret or password is assigned as a literal string instead of being read from environment configuration.",
    excludePattern: /process\.env|import\.meta\.env|example|placeholder/i,
  },
  {
    ruleId: "XSS_DANGEROUS_INNER_HTML",
    title: "Unsanitized dangerouslySetInnerHTML Sink",
    category: "xss",
    severity: "critical",
    pattern: /dangerouslySetInnerHTML\s*=\s*\{\{/,
    message:
      "Rendering unescaped HTML with dangerouslySetInnerHTML exposes users to Stored or Reflected XSS if user-controlled strings reach this sink.",
  },
  {
    ruleId: "XSS_DOM_INNER_HTML",
    title: "Direct innerHTML Assignment",
    category: "xss",
    severity: "critical",
    pattern: /\.innerHTML\s*=/,
    message:
      "Direct assignment to innerHTML interprets markup and script tags. Prefer textContent or a strict sanitizer.",
  },
  {
    ruleId: "XSS_DOCUMENT_WRITE",
    title: "Unsafe document.write() Call",
    category: "xss",
    severity: "critical",
    pattern: /\bdocument\.write\s*\(/,
    message:
      "document.write() allows arbitrary HTML/script injection and blocks document parsing.",
  },
  {
    ruleId: "INJECTION_EVAL",
    title: "Dynamic Code Execution via eval()",
    category: "code-injection",
    severity: "critical",
    pattern: /\beval\s*\(/,
    message:
      "eval() executes arbitrary JavaScript strings with full runtime privileges, creating a remote code execution / XSS vector.",
  },
  {
    ruleId: "INJECTION_NEW_FUNCTION",
    title: "Dynamic Code Execution via new Function()",
    category: "code-injection",
    severity: "critical",
    pattern: /\bnew\s+Function\s*\(/,
    message:
      "Constructing functions from strings behaves like eval() and defeats static security boundaries.",
  },
  {
    ruleId: "INJECTION_SQL_TEMPLATE",
    title: "SQL Injection via Template String Interpolation",
    category: "sql-injection",
    severity: "critical",
    pattern: /`[^`]*\b(?:SELECT|INSERT|UPDATE|DELETE|DROP)\b[^`]*\$\{[^}]+\}/i,
    message:
      "Interpolating variables directly inside a SQL template literal allows attackers to break out of query literals and execute arbitrary SQL.",
  },
  {
    ruleId: "INJECTION_SQL_CONCAT",
    title: "SQL Injection via String Concatenation",
    category: "sql-injection",
    severity: "critical",
    pattern:
      /["']\s*(?:SELECT|INSERT|UPDATE|DELETE)\b[^"']*["']\s*\+/i,
    message:
      "Concatenating variables into SQL query strings enables SQL injection. Use parameterized queries.",
  },
  {
    ruleId: "TLS_REJECT_UNAUTHORIZED_FALSE",
    title: "Disabled TLS Certificate Verification",
    category: "tls-misconfig",
    severity: "critical",
    pattern: /rejectUnauthorized\s*:\s*false/,
    message:
      "Setting rejectUnauthorized: false disables TLS certificate validation and exposes connections to MITM attacks.",
  },
  {
    ruleId: "CORS_WILDCARD_ORIGIN",
    title: "Overly Permissive Wildcard CORS Policy",
    category: "cors-misconfig",
    severity: "warning",
    pattern:
      /(?:origin\s*:\s*["'`]\*["'`]|Access-Control-Allow-Origin["'`]?\s*[:=,]\s*["'`]\*["'`])/,
    message:
      "Allowing origin '*' exposes API endpoints to cross-origin data reads from any third-party website.",
  },
  {
    ruleId: "API_MISSING_VALIDATION",
    title: "Unvalidated JSON Request Body in API Route",
    category: "missing-validation",
    severity: "warning",
    pattern: /\bawait\s+(?:req|request)\.json\s*\(\s*\)/,
    filePathFilter: /(?:api\/|route\.(?:ts|js)|handler)/i,
    message:
      "Request JSON body is parsed without runtime schema validation (e.g. Zod safeParse), risking unexpected type coercion or missing fields.",
    wholeFileCheck: (content: string) =>
      !/\b(?:safeParse|parseAsync|zod|z\.object|validateBody|validateInput)\b/.test(
        content
      ),
  },
];

function isCommentLine(line: string): boolean {
  const trimmed = line.trim();
  return (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*")
  );
}

export function scanFileForSecurityIssues(
  file: ProjectFile
): VulnerabilityFinding[] {
  const lines = file.content.split("\n");
  const findings: VulnerabilityFinding[] = [];
  const seenKeys = new Set<string>();

  for (const rule of RULES) {
    if (rule.filePathFilter && !rule.filePathFilter.test(file.path)) {
      continue;
    }
    if (rule.wholeFileCheck && !rule.wholeFileCheck(file.content)) {
      continue;
    }

    lines.forEach((lineText, idx) => {
      if (isCommentLine(lineText)) return;
      if (!rule.pattern.test(lineText)) return;
      if (rule.excludePattern && rule.excludePattern.test(lineText)) return;

      const lineNumber = idx + 1;
      const dedupeKey =
        rule.category === "secret-leak"
          ? `${file.id}:secret-leak:${lineNumber}`
          : `${file.id}:${rule.ruleId}:${lineNumber}`;
      if (seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);

      findings.push({
        id: `finding-${file.id}-${rule.ruleId}-${lineNumber}`,
        ruleId: rule.ruleId,
        title: rule.title,
        category: rule.category,
        severity: rule.severity,
        location: {
          fileId: file.id,
          filePath: file.path,
          line: lineNumber,
          snippet: lineText.trim(),
        },
        message: rule.message,
        deterministicEvidence: `${file.path}:${lineNumber} -> ${lineText.trim()}`,
        blastRadiusFileIds: [],
        blastRadiusCount: 0,
      });
    });
  }

  return findings;
}
