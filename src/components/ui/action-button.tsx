"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from "react";

export type ButtonSize = "sm" | "md" | "lg";
export type ButtonIconPosition = "left" | "right";
export type ButtonVariant = "solid" | "liquid" | "shimmer" | "outline";

export type ActionButtonProps = {
  children: ReactNode;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  size?: ButtonSize;
  icon?: ReactNode;
  iconPosition?: ButtonIconPosition;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  variant?: ButtonVariant;
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-sm",
  lg: "h-14 px-8 text-base",
};

export function ActionButton({
  children,
  href,
  onClick,
  type = "button",
  size = "md",
  icon,
  iconPosition = "right",
  fullWidth = false,
  loading = false,
  disabled = false,
  className = "",
  variant = "solid",
}: ActionButtonProps) {
  const isDisabled = disabled || loading;
  const base = [
    "group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-lg",
    "font-semibold leading-none transition duration-500 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2",
    "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60",
    "motion-reduce:transition-none",
    sizes[size],
    fullWidth ? "w-full" : "",
    className,
  ];
  const variantClasses = variant === "liquid"
    ? "border border-primary bg-transparent text-primary hover:text-white"
    : variant === "shimmer"
      ? "bg-primary text-white shadow-lg shadow-primary/25 hover:bg-primary-hover"
      : variant === "outline" ? "border border-border bg-white text-slate-700 hover:bg-slate-50" : "bg-primary text-white hover:bg-primary-hover";
  const classes = base.concat(variantClasses).filter(Boolean).join(" ");

  const content = (
    <>
      {variant === "liquid" && (
        <>
          <span className="pointer-events-none absolute left-1/2 top-[145%] h-[180%] w-[180%] -translate-x-1/2 rounded-[42%_58%_63%_37%/40%_42%_58%_60%] bg-primary transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:top-1/2 group-hover:-translate-y-1/2 group-hover:rotate-6 motion-reduce:transition-none" />
          <span className="pointer-events-none absolute left-1/2 top-[160%] h-[170%] w-[170%] -translate-x-1/2 rounded-[60%_40%_35%_65%/45%_65%_35%_55%] bg-primary-hover opacity-70 transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:top-1/2 group-hover:-translate-y-1/2 group-hover:-rotate-6 motion-reduce:transition-none" />
        </>
      )}
      {variant === "shimmer" && (
        <span className="pointer-events-none absolute left-[-120%] top-0 h-full w-20 -skew-x-12 bg-white/30 transition-all duration-700 group-hover:left-[120%] motion-reduce:transition-none" />
      )}
      {loading ? (
        <span className="relative z-10 size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" role="status" aria-label="Loading" />
      ) : (
        icon && iconPosition === "left" && <span className="relative z-10 flex size-5 items-center justify-center">{icon}</span>
      )}
      <span className="relative z-10">{children}</span>
      {!loading && icon && iconPosition === "right" && (
        <span className="relative z-10 flex size-5 items-center justify-center transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none">
          {icon}
        </span>
      )}
    </>
  );

  if (href && isDisabled) {
    return <span className={classes} aria-disabled="true">{content}</span>;
  }
  if (href) {
    return <Link href={href} className={classes}>{content}</Link>;
  }
  return (
    <button type={type} onClick={onClick} disabled={isDisabled} aria-busy={loading} className={classes}>
      {content}
    </button>
  );
}
