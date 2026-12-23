"use client";

import { Check, CircleDot, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { SUMMARY_STEP, TOTAL_STEPS, type getNavigationState } from "@/lib/brief-navigation";

const labels = [
  "Общая информация",
  "Жильцы",
  "Помещения",
  "Демонтаж",
  "Монтаж",
  "Наполнение",
  "Инженерия",
] as const;

interface ProgressBarProps {
  step: number;
  navigation: ReturnType<typeof getNavigationState>;
  onStepClick: (step: number) => void;
  disabled?: boolean;
}

export function ProgressBar({
  step,
  navigation,
  onStepClick,
  disabled = false,
}: ProgressBarProps) {
  const { steps, editorStep, completedCount, progress, canExport } = navigation;

  return (
    <nav aria-label="Разделы технического задания" className="mb-4 w-full space-y-3">
      <ol className="flex gap-1 overflow-x-auto px-1 py-1 sm:gap-2">
        {steps.map((item) => {
          const label = labels[item.id - 1];
          const active = step === item.id;
          const locked = !item.accessible || (editorStep !== null && editorStep !== item.id);
          const status = item.completed ? "Подтверждён" : item.hasDraft ? "В процессе" : "Не начат";
          const accessibleLabel = `${String(item.id).padStart(2, "0")}. ${label}. ${status}${locked ? ". Переход недоступен" : ""}`;
          return (
            <li key={item.id} className="min-w-11 flex-1 sm:min-w-20">
              <button
                type="button"
                aria-current={active ? "step" : undefined}
                aria-label={accessibleLabel}
                title={accessibleLabel}
                disabled={disabled || locked}
                onClick={() => onStepClick(item.id)}
                className={cn(
                  "flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-md border px-1 py-2 text-sm",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  "disabled:cursor-not-allowed",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-card-foreground",
                  !active && !locked && "hover:bg-accent hover:text-accent-foreground",
                  !active && locked && "text-muted-foreground",
                )}
              >
                <span className="flex items-center gap-1 tabular-nums">
                  {String(item.id).padStart(2, "0")}
                  {item.completed ? (
                    <Check className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  ) : item.hasDraft ? (
                    <CircleDot className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  ) : locked ? (
                    <Lock className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  ) : null}
                </span>
                <span className="hidden text-center text-xs sm:block">{label}</span>
                {locked && item.completed && <Lock className="size-3" strokeWidth={1.75} aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Подтверждено: {completedCount} из {TOTAL_STEPS}</span>
        <span className="tabular-nums">{progress}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Подтверждённые разделы"
        aria-valuemin={0}
        aria-valuemax={TOTAL_STEPS}
        aria-valuenow={completedCount}
        aria-valuetext={`${completedCount} из ${TOTAL_STEPS} (${progress}%)`}
        className="h-1.5 overflow-hidden rounded-sm bg-muted"
      >
        <div className="h-full bg-primary" style={{ width: `${completedCount / TOTAL_STEPS * 100}%` }} />
      </div>
      {canExport && step !== SUMMARY_STEP && (
        <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => onStepClick(SUMMARY_STEP)}>
          К документу
        </Button>
      )}
    </nav>
  );
}
