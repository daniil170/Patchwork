"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const SESSION_KEY = "patchwork-intro-seen-v2";
export const REPLAY_INTRO_EVENT = "patchwork-replay-intro";

const P_STEM_PATH = "M11.5 4H15.2V44H11.5Z";
const P_BAR_PATH = "M14.5 21.6H22V25.2H14.5Z";
const P_BOWL_PATH =
  "M11.5 4H21.2C25.8 4 28 6.6 28 11.4V17.8C28 22.4 25.4 25.2 20.8 25.2H18.4V21.6H20.8C23.3 21.6 24.4 20.1 24.4 17.6V11.6C24.4 9 23.2 7.6 20.8 7.6H11.5V4Z";
const W_PATH =
  "M15.8 7.6H18.8L21.4 36.2L24.6 16.5H27.6L30.8 36.2L34.8 4H38L32.4 44H29.2L26.1 24.4L23 44H19.8L15.8 7.6Z";

const MORTAR_PATHS = [
  "M18 14H29",
  "M18 17.7H29",
  "M18 21.4H29",
  "M26.1 14V17.7",
  "M24.6 17.7V21.4",
  "M21.8 21.4V25.4",
  "M26.1 21.4V25.4",
];

export function triggerIntroReplay() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(REPLAY_INTRO_EVENT));
  }
}

export function IntroSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [playId, setPlayId] = useState(0);
  const hideTimerRef = useRef<number | null>(null);
  const uid = useId().replace(/:/g, "");
  const bowlClipId = `pw-splash-clip-${uid}`;

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearHideTimer();
    setVisible(false);
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [clearHideTimer]);

  const startIntro = useCallback(
    (durationMs: number) => {
      clearHideTimer();
      setPlayId((n) => n + 1);
      setVisible(true);
      hideTimerRef.current = window.setTimeout(() => {
        dismiss();
      }, durationMs);
    },
    [clearHideTimer, dismiss]
  );

  useEffect(() => {
    const onReplay = () => {
      startIntro(prefersReducedMotion ? 900 : 2100);
    };

    window.addEventListener(REPLAY_INTRO_EVENT, onReplay);

    let alreadySeen = false;
    try {
      alreadySeen = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      alreadySeen = false;
    }

    let showTimer: number | undefined;
    if (!alreadySeen && !prefersReducedMotion) {
      showTimer = window.setTimeout(() => {
        startIntro(2100);
      }, 0);
    }

    return () => {
      window.removeEventListener(REPLAY_INTRO_EVENT, onReplay);
      if (showTimer !== undefined) {
        window.clearTimeout(showTimer);
      }
      clearHideTimer();
    };
  }, [clearHideTimer, prefersReducedMotion, startIntro]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dismiss, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={playId}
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
            {/* Blueprint-to-solid drawing PW monogram */}
            <svg
              width="84"
              height="84"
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

              {/* Stage 1: Wireframe stroke drawing */}
              {!prefersReducedMotion && (
                <>
                  <motion.path
                    d={W_PATH}
                    stroke="var(--pw-logo-w)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.9 }}
                    animate={{ pathLength: 1, opacity: 0 }}
                    transition={{
                      pathLength: { duration: 0.72, ease: [0.22, 1, 0.36, 1], delay: 0.14 },
                      opacity: { duration: 0.3, delay: 0.88 },
                    }}
                  />
                  <motion.path
                    d={P_STEM_PATH}
                    stroke="var(--pw-logo-p)"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.95 }}
                    animate={{ pathLength: 1, opacity: 0 }}
                    transition={{
                      pathLength: { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.04 },
                      opacity: { duration: 0.3, delay: 0.82 },
                    }}
                  />
                  <motion.path
                    d={P_BOWL_PATH}
                    stroke="var(--pw-logo-p)"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.95 }}
                    animate={{ pathLength: 1, opacity: 0 }}
                    transition={{
                      pathLength: { duration: 0.65, ease: [0.22, 1, 0.36, 1], delay: 0.12 },
                      opacity: { duration: 0.3, delay: 0.86 },
                    }}
                  />
                </>
              )}

              {/* Stage 2: Solid monogram fill-in */}
              <motion.path
                d={P_BAR_PATH}
                fill="var(--pw-logo-p)"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.62 }}
              />
              <motion.path
                d={W_PATH}
                fill="var(--pw-logo-w)"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1], delay: 0.66 }}
              />
              <motion.path
                d={P_STEM_PATH}
                fill="var(--pw-logo-p)"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: 0.58 }}
              />
              <motion.path
                d={P_BOWL_PATH}
                fill="var(--pw-logo-p)"
                initial={prefersReducedMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.64 }}
              />

              {/* Stage 3: Patchwork brick tile & mortar lines drawing */}
              <g clipPath={`url(#${bowlClipId})`}>
                <motion.rect
                  x="18.2"
                  y="14"
                  width="10.5"
                  height="12"
                  fill="var(--pw-logo-patch-bg)"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.28, delay: 0.88 }}
                />
                {MORTAR_PATHS.map((d, idx) => (
                  <motion.path
                    key={d}
                    d={d}
                    stroke="var(--pw-logo-patch-line)"
                    strokeWidth="0.95"
                    strokeLinecap="square"
                    initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{
                      pathLength: {
                        duration: 0.28,
                        ease: [0.22, 1, 0.36, 1],
                        delay: 0.96 + idx * 0.04,
                      },
                      opacity: { duration: 0.1, delay: 0.96 + idx * 0.04 },
                    }}
                  />
                ))}
              </g>
            </svg>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1],
                delay: 0.85,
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
            transition={{ delay: 0.35, duration: 0.25 }}
            className="mt-10 cursor-pointer rounded-full border border-[var(--pw-border)] px-3 py-1 font-mono text-[11px] text-[var(--pw-text-secondary)] transition-colors hover:border-[var(--pw-border-strong)] hover:text-[var(--pw-text)]"
          >
            Click anywhere to skip
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
