import type { EngineeringSystemsType } from "@/lib/schemas";
import type { ConstructionCategory } from "../constants";
import type { BriefDrafts, BriefDraftValues } from "./drafts";

export type EditorValues = {
  constructionData: {
    category: ConstructionCategory;
    index: number;
    type: string;
    material: string;
    rooms: string[];
    isNew: boolean;
  };
  engineeringData: {
    category: keyof EngineeringSystemsType;
    id: number;
    system: string;
    rooms: string[];
    isNew: boolean;
  };
  equipmentData: {
    roomId: string;
    roomIndex: number;
    id: string;
    name: string;
    category: string;
    quantity: number;
    manufacturer: string;
    url: string;
    price: number | "";
    description: string;
    isNew: boolean;
  };
};
export type EditorSection = keyof EditorValues;
export type EditorDraft = {
  [K in EditorSection]: { section: K; value: EditorValues[K] };
}[EditorSection];

const editorSteps: Record<EditorSection, number> = {
  constructionData: 6,
  equipmentData: 7,
  engineeringData: 8,
};

export function editorDraftStep(editor: EditorDraft | null): number | null {
  return editor ? editorSteps[editor.section] : null;
}

/** Applying an editor is one state transition, not two independent writes. */
export function applyEditorToDraft<K extends EditorSection>(
  state: { editorDraft: EditorDraft | null; drafts: BriefDrafts },
  section: K,
  values: BriefDraftValues[K],
) {
  if (state.editorDraft?.section !== section) {
    throw new Error("Редактор не соответствует разделу");
  }
  return {
    editorDraft: null,
    drafts: { ...state.drafts, [section]: values },
  };
}
