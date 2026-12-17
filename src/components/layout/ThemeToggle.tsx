"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ResolvedTheme } from "@/types/patchwork";

const STORAGE_KEY = "patchwork-theme";
const THEME_EVENT = "patchwork-theme-change";

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getStoredPreference(): "light" | "dark" | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "light" || val === "dark") return val;
    return null;
  } catch {
    return null;
  }
}

function applyThemeToDocument(stored: "light" | "dark" | null) {
  const resolved: ResolvedTheme = stored ?? getSystemTheme();
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.classList.toggle("light", stored === "light");
  const meta = document.querySelector<HTMLMetaElement>(
    'meta[name="color-scheme"]'
  );
  if (meta) {
    meta.content = stored ?? "light dark";
  }
}

function subscribeTheme(callback: () => void) {
  const mql = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystemChange = () => {
    const stored = getStoredPreference();
    if (!stored) {
      applyThemeToDocument(null);
    }
    callback();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      applyThemeToDocument(getStoredPreference());
      callback();
    }
  };
  const onCustom = () => callback();

  mql.addEventListener("change", onSystemChange);
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, onCustom);

  return () => {
    mql.removeEventListener("change", onSystemChange);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, onCustom);
  };
}

function getSnapshotTheme(): ResolvedTheme {
  return getStoredPreference() ?? getSystemTheme();
}

function getServerSnapshotTheme(): ResolvedTheme | null {
  return null;
}

export function ThemeToggle({ className }: { className?: string }) {
  const resolved = useSyncExternalStore(
    subscribeTheme,
    getSnapshotTheme,
    getServerSnapshotTheme
  );

  const handleToggle = () => {
    const current = getStoredPreference() ?? getSystemTheme();
    const target: ResolvedTheme = current === "dark" ? "light" : "dark";
    const system = getSystemTheme();

    try {
      if (target === system) {
        localStorage.removeItem(STORAGE_KEY);
        applyThemeToDocument(null);
      } else {
        localStorage.setItem(STORAGE_KEY, target);
        applyThemeToDocument(target);
      }
    } catch {
      applyThemeToDocument(target);
    }

    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const label =
    resolved === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={resolved ? label : "Toggle color theme"}
      title={resolved ? label : "Toggle color theme"}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg-elevated)] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:bg-[var(--pw-bg-subtle)] hover:text-[var(--pw-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)]",
        className
      )}
    >
      {resolved === "dark" ? (
        <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : resolved === "light" ? (
        <Moon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <span className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
