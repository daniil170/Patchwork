# Patchwork

**Visual Architecture & Security Auditor — deterministic static analysis, blast-radius dependency mapping, and Google Gemini patch synthesis.**

![Next.js](https://img.shields.io/badge/Next.js-16.5-111111?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-111111?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-111111?style=flat-square&logo=tailwindcss)
![Gemini 2.5 Flash](https://img.shields.io/badge/Google_Gemini-2.5_Flash-111111?style=flat-square&logo=googlegemini)
![GenHacks 2026](https://img.shields.io/badge/GenHacks-2026-059669?style=flat-square)

---

## 1. The Problem & Why Not Just a Prompt?

AI-assisted coding ("vibe coding") makes it effortless to ship features in minutes—and just as easy to accidentally ship leaked API keys, SQL injection sinks, `eval()` calls, wildcard CORS policies, or tangled circular imports.

Pasting code into a generic LLM chat produces noisy, non-reproducible text reviews that frequently hallucinate issues or miss how one compromised module impacts the rest of the repository.

**Patchwork takes a deterministic-first approach:**
1. **Zero LLM guesswork during detection:** Pure TypeScript static analysis scans every module for concrete vulnerability patterns and resolves `import` / `export` / `require` edges across files.
2. **Graph-theoretic architecture audit:** Depth-First Search (DFS) with recursion-stack tracking detects circular dependency rings, while reverse Breadth-First Search (BFS) calculates each module's exact **Blast Radius** (how many downstream files depend on it).
3. **Grounded AI remediation:** Only verified findings, relevant snippets, and dependency/blast-radius topology are passed to **Google Gemini 2.5 Flash** (`@google/genai`) to explain real-world exploitability and synthesize clean, drop-in patches.

---

## 2. Key Features

- **Interactive Blast Radius Graph (`@xyflow/react` + `dagre`):** Auto-laid-out dependency topology with custom minimalist module nodes. Clicking any node highlights its upstream dependencies and downstream blast radius, while circular dependency chains are highlighted as dashed red edges.
- **Deterministic Static Security Engine:** Detects hardcoded credentials (`AIza...`, `sk_live_...`, `sk-...`, `ghp_...`, literal `API_KEY` / `JWT_SECRET` / passwords), XSS (`dangerouslySetInnerHTML`, `innerHTML`, `document.write`), dynamic execution (`eval`, `new Function`), SQL injection (template interpolation & concatenation), disabled TLS (`rejectUnauthorized: false`), wildcard CORS (`*`), and unvalidated API `request.json()` handlers.
- **3 One-Click Demo Scenarios:** Instant switching between contrasting architectures (*E-Commerce Checkout*, *Auth Middleware*, *AI SaaS Starter*) with zero setup.
- **Custom Code / JSON Mode:** Paste multi-file snippets, import a JSON bundle, or drag-and-drop local `.ts` / `.tsx` / `.js` / `.jsx` files directly in the browser for a live audit.
- **Side-by-Side Patch / Diff & Live Health Score:** Compare *Before (Vulnerable)* vs *After (Hardened)* line-by-line, then click **"Apply Patch in Demo"** to watch the node turn **Safe/Patched** on the graph and see the Health Score (0–100) recalculate in real time.
- **Light & Dark Themes + Intro Splash:** Smooth system-aware Light/Dark mode switching (FOUC-free via `<meta name="color-scheme">` and inline boot script) plus a skippable geometric logo assembly preloader (`prefers-reduced-motion` aware).

---

## 3. Architecture & How It Works

### Data Flow

```text
Source Files (.ts/.tsx/.js)
   │
   ▼
Deterministic Static Analyzer (src/lib/analyzer/)
   ├── Security Rule Scanner (secrets, XSS, eval, SQLi, CORS, TLS, validation)
   ├── Import Resolver & DFS Cycle Detector
   └── Reverse-BFS Blast Radius + Dagre Layout
   │
   ▼
POST /api/analyze (Zod-validated)
   ├── If GEMINI_API_KEY is set ──► Google Gemini 2.5 Flash (@google/genai)
   └── If offline / unconfigured ──► Graceful Deterministic + Scenario Fallback
   │
   ▼
Patchwork Studio UI (React Flow Graph + File Inspector + Side-by-Side Diff)
```

### Repository Structure

```text
src/
├── app/
│   ├── api/analyze/route.ts       # Zod-validated POST endpoint (static scan -> Gemini/fallback)
│   ├── studio/page.tsx            # Dedicated full-viewport Studio route (/studio?scenario=...)
│   ├── globals.css                # Light/Dark CSS variables, semantic security tokens, React Flow theme
│   ├── icon.svg                   # Adaptive monochrome SVG favicon
│   ├── layout.tsx                 # Geist fonts, FOUC-free theme script, IntroSplash
│   └── page.tsx                   # Minimalist landing page with Studio & scenario launch links
├── components/
│   ├── brand/                     # PatchworkLogo.tsx, IntroSplash.tsx
│   ├── landing/                   # Hero.tsx, StudioCTA.tsx, HowItWorks.tsx, ForWho.tsx, Features.tsx
│   ├── layout/                    # Navbar.tsx, ThemeToggle.tsx, Footer.tsx
│   ├── studio/                    # PatchworkStudio.tsx, ModuleGraph.tsx, ModuleNode.tsx,
│   │                              # FileInspector.tsx, DiffViewer.tsx, CustomCodePanel.tsx,
│   │                              # ScanProgressBar.tsx, AnimatedNumber.tsx
│   └── ui/                        # Badge.tsx, Button.tsx, Card.tsx, Reveal.tsx
├── lib/
│   ├── analyzer/                  # index.ts, dependency-graph.ts, rules.ts, diff.ts
│   ├── demo-scenarios.ts          # 3 multi-file realistic scenarios + curated fallback patches
│   ├── gemini.ts                  # @google/genai wrapper with structured JSON schema & fallback
│   └── utils.ts                   # Classname & formatting helpers
└── types/
    └── patchwork.ts               # Domain contracts for files, graph, findings, patches & metrics
```

---

## 4. Tech Stack & Third-Party Disclosures

In accordance with **GenHacks** disclosure guidelines, below is the complete list of frameworks, libraries, and AI services used in Patchwork:

| Category | Package / Service | Purpose |
| :--- | :--- | :--- |
| **Framework & Runtime** | `next` (`16.5.3`), `react` (`19.3.1`), `react-dom` (`19.3.1`) | App Router frontend, SSR/prerender, and `/api/analyze` route handler |
| **Language & Validation** | `typescript` (`^5`), `zod` (`^4.6.7`) | End-to-end type safety and strict API / Gemini JSON schema validation |
| **Styling & Motion** | `tailwindcss` (`4.3.3`), `framer-motion` (`^15.0.3`), `lucide-react` (`^1.94.0`) | Minimalist Light/Dark design system, micro-animations, and iconography |
| **Graph & Layout** | `@xyflow/react` (`^13.1.0`), `dagre` (`^0.8.5`), `@types/dagre` | Interactive dependency graph canvas and directed-graph auto-layout |
| **Generative AI** | `@google/genai` (`^3.11.1`) + **Google Gemini 2.5 Flash** | Contextual vulnerability explanation and structured patch generation (with deterministic fallback when `GEMINI_API_KEY` is absent) |

---

## 5. Getting Started (Local Setup)

### Prerequisites
- **Node.js 20+** and **npm**
- Optional: a **Google Gemini API key** (if omitted, Patchwork automatically runs in `Static + Fallback` mode so every demo and custom scan works offline).

### Installation & Run

```bash
# 1. Clone the repository
git clone https://github.com/daniil170/Patchwork.git
cd Patchwork

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for live Gemini 2.5 Flash)
cp .env.example .env.local
# Edit .env.local and set GEMINI_API_KEY=your_gemini_api_key_here

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Verification Commands

```bash
# Lint check
npm run lint

# Production build
npm run build
```

---

## 6. Live Demo Scenarios

| Scenario | Modules & Edges | What It Demonstrates | Initial Health Score |
| :--- | :--- | :--- | :---: |
| **E-Commerce Checkout** (*Critical Security*) | 6 files, 9 edges | Hardcoded `STRIPE_SECRET_KEY` & Gemini (`AIza`) secrets in `config.ts` with a **4-module Blast Radius** into client UI, SQL injection in `orders.ts`, `dangerouslySetInnerHTML` XSS in `ReviewCard.tsx`, and unvalidated checkout route input. | **8 / 100** |
| **Auth Middleware** (*Circular Deps & CORS*) | 5 files, 5 edges | 3-way circular import ring (`auth.ts → session.ts → db.ts → auth.ts`), `eval()` token parsing, `rejectUnauthorized: false` TLS bypass, and wildcard `CORS: *`. | **28 / 100** |
| **AI SaaS Starter** (*Clean & Hardened*) | 5 files, 3 edges | Properly layered architecture with Zod env/request validation, rate limiting, and server-only `@google/genai` usage—contrasting a healthy green graph with 1 minor CORS warning. | **91 / 100** |

---

## 7. Roadmap

- **GitHub PR & Repository Scanner:** Connect a GitHub repo URL or PR diff directly to visualize blast radius changes before merging.
- **TypeScript Compiler AST Mode:** Upgrade regex/import heuristics to full TypeScript Compiler API (`ts.createSourceFile`) taint tracking across function call boundaries.
- **One-Click PR / Patch Export:** Export all applied studio fixes as a unified `.patch` file or automated pull request branch.
- **CI/CD Security Gate:** CLI / GitHub Action outputting Health Score thresholds and circular dependency reports on every push.
