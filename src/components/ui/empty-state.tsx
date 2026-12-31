import * as React from "react";
import Link from "next/link";
import { PackageOpen, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button, buttonVariants } from "@/components/ui/button";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = PackageOpen,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-sand-beige bg-cream-subtle px-6 py-12 text-center",
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-2xl border border-sand-beige bg-warm-cream text-forest-green">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-heading text-lg font-semibold text-forest-green">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-charcoal-muted">{description}</p>
      {action ? (
        <div className="mt-6">{action}</div>
      ) : actionLabel && actionHref ? (
        <Link href={actionHref} className={buttonVariants({ variant: "primary", className: "mt-6" })}>
          {actionLabel}
        </Link>
      ) : actionLabel && onAction ? (
        <Button variant="primary" onClick={onAction} className="mt-6">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
