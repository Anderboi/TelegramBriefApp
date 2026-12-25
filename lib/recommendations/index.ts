import type { NavigationState } from "../brief-navigation.ts";
import type { Recommendation } from "./types.ts";
import { lifestyleRecommendations } from "./lifestyle.ts";

// Add other section providers here as their questions evolve.
export function getBriefRecommendations(state: NavigationState, step: number): Recommendation[] {
  if (step !== 2) return [];
  const draft = state.drafts.residentsData;
  return lifestyleRecommendations(draft ?? state.residentsData, draft === undefined ? "confirmed" : "draft");
}

export function resolveRecommendationIndex(tips: readonly Recommendation[], selectedId: string | null): number {
  if (!tips.length) return -1;
  const found = tips.findIndex(tip => tip.id === selectedId);
  return found >= 0 ? found : 0;
}
