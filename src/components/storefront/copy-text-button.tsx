"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export interface CopyTextButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  toastTitle?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function CopyTextButton({
  text,
  label = "Salin",
  copiedLabel = "Tersalin",
  toastTitle = "Berhasil disalin ke clipboard",
  variant = "outline",
  size = "sm",
  className,
}: CopyTextButtonProps) {
  const { success, error } = useToast();
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }

      setCopied(true);
      success(toastTitle);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      error("Gagal menyalin teks", "Silakan salin secara manual dari layar.");
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      leftIcon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      className={className}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
