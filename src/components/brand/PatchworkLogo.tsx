import { cn } from "@/lib/utils";

interface PatchworkLogoProps {
  className?: string;
  size?: number;
  withWordmark?: boolean;
  wordmarkClassName?: string;
}

export function PatchworkLogo({
  className,
  size = 26,
  withWordmark = false,
  wordmarkClassName,
}: PatchworkLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 text-[var(--pw-text)]"
      >
        {/* Top-left solid module */}
        <rect
          x="4"
          y="4"
          width="10"
          height="10"
          rx="2.5"
          fill="currentColor"
        />
        {/* Top-right outlined patch slot */}
        <rect
          x="18"
          y="4"
          width="10"
          height="10"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="2"
        />
        {/* Bottom-left outlined module */}
        <rect
          x="4"
          y="18"
          width="10"
          height="10"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="2"
        />
        {/* Bottom-right solid module */}
        <rect
          x="18"
          y="18"
          width="10"
          height="10"
          rx="2.5"
          fill="currentColor"
        />
        {/* Dependency graph connectors */}
        <path
          d="M14 9H18M23 14V18M14 23H18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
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
