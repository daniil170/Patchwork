import { useId } from "react";
import { cn } from "@/lib/utils";

interface PatchworkLogoProps {
  className?: string;
  size?: number;
  withWordmark?: boolean;
  wordmarkClassName?: string;
}

const P_BOWL_PATH =
  "M11.5 4H21.2C25.8 4 28 6.6 28 11.4V17.8C28 22.4 25.4 25.2 20.8 25.2H18.4V21.6H20.8C23.3 21.6 24.4 20.1 24.4 17.6V11.6C24.4 9 23.2 7.6 20.8 7.6H11.5V4Z";

const W_PATH =
  "M15.8 7.6H18.8L21.4 36.2L24.6 16.5H27.6L30.8 36.2L34.8 4H38L32.4 44H29.2L26.1 24.4L23 44H19.8L15.8 7.6Z";

export function PatchworkLogo({
  className,
  size = 26,
  withWordmark = false,
  wordmarkClassName,
}: PatchworkLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bowlClipId = `pw-bowl-clip-${uid}`;

  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <clipPath id={bowlClipId}>
            <path d={P_BOWL_PATH} />
          </clipPath>
        </defs>

        {/* P horizontal crossbar sitting behind W's first leg */}
        <rect
          x="14.5"
          y="21.6"
          width="7.5"
          height="3.6"
          fill="var(--pw-logo-p)"
        />

        {/* Interlocked W monogram */}
        <path d={W_PATH} fill="var(--pw-logo-w)" />

        {/* P vertical stem */}
        <rect
          x="11.5"
          y="4"
          width="3.7"
          height="40"
          fill="var(--pw-logo-p)"
        />

        {/* P upper arch & outer bowl */}
        <path d={P_BOWL_PATH} fill="var(--pw-logo-p)" />

        {/* Patchwork brick weave clipped inside lower-right P curve */}
        <g clipPath={`url(#${bowlClipId})`}>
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
          <path
            d={P_BOWL_PATH}
            stroke="var(--pw-logo-patch-line)"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
        </g>
      </svg>

      {withWordmark && (
        <span
          className={cn(
            "font-sans text-[15px] font-semibold tracking-[-0.02em] text-[var(--pw-text)]",
            wordmarkClassName
          )}
        >
          Patchwork
        </span>
      )}
    </span>
  );
}
