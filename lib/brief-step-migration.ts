/** v1–v3 portable files predate the interior section; v4 has a combined step 05.
 * New files/storage have eight independent steps and summary 09. */
export function migrateLegacyStep(step: number | null, layout: "beforeInterior" | "combined", planningPending: boolean): number | null {
  if (step === null || !Number.isInteger(step) || step < 1 || step > 8) return null;
  if (layout === "beforeInterior") return step >= 4 ? step + 1 : step;
  if (step < 5) return step;
  if (step === 5) return planningPending ? 5 : 6;
  return step + 1;
}
