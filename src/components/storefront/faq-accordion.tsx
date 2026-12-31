"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category?: string;
  isDraftNote?: boolean;
}

export interface FaqAccordionProps {
  items: readonly FaqItem[];
  allowMultiple?: boolean;
  defaultOpenIds?: readonly string[];
  className?: string;
}

export function FaqAccordion({
  items,
  allowMultiple = false,
  defaultOpenIds = [],
  className,
}: FaqAccordionProps) {
  const [openIds, setOpenIds] = React.useState<string[]>(() => [...defaultOpenIds]);
  const triggerRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        return prev.filter((item) => item !== id);
      }
      return allowMultiple ? [...prev, id] : [id];
    });
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const count = items.length;
    if (count === 0) return;

    let nextIndex: number | null = null;
    if (event.key === "ArrowDown") {
      nextIndex = (index + 1) % count;
    } else if (event.key === "ArrowUp") {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      triggerRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className={cn("divide-y divide-stone-border rounded-2xl border border-stone-border bg-white shadow-[var(--shadow-editorial)]", className)}>
      {items.map((item, index) => {
        const isOpen = openIds.includes(item.id);
        const buttonId = `faq-trigger-${item.id}`;
        const panelId = `faq-panel-${item.id}`;

        return (
          <div key={item.id} className="group">
            <h3>
              <button
                ref={(el) => {
                  triggerRefs.current[index] = el;
                }}
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-cream-subtle/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest-green sm:px-6 sm:py-5"
              >
                <span className="flex flex-col gap-1.5">
                  {item.category && (
                    <span className="text-[11px] font-semibold tracking-[0.12em] text-moss-dark uppercase">
                      {item.category}
                    </span>
                  )}
                  <span className="font-heading text-base font-semibold text-forest-green">
                    {item.question}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1 flex size-7 shrink-0 items-center justify-center rounded-full border border-stone-border bg-cream-subtle text-forest-green transition-transform duration-200",
                    isOpen && "rotate-180 border-forest-green bg-forest-green text-warm-cream",
                  )}
                >
                  <ChevronDown className="size-4" />
                </span>
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              hidden={!isOpen}
              className="px-5 pb-5 sm:px-6 sm:pb-6"
            >
              <p className="text-sm leading-relaxed text-charcoal-muted">{item.answer}</p>
              {item.isDraftNote && (
                <div className="mt-3">
                  <Badge variant="sand" size="sm">
                    Catatan Draft — Menunggu Pengesahan Final Pemilik
                  </Badge>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
