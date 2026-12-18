"use client";

import {
  forwardRef,
  useImperativeHandle,
  useState,
  type DragEvent,
} from "react";
import { FilePlus2, Play, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface DraftFile {
  path: string;
  content: string;
}

export interface CustomCodePanelHandle {
  submit: () => void;
}

interface CustomCodePanelProps {
  isAnalyzing: boolean;
  onRunCustomAudit: (files: DraftFile[], label: string) => void;
}

const DEFAULT_CUSTOM_FILES: DraftFile[] = [
  {
    path: "src/lib/secrets.ts",
    content: `export const AI_CONFIG = {
  apiKey: "AIzaSyCustomDemoSnippetKey987654321",
};`,
  },
  {
    path: "src/app/api/prompt/route.ts",
    content: `import { AI_CONFIG } from "@/lib/secrets";

export async function POST(request: Request) {
  const body = await request.json();
  const res = eval(body.expression);
  return Response.json({ res, keyLoaded: Boolean(AI_CONFIG.apiKey) });
}`,
  },
];

export const CustomCodePanel = forwardRef<
  CustomCodePanelHandle,
  CustomCodePanelProps
>(function CustomCodePanel({ isAnalyzing, onRunCustomAudit }, ref) {
  const [files, setFiles] = useState<DraftFile[]>(DEFAULT_CUSTOM_FILES);
  const [activeIndex, setActiveIndex] = useState(0);
  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const safeIndex = Math.min(activeIndex, Math.max(0, files.length - 1));
  const activeFile = files[safeIndex];

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const loaded: DraftFile[] = [];
    for (const file of Array.from(fileList)) {
      if (file.name.endsWith(".json")) {
        try {
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (
                item &&
                typeof item.path === "string" &&
                typeof item.content === "string"
              ) {
                loaded.push({ path: item.path, content: item.content });
              }
            }
            continue;
          }
        } catch {
          // Treat as regular file if not a bundle array
        }
      }
      loaded.push({
        path: `src/${file.name}`,
        content: await file.text(),
      });
    }

    if (loaded.length > 0) {
      setFiles(loaded);
      setActiveIndex(0);
      setJsonMode(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handleFilesSelected(e.dataTransfer.files);
  };

  const handleSubmit = () => {
    setErrorMsg(null);
    if (jsonMode) {
      try {
        const parsed = JSON.parse(jsonText);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          setErrorMsg(
            'Expected a non-empty JSON array of { "path", "content" }.'
          );
          return;
        }
        const valid = parsed.filter(
          (item) =>
            item &&
            typeof item.path === "string" &&
            typeof item.content === "string"
        );
        if (valid.length === 0) {
          setErrorMsg(
            'Each JSON item must include string "path" and "content".'
          );
          return;
        }
        onRunCustomAudit(valid, "Custom JSON Bundle");
      } catch {
        setErrorMsg("Invalid JSON syntax.");
      }
      return;
    }

    const cleaned = files.filter((f) => f.path.trim() && f.content.trim());
    if (cleaned.length === 0) {
      setErrorMsg("Add at least one file with code to analyze.");
      return;
    }
    onRunCustomAudit(cleaned, "Custom Workspace");
  };

  useImperativeHandle(ref, () => ({
    submit: handleSubmit,
  }));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--pw-text)]">
            Analyze Your Own Code or Multi-File JSON
          </h3>
          <p className="text-xs text-[var(--pw-text-secondary)]">
            Drop `.ts` / `.tsx` / `.js` files or edit modules below to build a
            live dependency graph &amp; security audit.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!jsonMode) {
              setJsonText(JSON.stringify(files, null, 2));
            }
            setJsonMode(!jsonMode);
            setErrorMsg(null);
          }}
          className="cursor-pointer rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--pw-text-secondary)] transition-colors hover:text-[var(--pw-text)]"
        >
          {jsonMode ? "Switch to File Editor" : "Paste JSON Bundle"}
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-5 text-center transition-colors",
          isDragging
            ? "border-[var(--pw-text)] bg-[var(--pw-bg-subtle)]"
            : "border-[var(--pw-border-strong)] bg-[var(--pw-bg-elevated)]"
        )}
      >
        <Upload
          className="h-4 w-4 text-[var(--pw-text-secondary)]"
          aria-hidden="true"
        />
        <div className="text-xs text-[var(--pw-text-secondary)]">
          Drag &amp; drop `.ts`, `.tsx`, `.js`, or `.json` files here, or{" "}
          <label className="cursor-pointer font-medium text-[var(--pw-text)] underline underline-offset-2">
            browse local files
            <input
              type="file"
              multiple
              accept=".ts,.tsx,.js,.jsx,.json"
              className="sr-only"
              onChange={(e) => void handleFilesSelected(e.target.files)}
            />
          </label>
        </div>
      </div>

      {jsonMode ? (
        <textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={12}
          spellCheck={false}
          aria-label="JSON file bundle input"
          placeholder='[{"path": "src/api.ts", "content": "..."}]'
          className="w-full rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] p-3 font-mono text-xs text-[var(--pw-text)] focus:border-[var(--pw-border-strong)] focus:outline-none"
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)]">
          {/* File Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-2 py-1.5">
            {files.map((file, idx) => (
              <div
                key={`${file.path}-${idx}`}
                className={cn(
                  "flex items-center gap-1 rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors",
                  idx === safeIndex
                    ? "bg-[var(--pw-bg-elevated)] text-[var(--pw-text)] shadow-[var(--pw-shadow-sm)]"
                    : "text-[var(--pw-text-secondary)] hover:text-[var(--pw-text)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="max-w-[160px] cursor-pointer truncate"
                >
                  {file.path || `file-${idx + 1}.ts`}
                </button>
                {files.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${file.path}`}
                    onClick={() => {
                      const next = files.filter((_, i) => i !== idx);
                      setFiles(next);
                      setActiveIndex(Math.max(0, safeIndex - 1));
                    }}
                    className="cursor-pointer text-[var(--pw-text-tertiary)] hover:text-[var(--pw-critical)]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={() => {
                setFiles([
                  ...files,
                  {
                    path: `src/lib/module-${files.length + 1}.ts`,
                    content: `export function helper() {\n  return true;\n}\n`,
                  },
                ]);
                setActiveIndex(files.length);
              }}
              className="ml-1 inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] text-[var(--pw-text-secondary)] hover:bg-[var(--pw-bg-elevated)] hover:text-[var(--pw-text)]"
            >
              <FilePlus2 className="h-3 w-3" aria-hidden="true" />
              Add file
            </button>
          </div>

          {activeFile && (
            <div className="space-y-2 p-3">
              <input
                type="text"
                value={activeFile.path}
                onChange={(e) => {
                  const next = [...files];
                  next[safeIndex] = { ...activeFile, path: e.target.value };
                  setFiles(next);
                }}
                aria-label="File path"
                className="w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-subtle)] px-2.5 py-1.5 font-mono text-xs text-[var(--pw-text)] focus:border-[var(--pw-border-strong)] focus:outline-none"
              />
              <textarea
                value={activeFile.content}
                onChange={(e) => {
                  const next = [...files];
                  next[safeIndex] = { ...activeFile, content: e.target.value };
                  setFiles(next);
                }}
                rows={10}
                spellCheck={false}
                aria-label="File source code"
                className="w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] p-3 font-mono text-xs leading-relaxed text-[var(--pw-text)] focus:border-[var(--pw-border-strong)] focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <p className="font-mono text-xs text-[var(--pw-critical)]">{errorMsg}</p>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={isAnalyzing} className="gap-2">
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {isAnalyzing ? "Auditing..." : "Run Audit"}
        </Button>
      </div>
    </div>
  );
});
