import { objectSummary } from './brief-object';
import { residentsSummary } from './brief-lifestyle';
import { interiorSummary } from './interior-options';
import { planningSummary, changeKeys, changeQuestions, readChangeDecision } from './planning-options';
import { finishSummary } from './finish-options';
import { engineeringNeedsSummary } from './engineering-options';
import { buildBriefReview, type ReviewRows, type ReviewIssue } from './brief-review';
import type { CommonFormValues, ResidentsFormValues, PremisesFormValues, DemolitionType, ConstructionFormValues, EquipmentBlockFormValues, EngineeringSystemsType } from './schemas';
import type { InteriorFormValues } from './brief-interior';

export type ConfirmedBriefState = {
  commonData: CommonFormValues | null;
  residentsData: ResidentsFormValues | null;
  premisesData: PremisesFormValues | null;
  interiorData: InteriorFormValues | null;
  demolitionData: DemolitionType | null;
  constructionData: ConstructionFormValues | null;
  equipmentData: EquipmentBlockFormValues | null;
  engineeringData: EngineeringSystemsType | null;
};

/** Shared by the review and PDF: same labels, room links and open questions. */
export function confirmedBriefReview(state: ConfirmedBriefState) {
  const object = state.commonData ? objectSummary(state.commonData) : undefined;
  const rows: ReviewRows = {
    1: object ? [...object.rows, ...(object.contract ? [{ label: 'Номер договора', value: object.contract }] : [])] : [],
    2: state.residentsData ? residentsSummary(state.residentsData) : [],
    4: state.interiorData ? interiorSummary(state.interiorData) : [],
    5: state.demolitionData ? planningSummary(state.demolitionData) : [],
    6: finishSummary(state.constructionData?.preferences),
    8: engineeringNeedsSummary(state.engineeringData?.needs),
  };
  const planningQuestions: ReviewIssue[] = changeKeys.filter(key => readChangeDecision(state.demolitionData, key) === 'discuss').map(key => ({
    id: `plan.discuss.${key}`, step: 5, title: changeQuestions[key].label, detail: 'Обсудить с дизайнером',
  }));
  return buildBriefReview(state, rows, planningQuestions);
}
