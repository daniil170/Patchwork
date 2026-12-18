"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const SESSION_KEY = "patchwork-intro-seen";

const P_BOWL_PATH =
  "M11.5 4H21.2C25.8 4 28 6.6 28 11.4V17.8C28 22.4 25.4 25.2 20.8 25.2H18.4V21.6H20.8C23.3 21.6 24.4 20.1 24.4 17.6V11.6C24.4 9 23.2 7.6 20.8 7.6H11.5V4Z";

const W_PATH =
  "M15.8 7.6H18.8L21.4 36.2L24.6 16.5H27.6L30.8 36.2L34.8 4H38L32.4 44H29.2L26.1 24.4L23 44H19.8L15.8 7.6Z";

export function IntroSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const uid = useId().replace(/:/g, "");
  const bowlClipId = `pw-splash-clip-${uid}`;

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
          exit={{
            opacity: 0,
            transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
          }}
          onClick={dismiss}
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[var(--pw-bg)] text-[var(--pw-text)] select-none"
        >
          <div className="flex flex-col items-center gap-5">
            {/* Assembling PW monogram */}
            <motion.svg
              width="72"
              height="72"
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <defs>
                <clipPath id={bowlClipId}>
                  <path d={P_BOWL_PATH} />
                </clipPath>
              </defs>

              <motion.rect
                x="14.5"
                y="21.6"
                width="7.5"
                height="3.6"
                fill="var(--pw-logo-p)"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: 0.12 }}
              />

              <motion.path
                d={W_PATH}
                fill="var(--pw-logo-w)"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.42,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.14,
                }}
              />

              <motion.rect
                x="11.5"
                y="4"
                width="3.7"
                height="40"
                fill="var(--pw-logo-p)"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.05,
                }}
              />

              <motion.path
                d={P_BOWL_PATH}
                fill="var(--pw-logo-p)"
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.4,
                  ease: [0.22, 1, 0.36, 1],
                  delay: 0.1,
                }}
              />

              <motion.g
                clipPath={`url(#${bowlClipId})`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.35 }}
              >
                <rect
                  x="18.2"
                  y="14"
                  width="10.5"
                  height="12"
                  fill="var(--pw-logo-patch-bg)"
                />
                <path
                  d="M18 14H29M18 17.7H29M18 21.4H29M26.1 14V17.7M24.6 17.7V21.4M21.8 21.4V25.4M26.1 21.4V25.4"
                  stroke="var(--pw-logo-patch-line)"
                  strokeWidth="0.95"
                  strokeLinecap="square"
                />
              </motion.g>
            </motion.svg>

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1],
                delay: 0.42,
              }}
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
