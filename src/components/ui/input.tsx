"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  containerClassName?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
}

export function Input({
  id,
  label,
  helperText,
  error,
  required,
  disabled,
  className,
  containerClassName,
  leftAdornment,
  rightAdornment,
  "aria-describedby": ariaDescribedBy,
  ...props
}: InputProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, errorId, helperId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-charcoal"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-danger" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        {leftAdornment && (
          <span
            className="pointer-events-none absolute left-3.5 text-charcoal-muted"
            aria-hidden="true"
          >
            {leftAdornment}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-charcoal placeholder:text-charcoal-muted/70 transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-green focus-visible:ring-offset-1 focus-visible:border-forest-green",
            "disabled:cursor-not-allowed disabled:bg-muted-bg disabled:text-charcoal-muted",
            error
              ? "border-danger focus-visible:border-danger focus-visible:ring-danger"
              : "border-stone-border hover:border-sand-beige",
            leftAdornment && "pl-10",
            rightAdornment && "pr-10",
            className,
          )}
          {...props}
        />
        {rightAdornment && (
          <span className="absolute right-3.5 text-charcoal-muted">{rightAdornment}</span>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-charcoal-muted">
          {helperText}
        </p>
      )}
    </div>
  );
}
