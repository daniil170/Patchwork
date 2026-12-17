import type { DiffLine } from "@/types/patchwork";

/**
 * Computes a clean line-by-line diff using LCS (Longest Common Subsequence).
 */
export function computeLineDiff(
  originalCode: string,
  patchedCode: string
): DiffLine[] {
  const oldLines = originalCode.split("\n");
  const newLines = patchedCode.split("\n");

  const m = oldLines.length;
  const n = newLines.length;

  // Build DP table for LCS
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const diff: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let oldLineNum = 1;
  let newLineNum = 1;

  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      diff.push({
        type: "context",
        content: oldLines[i],
        oldLineNumber: oldLineNum++,
        newLineNumber: newLineNum++,
      });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      diff.push({
        type: "removed",
        content: oldLines[i],
        oldLineNumber: oldLineNum++,
      });
      i++;
    } else {
      diff.push({
        type: "added",
        content: newLines[j],
        newLineNumber: newLineNum++,
      });
      j++;
    }
  }

  while (i < m) {
    diff.push({
      type: "removed",
      content: oldLines[i],
      oldLineNumber: oldLineNum++,
    });
    i++;
  }

  while (j < n) {
    diff.push({
      type: "added",
      content: newLines[j],
      newLineNumber: newLineNum++,
    });
    j++;
  }

  return diff;
}

/**
 * Generates deterministic fallback patched code when Gemini is unavailable
 * and no curated scenario patch exists for custom user-submitted files.
 */
export function buildDeterministicPatchedContent(
  ruleId: string,
  originalCode: string
): {
  title: string;
  rationale: string;
  patchedCode: string;
} {
  let patched = originalCode;
  let title = "Apply deterministic security hardening";
  let rationale =
    "Replaced the unsafe pattern with a hardened, environment-driven or parameterized implementation.";

  switch (ruleId) {
    case "SECRET_HARDCODED_KEY":
    case "SECRET_GOOGLE_API_KEY":
    case "SECRET_STRIPE_OR_OPENAI_KEY":
    case "SECRET_GITHUB_TOKEN": {
      title = "Move hardcoded secret to server environment variable";
      rationale =
        "Secrets embedded in source files leak via version control and client bundles. Reading from process.env keeps credentials outside source code.";
      patched = patched
        .replace(
          /(["'`])(AIza[0-9A-Za-z_-]{16,})\1/g,
          'process.env.GEMINI_API_KEY ?? ""'
        )
        .replace(
          /(["'`])((?:sk|pk)_(?:live|test)_[0-9A-Za-z]{12,}|sk-[A-Za-z0-9_-]{16,})\1/g,
          'process.env.STRIPE_SECRET_KEY ?? ""'
        )
        .replace(
          /(["'`])(ghp_[A-Za-z0-9]{16,})\1/g,
          'process.env.GITHUB_TOKEN ?? ""'
        )
        .replace(
          /(\b(?:API_KEY|JWT_SECRET|SECRET_KEY|DB_PASSWORD|PASSWORD|STRIPE_SECRET|STRIPE_SECRET_KEY|GEMINI_API_KEY)\s*[:=]\s*)(["'`])([^"'`]{6,})\2/gi,
          '$1process.env.APP_SECRET ?? ""'
        );
      break;
    }

    case "XSS_DANGEROUS_INNER_HTML":
    case "XSS_DOM_INNER_HTML":
    case "XSS_DOCUMENT_WRITE": {
      title = "Replace raw HTML sink with safe text rendering";
      rationale =
        "Injecting raw HTML allows attackers to execute arbitrary scripts in user sessions. Rendering plain text or escaping HTML eliminates DOM XSS.";
      patched = patched
        .replace(
          /dangerouslySetInnerHTML=\{\{\s*__html:\s*([^}]+)\s*\}\}/g,
          (_, expr: string) => `children={String(${expr.trim()})}`
        )
        .replace(
          /(\w+(?:\.\w+)*)\.innerHTML\s*=\s*([^;]+);?/g,
          "$1.textContent = String($2);"
        )
        .replace(
          /document\.write\s*\(([^)]+)\)\s*;?/g,
          "document.body.append(document.createTextNode(String($1)));"
        );
      break;
    }

    case "INJECTION_EVAL":
    case "INJECTION_NEW_FUNCTION": {
      title = "Eliminate dynamic eval / Function execution";
      rationale =
        "Dynamic code evaluation executes untrusted strings with full application privileges. Use JSON.parse or a strict allowlisted parser instead.";
      patched = patched
        .replace(/\beval\s*\(([^)]+)\)/g, "JSON.parse($1)")
        .replace(/new\s+Function\s*\([^)]*\)/g, "(() => { throw new Error('Dynamic code execution disabled'); })");
      break;
    }

    case "INJECTION_SQL_TEMPLATE":
    case "INJECTION_SQL_CONCAT": {
      title = "Parameterize SQL query to prevent injection";
      rationale =
        "Interpolating untrusted variables into SQL strings lets attackers alter query structure. Use bound parameters instead.";
      patched = patched.replace(
        /`([^`]*\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^`]*)\$\{([^}]+)\}([^`]*)`/gi,
        (_, before: string, expr: string, after: string) =>
          `"${before.trim()} $1 ${after.trim()}", [${expr.trim()}]`
      );
      break;
    }

    case "CORS_WILDCARD_ORIGIN": {
      title = "Restrict CORS origin to trusted allowlist";
      rationale =
        "Wildcard CORS allows any external origin to read responses from your API. Restrict origins to an explicit allowlist.";
      patched = patched
        .replace(
          /origin\s*:\s*(['"`])\*(['"`])/g,
          'origin: process.env.ALLOWED_ORIGIN ?? "https://app.example.com"'
        )
        .replace(
          /(["'`]Access-Control-Allow-Origin["'`]\s*[:=,]\s*)(["'`])\*(['"`])/g,
          '$1process.env.ALLOWED_ORIGIN ?? "https://app.example.com"'
        );
      break;
    }

    case "TLS_REJECT_UNAUTHORIZED_FALSE": {
      title = "Enforce TLS certificate validation";
      rationale =
        "Disabling rejectUnauthorized allows man-in-the-middle interception on TLS connections.";
      patched = patched.replace(
        /rejectUnauthorized\s*:\s*false/g,
        "rejectUnauthorized: true"
      );
      break;
    }

    case "API_MISSING_VALIDATION": {
      title = "Validate API JSON payload with schema check";
      rationale =
        "Parsing request.json() without schema validation exposes downstream logic to malformed or unexpected fields.";
      patched = patched.replace(
        /(const\s+(\w+)\s*=\s*await\s+(?:req|request)\.json\(\)\s*;?)/,
        `$1\n  if (!body || typeof body !== "object") {\n    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), { status: 400 });\n  }`
      );
      break;
    }

    default: {
      title = "Review and decouple module dependency";
      rationale =
        "Extract shared types or interfaces into a dedicated leaf module to break the dependency cycle.";
      break;
    }
  }

  return { title, rationale, patchedCode: patched };
}
