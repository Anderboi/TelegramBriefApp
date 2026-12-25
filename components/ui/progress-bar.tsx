"use client";

import { useEffect, useRef } from "react";
import { Check, CircleDot, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { SUMMARY_STEP, TOTAL_STEPS, type getNavigationState } from "@/lib/brief-navigation";

const labels = ["Объект", "Образ жизни", "Помещения", "Образ интерьера", "Планировка и демонтаж", "Отделка", "Наполнение", "Инженерия"] as const;

interface ProgressBarProps {
  step: number;
  navigation: ReturnType<typeof getNavigationState>;
  onStepClick: (step: number) => void;
  disabled?: boolean;
}

export function ProgressBar({ step, navigation, onStepClick, disabled = false }: ProgressBarProps) {
  const { steps, editorStep, completedCount, progress, canExport } = navigation;
  const sequence = useRef<HTMLOListElement>(null);
  const activeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const list = sequence.current;
    const active = activeButton.current;
    if (!list || !active) return;
    const outer = list.getBoundingClientRect();
    const inner = active.getBoundingClientRect();
    // Scroll only the step strip; do not move the form vertically.
    if (inner.left < outer.left + 4) list.scrollLeft += inner.left - outer.left - 4;
    else if (inner.right > outer.right - 4) list.scrollLeft += inner.right - outer.right + 4;
  }, [step]);

  return (
    <nav aria-label="Разделы технического задания" className="mb-6 w-full min-w-0 space-y-2 sm:mb-8">
      <ol ref={sequence} className="grid grid-cols-[repeat(8,minmax(44px,1fr))] gap-1 overflow-x-auto p-1 sm:gap-2">
        {steps.map((item) => {
          const label = labels[item.id - 1];
          const active = step === item.id;
          const locked = !item.accessible || (editorStep !== null && editorStep !== item.id);
          const status = item.completed ? "Подтверждён" : item.started ? "В процессе" : "Не начат";
          const accessibleLabel = `${String(item.id).padStart(2, "0")}. ${label}. ${status}${locked ? ". Переход недоступен" : ""}`;
          return (
            <li key={item.id} className="min-w-0">
              <button
                ref={active ? activeButton : undefined}
                type="button"
                aria-current={active ? "step" : undefined}
                aria-label={accessibleLabel}
                title={accessibleLabel}
                disabled={disabled || locked}
                onClick={() => onStepClick(item.id)}
                className={cn(
                  "flex w-full flex-col items-center gap-1 group rounded-sm text-sm font-medium disabled:cursor-not-allowed",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                )}
              >
                <span className={cn(
                  "flex h-11 w-full shrink-0 items-center justify-center gap-0.5 rounded-sm border border-transparent font-mono text-sm tabular-nums sm:gap-1",
                  active ? "bg-primary text-primary-foreground" : item.completed ? "bg-sage text-[#22261F]" : "bg-muted text-foreground",
                  !active && !locked && "group-hover:border-input",
                  !active && locked && "border-border",
                )}>
                  {String(item.id).padStart(2, "0")}
                  {locked ? <Lock className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : item.completed ? <Check className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : item.started ? <CircleDot className="size-3 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : null}
                </span>
                <span className={cn("hidden h-9 w-full items-start justify-center text-center text-xs leading-[1.4] sm:flex", active ? "text-foreground" : "text-muted-foreground")}>
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Подтверждено: {completedCount} из {TOTAL_STEPS}</span>
        <span className="tabular-nums">{progress}%</span>
      </div>
      <div role="progressbar" aria-label="Подтверждённые разделы" aria-valuemin={0} aria-valuemax={TOTAL_STEPS} aria-valuenow={completedCount} aria-valuetext={`${completedCount} из ${TOTAL_STEPS} (${progress}%)`} className="h-1 overflow-hidden bg-muted">
        <div className="h-full bg-primary transition-[width] duration-[var(--motion-fast)] motion-reduce:transition-none" style={{ width: `${completedCount / TOTAL_STEPS * 100}%` }} />
      </div>
      {canExport && step !== SUMMARY_STEP && (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onStepClick(SUMMARY_STEP)} className="min-h-11 sm:min-h-8">
          К документу
        </Button>
      )}
    </nav>
  );
}
