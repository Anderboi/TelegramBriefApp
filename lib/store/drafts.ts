import type { InteriorFormValues } from "../brief-interior.ts";
import type { ObjectDraft } from "../brief-object.ts";
import type { ResidentsDraft } from "../brief-lifestyle.ts";
import type {
  PremisesFormValues, DemolitionType,
  ConstructionFormValues, EquipmentBlockFormValues, EngineeringSystemsType,
} from "@/lib/schemas";
import { reconcileRoomLinks } from "../room-links.ts";

// These are raw RHF values, not validated domain answers. Never export them as confirmed.
export type BriefDraftValues = {
  commonData: ObjectDraft;
  residentsData: ResidentsDraft;
  premisesData: PremisesFormValues;
  interiorData: InteriorFormValues;
  demolitionData: DemolitionType;
  constructionData: ConstructionFormValues;
  equipmentData: EquipmentBlockFormValues;
  engineeringData: EngineeringSystemsType;
};
export type BriefSection = keyof BriefDraftValues;
export type BriefDrafts = Partial<BriefDraftValues>;

export const BRIEF_SECTIONS = [
  "commonData", "residentsData", "premisesData", "interiorData",
  "constructionData", "equipmentData", "engineeringData",
] as const satisfies readonly BriefSection[];

export function withoutDraft(drafts: BriefDrafts, section: BriefSection): BriefDrafts {
  const next = { ...drafts };
  delete next[section];
  return next;
}

export function firstDraftStep(drafts: BriefDrafts): number | null {
  const index = BRIEF_SECTIONS.findIndex((section) => drafts[section] !== undefined || (section === "constructionData" && drafts.demolitionData !== undefined));
  return index < 0 ? null : index + 1;
}

// Only the dependent sections that already have a draft are rewritten.
// A change to the confirmed room list must also update pending references.
export function reconcileDependentDrafts(
  drafts: BriefDrafts,
  previous: PremisesFormValues | null,
  next: PremisesFormValues,
): BriefDrafts {
  const result = withoutDraft(drafts, "premisesData");
  if (!drafts.constructionData && !drafts.equipmentData && !drafts.engineeringData) return result;
  const reconciled = reconcileRoomLinks({
    premisesData: previous,
    constructionData: drafts.constructionData ?? null,
    equipmentData: drafts.equipmentData ?? null,
    engineeringData: drafts.engineeringData ?? null,
  }, next);
  if (drafts.constructionData && reconciled.constructionData) result.constructionData = reconciled.constructionData;
  if (drafts.equipmentData && reconciled.equipmentData) result.equipmentData = reconciled.equipmentData;
  if (drafts.engineeringData && reconciled.engineeringData) result.engineeringData = reconciled.engineeringData;
  return result;
}
