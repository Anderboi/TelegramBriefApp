import {
  BRIEF_SECTIONS,
  type BriefDrafts,
  type BriefDraftValues,
  type BriefSection,
} from "./store/drafts.ts";

import { editorDraftStep, type EditorDraft } from "./store/editor-drafts.ts";

export const TOTAL_STEPS = BRIEF_SECTIONS.length;
export const SUMMARY_STEP = TOTAL_STEPS + 1;

export type SectionStatus =
  | "completed"
  | "in-progress"
  | "not-started"
  | "locked";

export type NavigationState = {
  [K in BriefSection]: BriefDraftValues[K] | null;
} & {
  drafts: BriefDrafts;
  editorDraft: EditorDraft | null;
};

export function getNavigationState(state: NavigationState) {
  const editorStep = editorDraftStep(state.editorDraft);

  const sections = BRIEF_SECTIONS.map((section, index) => {
    const id = index + 1;

    const hasDraft = state.drafts[section] !== undefined || editorStep === id;

    const completed = state[section] != null && !hasDraft;
    const started = hasDraft || state[section] != null;

    return {
      id,
      section,
      completed,
      hasDraft,
      started,
    };
  });

  const firstIncomplete =
    sections.find((section) => !section.completed)?.id ?? SUMMARY_STEP;

  const steps = sections.map((section) => {
    const accessible = section.id <= firstIncomplete || section.id === editorStep;

    const status: SectionStatus = !accessible
      ? "locked"
      : section.completed
        ? "completed"
        : section.started
          ? "in-progress"
          : "not-started";

    return {
      ...section,
      accessible,
      status,
    };
  });

  const completedCount = sections.filter((section) => section.completed).length;

  return {
    steps,
    editorStep,
    firstIncomplete,
    completedCount,
    progress: Math.round((completedCount / TOTAL_STEPS) * 100),
    canExport: completedCount === TOTAL_STEPS && editorStep === null,
  };
}

export function parseBriefStep(raw: string | null): number | null {
  if (!raw || !/^[1-9]$/.test(raw)) {
    return null;
  }

  return Number(raw);
}

export function resolveBriefStep(
  requestedStep: number,
  state: NavigationState,
): number {
  const navigation = getNavigationState(state);

  if (navigation.editorStep !== null) {
    return navigation.editorStep;
  }

  if (
    !Number.isInteger(requestedStep) ||
    requestedStep < 1 ||
    requestedStep > SUMMARY_STEP
  ) {
    return navigation.firstIncomplete;
  }

  return Math.min(requestedStep, navigation.firstIncomplete);
}

/** A blocked or repeated request is not a navigation transition. */
export function resolveBriefTransition(
  currentStep: number,
  requestedStep: number,
  state: NavigationState,
): number | null {
  const nextStep = resolveBriefStep(requestedStep, state);
  return nextStep === currentStep ? null : nextStep;
}

export function getInitialBriefStep(
  state: NavigationState,
  urlStep: number | null,
  lastStep: number | null,
): number {
  const navigation = getNavigationState(state);

  return resolveBriefStep(
    urlStep ?? lastStep ?? navigation.firstIncomplete,
    state,
  );
}
