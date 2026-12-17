import type { DemoScenario } from "@/types/patchwork";

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "ecommerce-checkout",
    title: "E-Commerce Checkout",
    subtitle: "Critical Security",
    badge: "Critical",
    tone: "critical",
    description:
      "Hardcoded Stripe & Gemini credentials imported into client components, SQL template injection in orders, and unsanitized review HTML.",
    fallbackSummary:
      "Critical exposure across 4 of 6 modules: shared config.ts leaks live API credentials into the client bundle (Blast Radius: 4 modules), while orders.ts and ReviewCard.tsx expose SQLi and Stored XSS sinks.",
    files: [
      {
        id: "ec-config",
        path: "src/lib/config.ts",
        name: "config.ts",
        language: "typescript",
        content: `export const PAYMENT_CONFIG = {
  STRIPE_SECRET_KEY: "demo_stripe_secret_patchwork_9921",
  GEMINI_API_KEY: "AIzaSyDemoPatchworkLeakedKey7741092",
  CURRENCY: "usd",
};`,
      },
      {
        id: "ec-pricing",
        path: "src/lib/pricing.ts",
        name: "pricing.ts",
        language: "typescript",
        content: `export interface LineItem {
  sku: string;
  unitCents: number;
  qty: number;
}

export function calculateSubtotalCents(items: LineItem[]): number {
  return items.reduce((sum, item) => sum + item.unitCents * item.qty, 0);
}`,
      },
      {
        id: "ec-orders",
        path: "src/lib/orders.ts",
        name: "orders.ts",
        language: "typescript",
        content: `import { PAYMENT_CONFIG } from "./config";
import { calculateSubtotalCents, type LineItem } from "./pricing";

export async function findCustomerOrders(db: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }, userId: string) {
  const query = \`SELECT id, total_cents, status FROM orders WHERE user_id = '\${userId}'\`;
  return db.query(query);
}

export function buildChargePayload(userId: string, items: LineItem[]) {
  return {
    amount: calculateSubtotalCents(items),
    currency: PAYMENT_CONFIG.CURRENCY,
    customerRef: userId,
  };
}`,
      },
      {
        id: "ec-review",
        path: "src/components/ReviewCard.tsx",
        name: "ReviewCard.tsx",
        language: "tsx",
        content: `import { PAYMENT_CONFIG } from "../lib/config";

export interface ReviewProps {
  author: string;
  htmlBody: string;
}

export function ReviewCard({ author, htmlBody }: ReviewProps) {
  return (
    <article data-currency={PAYMENT_CONFIG.CURRENCY} className="rounded-lg border p-4">
      <h4 className="font-medium">{author}</h4>
      <div dangerouslySetInnerHTML={{ __html: htmlBody }} />
    </article>
  );
}`,
      },
      {
        id: "ec-route",
        path: "src/app/api/checkout/route.ts",
        name: "route.ts",
        language: "typescript",
        content: `import { PAYMENT_CONFIG } from "@/lib/config";
import { buildChargePayload } from "@/lib/orders";
import { calculateSubtotalCents } from "@/lib/pricing";

export async function POST(request: Request) {
  const body = await request.json();
  const total = calculateSubtotalCents(body.items ?? []);
  const charge = buildChargePayload(body.userId, body.items ?? []);

  return Response.json({
    ok: true,
    total,
    currency: PAYMENT_CONFIG.CURRENCY,
    charge,
  });
}`,
      },
      {
        id: "ec-page",
        path: "src/components/CheckoutPage.tsx",
        name: "CheckoutPage.tsx",
        language: "tsx",
        content: `import { PAYMENT_CONFIG } from "../lib/config";
import { calculateSubtotalCents } from "../lib/pricing";
import { ReviewCard } from "./ReviewCard";

export function CheckoutPage() {
  const previewTotal = calculateSubtotalCents([{ sku: "pro", unitCents: 2900, qty: 1 }]);
  return (
    <section>
      <h2>Checkout ({PAYMENT_CONFIG.CURRENCY.toUpperCase()} {previewTotal / 100})</h2>
      <ReviewCard author="Alex" htmlBody="Great tool!" />
    </section>
  );
}`,
      },
    ],
    fallbackInsights: [
      {
        ruleId: "SECRET_HARDCODED_KEY",
        filePath: "src/lib/config.ts",
        explanation:
          "config.ts is imported by both server routes (checkout/route.ts) and client UI components (CheckoutPage.tsx, ReviewCard.tsx). Hardcoding STRIPE_SECRET_KEY and AIza keys here exposes live billing credentials directly in browser bundles.",
        impactSummary:
          "Blast Radius: 4 modules (orders.ts, route.ts, ReviewCard.tsx, CheckoutPage.tsx) transitively inherit or bundle this module.",
        patchTitle: "Isolate public config and read secrets from server env",
        patchRationale:
          "Remove literal API keys from shared config.ts and move secret resolution strictly to server-only environment helpers.",
        patchedContent: `export const PAYMENT_CONFIG = {
  CURRENCY: "usd",
} as const;

export function getServerStripeKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Missing STRIPE_SECRET_KEY");
  return key;
}`,
      },
      {
        ruleId: "SECRET_GOOGLE_API_KEY",
        filePath: "src/lib/config.ts",
        explanation:
          "A literal Gemini API key (AIza...) is exported alongside public UI constants, allowing anyone inspecting client chunks to extract and exhaust your Google AI quota.",
        impactSummary:
          "Blast Radius: 4 downstream modules reference config.ts.",
        patchTitle: "Read Gemini key exclusively from process.env on server",
        patchRationale:
          "Eliminate the hardcoded AIza literal from shared config so no secret is shipped to client bundles.",
        patchedContent: `export const PAYMENT_CONFIG = {
  CURRENCY: "usd",
} as const;

export function getServerStripeKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Missing STRIPE_SECRET_KEY");
  return key;
}`,
      },
      {
        ruleId: "INJECTION_SQL_TEMPLATE",
        filePath: "src/lib/orders.ts",
        explanation:
          "userId is interpolated directly into a raw SQL template string. Any caller passing crafted strings into findCustomerOrders can dump or tamper with the entire orders table.",
        impactSummary:
          "Used directly by checkout/route.ts during order processing.",
        patchTitle: "Use parameterized SQL placeholders ($1)",
        patchRationale:
          "Pass userId as a bound query parameter so SQL engines treat user input strictly as data, never syntax.",
        patchedContent: `import { PAYMENT_CONFIG } from "./config";
import { calculateSubtotalCents, type LineItem } from "./pricing";

export async function findCustomerOrders(
  db: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> },
  userId: string
) {
  const query = "SELECT id, total_cents, status FROM orders WHERE user_id = $1";
  return db.query(query, [userId]);
}

export function buildChargePayload(userId: string, items: LineItem[]) {
  return {
    amount: calculateSubtotalCents(items),
    currency: PAYMENT_CONFIG.CURRENCY,
    customerRef: userId,
  };
}`,
      },
      {
        ruleId: "XSS_DANGEROUS_INNER_HTML",
        filePath: "src/components/ReviewCard.tsx",
        explanation:
          "ReviewCard renders user-supplied htmlBody via dangerouslySetInnerHTML without sanitization. Because CheckoutPage.tsx renders ReviewCard inside the checkout flow, an attacker review can steal session tokens or hijack payment actions.",
        impactSummary:
          "Rendered inside CheckoutPage.tsx (high-privilege checkout surface).",
        patchTitle: "Render review body as escaped React text",
        patchRationale:
          "Replace dangerouslySetInnerHTML with standard JSX text interpolation so React escapes HTML tags automatically.",
        patchedContent: `import { PAYMENT_CONFIG } from "../lib/config";

export interface ReviewProps {
  author: string;
  htmlBody: string;
}

export function ReviewCard({ author, htmlBody }: ReviewProps) {
  return (
    <article data-currency={PAYMENT_CONFIG.CURRENCY} className="rounded-lg border p-4">
      <h4 className="font-medium">{author}</h4>
      <p className="text-sm">{htmlBody}</p>
    </article>
  );
}`,
      },
      {
        ruleId: "API_MISSING_VALIDATION",
        filePath: "src/app/api/checkout/route.ts",
        explanation:
          "POST /api/checkout parses request.json() without schema checks, allowing negative quantities or missing userId fields to reach buildChargePayload.",
        impactSummary:
          "Entry point orchestrating orders.ts and pricing.ts.",
        patchTitle: "Validate checkout payload with Zod safeParse",
        patchRationale:
          "Enforce strict types and positive quantities at the API boundary before computing charges.",
        patchedContent: `import { z } from "zod";
import { PAYMENT_CONFIG } from "@/lib/config";
import { buildChargePayload } from "@/lib/orders";
import { calculateSubtotalCents } from "@/lib/pricing";

const CheckoutSchema = z.object({
  userId: z.string().min(1),
  items: z.array(z.object({
    sku: z.string().min(1),
    unitCents: z.number().int().positive(),
    qty: z.number().int().positive(),
  })).min(1),
});

export async function POST(request: Request) {
  const parsed = CheckoutSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: "Invalid checkout payload" }, { status: 400 });
  }

  const total = calculateSubtotalCents(parsed.data.items);
  const charge = buildChargePayload(parsed.data.userId, parsed.data.items);

  return Response.json({
    ok: true,
    total,
    currency: PAYMENT_CONFIG.CURRENCY,
    charge,
  });
}`,
      },
    ],
  },
  {
    id: "auth-middleware",
    title: "Auth Middleware",
    subtitle: "Circular Deps & CORS",
    badge: "Cycle + RCE",
    tone: "warning",
    description:
      "3-way circular import loop (auth -> session -> db -> auth), dynamic eval() token parsing, disabled TLS verification, and wildcard CORS.",
    fallbackSummary:
      "Detected a 3-module circular import ring (auth.ts -> session.ts -> db.ts -> auth.ts) paired with eval() token decoding, TLS verification bypass, and wildcard CORS headers.",
    files: [
      {
        id: "am-auth",
        path: "src/lib/auth.ts",
        name: "auth.ts",
        language: "typescript",
        content: `import { getSessionRecord } from "./session";

export interface SessionClaims {
  sub: string;
  role: "user" | "admin";
}

export async function verifyLegacyToken(rawPayload: string): Promise<SessionClaims> {
  const parsed = eval("(" + rawPayload + ")") as SessionClaims;
  const active = await getSessionRecord(parsed.sub);
  return active ?? parsed;
}`,
      },
      {
        id: "am-session",
        path: "src/lib/session.ts",
        name: "session.ts",
        language: "typescript",
        content: `import { querySessionDb } from "./db";
import type { SessionClaims } from "./auth";

export async function getSessionRecord(userId: string): Promise<SessionClaims | null> {
  const row = await querySessionDb(userId);
  if (!row) return null;
  return { sub: row.id, role: row.role };
}`,
      },
      {
        id: "am-db",
        path: "src/lib/db.ts",
        name: "db.ts",
        language: "typescript",
        content: `import { verifyLegacyToken } from "./auth";

export const DB_TLS_CONFIG = {
  rejectUnauthorized: false,
};

export async function querySessionDb(userId: string): Promise<{ id: string; role: "user" | "admin" } | null> {
  if (!userId) {
    await verifyLegacyToken("{}");
    return null;
  }
  return { id: userId, role: "user" };
}`,
      },
      {
        id: "am-cors",
        path: "src/lib/cors.ts",
        name: "cors.ts",
        language: "typescript",
        content: `export const corsConfig = {
  origin: "*",
  credentials: true,
};`,
      },
      {
        id: "am-route",
        path: "src/app/api/session/route.ts",
        name: "route.ts",
        language: "typescript",
        content: `import { verifyLegacyToken } from "@/lib/auth";
import { corsConfig } from "@/lib/cors";

export async function POST(request: Request) {
  const token = request.headers.get("x-session-token") ?? "{}";
  const claims = await verifyLegacyToken(token);

  return Response.json(
    { claims },
    {
      headers: {
        "Access-Control-Allow-Origin": corsConfig.origin,
      },
    }
  );
}`,
      },
    ],
    fallbackInsights: [
      {
        ruleId: "INJECTION_EVAL",
        filePath: "src/lib/auth.ts",
        explanation:
          "verifyLegacyToken passes the raw x-session-token HTTP header directly into eval(). Any unauthenticated request can execute arbitrary JavaScript on the server.",
        impactSummary:
          "Directly exposed on POST /api/session and coupled inside the auth -> session -> db cycle.",
        patchTitle: "Replace eval() with strict JSON.parse and field validation",
        patchRationale:
          "Parse token payloads as pure JSON and validate claims structure before querying sessions.",
        patchedContent: `import { getSessionRecord } from "./session";

export interface SessionClaims {
  sub: string;
  role: "user" | "admin";
}

export async function verifyLegacyToken(rawPayload: string): Promise<SessionClaims> {
  const candidate = JSON.parse(rawPayload) as Partial<SessionClaims>;
  if (!candidate || typeof candidate.sub !== "string") {
    throw new Error("Invalid session token payload");
  }
  const active = await getSessionRecord(candidate.sub);
  return active ?? { sub: candidate.sub, role: candidate.role === "admin" ? "admin" : "user" };
}`,
      },
      {
        ruleId: "ARCH_CIRCULAR_DEPENDENCY",
        filePath: "src/lib/auth.ts",
        explanation:
          "auth.ts -> session.ts -> db.ts -> auth.ts forms a circular import loop. During cold starts or ESM bundling, imported functions can resolve to undefined.",
        impactSummary:
          "Breaks clean layering between authentication, session cache, and database client.",
        patchTitle: "Invert dependency in auth.ts to break import cycle",
        patchRationale:
          "Accept an optional session lookup dependency instead of directly importing session.ts from auth.ts.",
        patchedContent: `export interface SessionClaims {
  sub: string;
  role: "user" | "admin";
}

export async function verifyLegacyToken(
  rawPayload: string,
  lookupSession?: (userId: string) => Promise<SessionClaims | null>
): Promise<SessionClaims> {
  const candidate = JSON.parse(rawPayload) as Partial<SessionClaims>;
  if (!candidate || typeof candidate.sub !== "string") {
    throw new Error("Invalid session token payload");
  }
  const active = lookupSession ? await lookupSession(candidate.sub) : null;
  return active ?? { sub: candidate.sub, role: candidate.role === "admin" ? "admin" : "user" };
}`,
      },
      {
        ruleId: "TLS_REJECT_UNAUTHORIZED_FALSE",
        filePath: "src/lib/db.ts",
        explanation:
          "rejectUnauthorized: false disables certificate verification on database connections, permitting silent traffic interception. db.ts also imports auth.ts, closing the circular dependency ring.",
        impactSummary:
          "Impacts session.ts, auth.ts, and /api/session route.",
        patchTitle: "Enable TLS verification & remove circular auth import",
        patchRationale:
          "Set rejectUnauthorized: true and remove the unused back-edge import to auth.ts in one clean fix.",
        patchedContent: `export const DB_TLS_CONFIG = {
  rejectUnauthorized: true,
};

export async function querySessionDb(
  userId: string
): Promise<{ id: string; role: "user" | "admin" } | null> {
  if (!userId) return null;
  return { id: userId, role: "user" };
}`,
      },
      {
        ruleId: "CORS_WILDCARD_ORIGIN",
        filePath: "src/lib/cors.ts",
        explanation:
          "Wildcard origin '*' paired with credentials: true lets untrusted origins probe authenticated session endpoints.",
        impactSummary: "Consumed by POST /api/session response headers.",
        patchTitle: "Lock CORS origin to explicit environment allowlist",
        patchRationale:
          "Default to a strict origin from process.env.ALLOWED_ORIGIN rather than wildcard '*'.",
        patchedContent: `export const corsConfig = {
  origin: process.env.ALLOWED_ORIGIN ?? "https://app.patchwork.dev",
  credentials: true,
};`,
      },
    ],
  },
  {
    id: "ai-saas-starter",
    title: "AI SaaS Starter",
    subtitle: "Clean & Hardened",
    badge: "Healthy",
    tone: "safe",
    description:
      "Well-structured layered architecture with Zod env validation, server-only Gemini wrapper, and one minor CORS warning.",
    fallbackSummary:
      "Healthy acyclic dependency graph across 5 modules. Zero critical vulnerabilities; only 1 minor CORS origin warning in the generation API route.",
    files: [
      {
        id: "saas-env",
        path: "src/lib/env.ts",
        name: "env.ts",
        language: "typescript",
        content: `import { z } from "zod";

const EnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1),
  ALLOWED_ORIGIN: z.string().url().optional(),
});

export function getServerEnv() {
  return EnvSchema.parse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    ALLOWED_ORIGIN: process.env.ALLOWED_ORIGIN,
  });
}`,
      },
      {
        id: "saas-rate",
        path: "src/lib/rate-limit.ts",
        name: "rate-limit.ts",
        language: "typescript",
        content: `const hits = new Map<string, number>();

export function checkRateLimit(clientIp: string, limit = 30): boolean {
  const count = (hits.get(clientIp) ?? 0) + 1;
  hits.set(clientIp, count);
  return count <= limit;
}`,
      },
      {
        id: "saas-ai",
        path: "src/lib/ai-client.ts",
        name: "ai-client.ts",
        language: "typescript",
        content: `import { GoogleGenAI } from "@google/genai";
import { getServerEnv } from "./env";

export async function generateSummary(prompt: string): Promise<string> {
  const env = getServerEnv();
  const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  const result = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });
  return result.text ?? "";
}`,
      },
      {
        id: "saas-route",
        path: "src/app/api/generate/route.ts",
        name: "route.ts",
        language: "typescript",
        content: `import { z } from "zod";
import { generateSummary } from "@/lib/ai-client";
import { checkRateLimit } from "@/lib/rate-limit";

const PromptSchema = z.object({
  prompt: z.string().min(3).max(2000),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!checkRateLimit(ip)) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const parsed = PromptSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: "Invalid prompt" }, { status: 400 });
  }

  const text = await generateSummary(parsed.data.prompt);
  return Response.json(
    { text },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}`,
      },
      {
        id: "saas-form",
        path: "src/components/PromptForm.tsx",
        name: "PromptForm.tsx",
        language: "tsx",
        content: `"use client";

export function PromptForm({ onSubmit }: { onSubmit: (prompt: string) => void }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        onSubmit(String(formData.get("prompt") ?? ""));
      }}
    >
      <input name="prompt" placeholder="Ask Gemini..." />
      <button type="submit">Generate</button>
    </form>
  );
}`,
      },
    ],
    fallbackInsights: [
      {
        ruleId: "CORS_WILDCARD_ORIGIN",
        filePath: "src/app/api/generate/route.ts",
        explanation:
          "All core modules (env.ts, ai-client.ts, rate-limit.ts) are properly hardened, but POST /api/generate sets Access-Control-Allow-Origin: * on responses, allowing any origin to consume AI results cross-site.",
        impactSummary:
          "Leaf API endpoint (Blast Radius: 0 downstream modules).",
        patchTitle: "Bind CORS header to ALLOWED_ORIGIN",
        patchRationale:
          "Restrict cross-origin access to your configured application domain.",
        patchedContent: `import { z } from "zod";
import { generateSummary } from "@/lib/ai-client";
import { checkRateLimit } from "@/lib/rate-limit";

const PromptSchema = z.object({
  prompt: z.string().min(3).max(2000),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (!checkRateLimit(ip)) {
    return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const parsed = PromptSchema.safeParse(await request.json());
  if (!parsed.success) {
    return Response.json({ error: "Invalid prompt" }, { status: 400 });
  }

  const text = await generateSummary(parsed.data.prompt);
  return Response.json(
    { text },
    { headers: { "Access-Control-Allow-Origin": process.env.ALLOWED_ORIGIN ?? "https://app.patchwork.dev" } }
  );
}`,
      },
    ],
  },
];

export function getDemoScenarioById(id: string): DemoScenario | undefined {
  return DEMO_SCENARIOS.find((scenario) => scenario.id === id);
}
