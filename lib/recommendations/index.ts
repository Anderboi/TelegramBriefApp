import type { NavigationState } from "../brief-navigation.ts";
import type { Recommendation } from "./types.ts";
import { lifestyleRecommendations } from "./lifestyle.ts";
import { interiorRecommendations } from "./interior.ts";
import { spaceRecommendations } from "./space.ts";
import { planningRecommendations } from "./planning.ts";
import { finishRecommendations } from "./finishes.ts";

// Add other section providers here as their questions evolve.
export function getBriefRecommendations(state: NavigationState, step: number): Recommendation[] {
  const draft = state.drafts.residentsData;
  if (step === 2) return lifestyleRecommendations(draft ?? state.residentsData, draft === undefined ? "confirmed" : "draft");
  if (step === 3) return spaceRecommendations(state.drafts.premisesData ?? state.premisesData, draft ?? state.residentsData);
  if (step === 4) return interiorRecommendations(state.drafts.interiorData ?? state.interiorData);
  if (step === 5) return planningRecommendations(state.drafts.demolitionData ?? state.demolitionData, state.drafts.commonData ?? state.commonData);
  if (step === 6) {
    const object = state.drafts.commonData ?? state.commonData;
    return finishRecommendations({
      condition: object?.condition, purpose: object?.purpose,
      residents: draft ?? state.residentsData,
      interior: state.drafts.interiorData ?? state.interiorData,
      preferences: (state.drafts.constructionData ?? state.constructionData)?.preferences,
    });
  }
  return [];
}

export function resolveRecommendationIndex(tips: readonly Recommendation[], selectedId: string | null): number {
  if (!tips.length) return -1;
  const found = tips.findIndex(tip => tip.id === selectedId);
  return found >= 0 ? found : 0;
}
