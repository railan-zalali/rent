import * as React from "react";
import { cn } from "@/lib/cn";

export type CardVariant = "default" | "cream" | "sand" | "dark";

const CARD_VARIANTS: Record<CardVariant, string> = {
  default: "bg-white border-stone-border text-charcoal shadow-[var(--shadow-editorial)]",
  cream: "bg-cream-subtle border-stone-border text-charcoal",
  sand: "bg-sand-light/65 border-sand-beige text-charcoal",
  dark: "bg-deep-green border-forest-green text-warm-cream",
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  interactive?: boolean;
}

export function Card({
  variant = "default",
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border",
        CARD_VARIANTS[variant],
        interactive &&
          "transition-all duration-200 hover:-translate-y-0.5 hover:border-sand-beige hover:shadow-[var(--shadow-editorial-lg)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 border-b border-stone-border/70 px-6 py-5", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-heading text-lg font-semibold tracking-tight text-forest-green", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-charcoal-muted", className)} {...props} />;
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-6 py-5", className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-stone-border/70 px-6 py-4",
        className,
      )}
      {...props}
    />
  );
}
