import Link from "next/link";
import type {
  ButtonHTMLAttributes,
  ComponentProps,
  HTMLAttributes,
  ReactNode,
} from "react";

type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
type ButtonSize = "sm" | "md";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white hover:bg-brand-hover focus-visible:outline-focus",
  secondary:
    "border border-border bg-surface text-foreground hover:bg-surface-muted",
  quiet: "text-muted hover:bg-surface-muted hover:text-foreground",
  danger: "bg-danger text-white hover:bg-[#ad3545] focus-visible:outline-danger",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "min-h-9 rounded-control px-3 text-xs",
  md: "min-h-10 rounded-control px-4 text-sm",
};

const buttonBase =
  "inline-flex shrink-0 items-center justify-center gap-2 font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-55 motion-reduce:transition-none";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
      {...props}
    />
  );
}

interface ButtonLinkProps extends Omit<ComponentProps<typeof Link>, "className"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={`${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
      {...props}
    />
  );
}

interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Surface({ className = "", ...props }: SurfaceProps) {
  return (
    <div
      className={`rounded-card border border-border bg-surface shadow-card ${className}`}
      {...props}
    />
  );
}

interface MetricCardProps {
  label: string;
  value: string | number;
  detail: string;
  icon: ReactNode;
  tone?: "brand" | "success" | "neutral";
  className?: string;
}

const metricTones = {
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
  neutral: "bg-surface-muted text-muted",
};

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = "neutral",
  className = "",
}: MetricCardProps) {
  return (
    <Surface className={`min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums sm:text-[1.75rem]">
            {value}
          </p>
        </div>
        <span
          aria-hidden="true"
          className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${metricTones[tone]}`}
        >
          {icon}
        </span>
      </div>
      <p className="mt-2 truncate text-xs text-muted-foreground">{detail}</p>
    </Surface>
  );
}

type StatusTone = "published" | "draft" | "tracking";

const statusTones: Record<StatusTone, string> = {
  published: "bg-success-soft text-success",
  draft: "bg-warning-soft text-warning",
  tracking: "bg-blue-50 text-blue-700",
};

export function StatusBadge({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusTones[tone]}`}
    >
      <span aria-hidden="true" className="mr-1.5 size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
