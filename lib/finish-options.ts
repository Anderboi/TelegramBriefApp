/** Preferences are user answers, never a technical specification. */
export const finishPriorities = {
  easyCare: "Простой уход",
  durability: "Износостойкость",
  natural: "Натуральность материалов",
  repair: "Возможность локального ремонта",
  tactile: "Приятные на ощупь поверхности",
  budget: "Рациональный бюджет",
  quiet: "Акустический комфорт",
  ecology: "Экологичность",
  // Legacy development answers are preserved, never proposed as new choices.
  moisture: "Устойчивость к влаге",
  safeWalk: "Безопасность при ходьбе",
} as const;
export type FinishPriority = keyof typeof finishPriorities;
export const activeFinishPriorityKeys = ["easyCare", "durability", "natural", "repair", "tactile", "budget", "quiet", "ecology"] as const satisfies readonly FinishPriority[];
export const legacyFinishPriorityKeys = ["moisture", "safeWalk"] as const;
// The persisted schema accepts both current and previous v6 choices.
export const finishPriorityKeys = [...activeFinishPriorityKeys, ...legacyFinishPriorityKeys] as const;
export const MAX_FINISH_PRIORITIES = 3;
export function countFinishPriorities(value: readonly FinishPriority[] | undefined): number {
  return finishPriorityKeys.filter(k => value?.includes(k)).length;
}
export type FinishPreferences = { priorities?: FinishPriority[]; notes?: string };

export function toggleFinishPriority(value: readonly FinishPriority[] | undefined, key: FinishPriority): FinishPriority[] {
  const next = new Set(value ?? []);
  if (next.has(key)) next.delete(key);
  else if (activeFinishPriorityKeys.some(k=>k===key) && countFinishPriorities(value) < MAX_FINISH_PRIORITIES) next.add(key);
  return finishPriorityKeys.filter(k => next.has(k));
}

export function finishSummary(value?: FinishPreferences | null): {label:string;value:string}[] {
  const rows: {label:string;value:string}[] = [];
  const labels = finishPriorityKeys.filter(k=>value?.priorities?.includes(k)).map(k=>finishPriorities[k]);
  if (labels.length) rows.push({label: labels.length > MAX_FINISH_PRIORITIES ? "Ранее указанные свойства отделки (уточнить приоритеты)" : "Приоритетные требования к отделке",value:labels.join("; ")});
  if (value?.notes?.trim()) rows.push({label:"Пожелания к отделке",value:value.notes.trim()});
  return rows;
}
