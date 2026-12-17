"use client";

import { useEffect, useState, useCallback } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const SESSION_KEY = "patchwork-intro-seen";

export function IntroSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  const dismiss = useCallback(() => {
    setVisible(false);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    if (alreadySeen) return;

    const showTimer = window.setTimeout(() => {
      setVisible(true);
    }, 0);

    const hideTimer = window.setTimeout(() => {
      dismiss();
    }, 1350);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [dismiss, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-label="Patchwork loading screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
          onClick={dismiss}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[var(--pw-bg)] text-[var(--pw-text)] select-none"
        >
          <div className="flex flex-col items-center gap-5">
            {/* Assembling geometric Patchwork mark */}
            <motion.svg
              width="56"
              height="56"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <motion.rect
                x="4"
                y="4"
                width="10"
                height="10"
                rx="2.5"
                fill="currentColor"
                initial={{ opacity: 0, scale: 0.6, x: -4, y: -4 }}
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
              />
              <motion.rect
                x="18"
                y="4"
                width="10"
                height="10"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="2"
                initial={{ opacity: 0, scale: 0.6, x: 4, y: -4 }}
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: 0.14 }}
              />
              <motion.rect
                x="4"
                y="18"
                width="10"
                height="10"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="2"
                initial={{ opacity: 0, scale: 0.6, x: -4, y: 4 }}
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: 0.22 }}
              />
              <motion.rect
                x="18"
                y="18"
                width="10"
                height="10"
                rx="2.5"
                fill="currentColor"
                initial={{ opacity: 0, scale: 0.6, x: 4, y: 4 }}
                animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
              />
              <motion.path
                d="M14 9H18M23 14V18M14 23H18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1], delay: 0.42 }}
              />
            </motion.svg>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
              className="flex flex-col items-center gap-1.5"
            >
              <span className="font-sans text-lg font-semibold tracking-[-0.025em]">
                Patchwork
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--pw-text-secondary)]">
                Visual Security Auditor
              </span>
            </motion.div>
          </div>

          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismiss();
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.25 }}
            className="mt-10 rounded-full border border-[var(--pw-border)] px-3 py-1 font-mono text-[11px] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:text-[var(--pw-text)]"
          >
            Click anywhere to skip
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
