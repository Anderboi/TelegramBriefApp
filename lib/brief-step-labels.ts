/** Shared presentation labels; the navigation engine still owns access guards. */
export const BRIEF_STEP_LABELS = [
  "Объект", "Образ жизни", "Помещения", "Образ интерьера",
  "Планировка и демонтаж", "Отделка", "Наполнение", "Инженерия",
] as const;

export function briefStepTitle(step: number): string | undefined {
  if (!Number.isInteger(step) || step < 1) return undefined;
  return step === BRIEF_STEP_LABELS.length + 1 ? "Проверка ТЗ" : BRIEF_STEP_LABELS[step - 1];
}

export function briefSubmitLabel(step: number, returnToReview: boolean, firstIncomplete: number): string {
  if (returnToReview) return "Сохранить";
  return step === BRIEF_STEP_LABELS.length && firstIncomplete >= step ? "Проверить ТЗ" : "Далее";
}

/** A ready document is the default entry from the landing page. An unfinished
 * document keeps its last visited step, subject to the existing access guards. */
export function welcomeRequestedStep(canExport: boolean, hasContent: boolean, lastStep: number | null): number | null {
  return canExport ? BRIEF_STEP_LABELS.length + 1 : hasContent ? lastStep : null;
}

export function welcomeActionLabel(canExport: boolean, hasContent: boolean): string {
  return canExport ? "Открыть готовое ТЗ" : hasContent ? "Продолжить заполнение" : "Начать заполнение";
}
