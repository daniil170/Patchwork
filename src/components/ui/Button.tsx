import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--pw-accent-ink)] text-[var(--pw-accent-ink-contrast)] border border-transparent hover:opacity-90 shadow-[var(--pw-shadow-sm)]",
  secondary:
    "bg-[var(--pw-bg-elevated)] text-[var(--pw-text)] border border-[var(--pw-border)] hover:border-[var(--pw-border-strong)] hover:bg-[var(--pw-bg-subtle)] shadow-[var(--pw-shadow-sm)]",
  ghost:
    "bg-transparent text-[var(--pw-text-secondary)] border border-transparent hover:bg-[var(--pw-bg-subtle)] hover:text-[var(--pw-text)]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-lg gap-1.5",
  md: "h-9 px-4 text-sm rounded-lg gap-2",
  lg: "h-11 px-5 text-sm rounded-xl gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center font-medium tracking-[-0.01em] transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pw-text)] disabled:pointer-events-none disabled:opacity-45 cursor-pointer",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
