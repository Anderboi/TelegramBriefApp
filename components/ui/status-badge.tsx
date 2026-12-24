import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const tones = {
  neutral: "bg-neutral-surface text-neutral-foreground",
  success: "bg-success-surface text-success-foreground",
  warning: "bg-warning-surface text-warning-foreground",
  error: "bg-error-surface text-error-foreground",
  info: "bg-info-surface text-info-foreground",
} as const;

export type StatusTone = keyof typeof tones;

export function StatusBadge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: StatusTone }) {
  return <span data-slot="status-badge" className={cn("inline-flex max-w-full items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium leading-[1.4]", tones[tone], className)} {...props} />;
}
