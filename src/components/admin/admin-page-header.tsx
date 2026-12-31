import * as React from "react";
import { cn } from "@/lib/cn";
import { Badge, type BadgeVariant } from "@/components/ui";

export interface AdminPageBadge {
  label: string;
  variant?: BadgeVariant;
}

export interface AdminPageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  badges?: readonly AdminPageBadge[];
  actions?: React.ReactNode;
  className?: string;
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  badges,
  actions,
  className,
}: AdminPageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-b border-stone-border pb-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 space-y-1.5">
        {eyebrow && (
          <p className="text-xs font-semibold tracking-[0.14em] text-moss-dark uppercase">
            {eyebrow}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-forest-green sm:text-3xl">
            {title}
          </h1>
          {badges && badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {badges.map((badge) => (
                <Badge key={badge.label} variant={badge.variant ?? "sand"} size="sm">
                  {badge.label}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <p className="max-w-3xl text-sm leading-relaxed text-charcoal-muted">{description}</p>
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
