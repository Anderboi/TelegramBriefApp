import type { BriefFileData } from "./brief-file.ts";
import type { NavigationState } from "./brief-navigation.ts";

/** A saved step alone is not a started brief: no responses have been entered. */
export function hasBriefContent(state: NavigationState): boolean {
  return state.editorDraft !== null ||
    Object.values(state.drafts).some((value) => value !== undefined) ||
    [
      state.commonData, state.residentsData, state.premisesData, state.interiorData,
      state.demolitionData, state.constructionData, state.equipmentData,
      state.engineeringData,
    ].some((value) => value !== null && value !== undefined);
}

/** Fresh values, with every persisted key explicitly present for hydration. */
export function emptyBriefData(): BriefFileData {
  return {
    commonData: null,
    residentsData: null,
    premisesData: null,
    interiorData: null,
    demolitionData: null,
    constructionData: null,
    equipmentData: null,
    engineeringData: null,
    drafts: {},
    editorDraft: null,
    lastStep: null,
  };
}
