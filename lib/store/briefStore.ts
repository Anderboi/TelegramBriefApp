import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import {
  CommonFormValues,
  ResidentsFormValues,
  PremisesFormValues,
  DemolitionType,
  ConstructionFormValues,
  EquipmentBlockFormValues,
  EngineeringSystemsType,
} from "@/lib/schemas";
import type { InteriorFormValues } from "../brief-interior";
import { BRIEF_STORAGE_VERSION, migrateBriefState } from "./migrations";
import { assertStorageEnvelope } from "./storage-envelope";
import { validateLocalSnapshot } from "../brief-file";
import { reconcileRoomLinks, syncEquipmentRooms } from "@/lib/room-links";

import {
  reconcileDependentDrafts,
  withoutDraft,
  type BriefDrafts,
  type BriefDraftValues,
  type BriefSection,
} from "./drafts";

import {
  applyEditorToDraft,
  type EditorDraft,
  type EditorSection,
} from "./editor-drafts";

// Volatile status; never saved to localStorage or mixed with confirmed answers.
export const useBriefWriteStatus = create<{
  status: "idle" | "saved" | "error";
}>(() => ({ status: "idle" }));

interface BriefState {
  editorDraft: EditorDraft | null;
  setEditorDraft: (editor: EditorDraft | null) => void;
  applyEditorDraft: <K extends EditorSection>(
    section: K,
    values: BriefDraftValues[K],
  ) => void;
  drafts: BriefDrafts;
  retrySave: () => void;
  setDraft: <K extends BriefSection>(
    section: K,
    value: BriefDraftValues[K],
  ) => void;

  // Данные формы
  commonData: CommonFormValues | null;
  residentsData: ResidentsFormValues | null;
  premisesData: PremisesFormValues | null;
  interiorData: InteriorFormValues | null;
  demolitionData: DemolitionType | null;
  constructionData: ConstructionFormValues | null;
  equipmentData: EquipmentBlockFormValues | null;
  engineeringData: EngineeringSystemsType | null;

  // Методы для обновления данных
  setCommonData: (data: CommonFormValues) => void;
  setResidentsData: (data: ResidentsFormValues) => void;
  setPremisesData: (data: PremisesFormValues) => void;
  setInteriorData: (data: InteriorFormValues) => void;
  setDemolitionData: (data: DemolitionType) => void;
  setConstructionData: (data: ConstructionFormValues) => void;
  setEquipmentData: (data: EquipmentBlockFormValues) => void;
  setEngineeringData: (data: EngineeringSystemsType) => void;

  resetBrief: () => void;
  lastStep: number | null;
  setLastStep: (step: number) => void;
}

export const useBriefStore = create<BriefState>()(
  persist(
    (set) => ({
      drafts: {},
      editorDraft: null,
      setEditorDraft: (editorDraft) => set({ editorDraft }),
      applyEditorDraft: (section, values) =>
        set((state) => applyEditorToDraft(state, section, values)),
      retrySave: () => set((state) => ({ drafts: state.drafts })),
      setDraft: (section, value) =>
        set((state) => ({ drafts: { ...state.drafts, [section]: value } })),
      // Инициализация состояния из localStorage
      commonData: null,
      residentsData: null,
      premisesData: null,
      interiorData: null,
      demolitionData: null,
      constructionData: null,
      equipmentData: null,
      engineeringData: null,

      // Методы для обновления данных
      setCommonData: (data) =>
        set((state) => ({
          commonData: data,
          drafts: withoutDraft(state.drafts, "commonData"),
        })),
      setResidentsData: (data) =>
        set((state) => ({
          residentsData: data,
          drafts: withoutDraft(state.drafts, "residentsData"),
        })),
      setPremisesData: (data) =>
        set((state) => {
          if (state.editorDraft)
            throw new Error("Сначала завершите открытый редактор");
          return {
            ...reconcileRoomLinks(state, data),
            drafts: reconcileDependentDrafts(
              state.drafts,
              state.premisesData,
              data,
            ),
          };
        }),
      setInteriorData: (data) =>
        set((state) => ({
          interiorData: data,
          drafts: withoutDraft(state.drafts, "interiorData"),
        })),
      setDemolitionData: (data) =>
        set((state) => ({
          demolitionData: data,
          drafts: withoutDraft(state.drafts, "demolitionData"),
        })),
      setConstructionData: (data) =>
        set((state) => {
          if (state.editorDraft)
            throw new Error("Сначала завершите открытый редактор");
          return {
            constructionData: data,
            drafts: withoutDraft(state.drafts, "constructionData"),
          };
        }),
      setEquipmentData: (data) =>
        set((state) => {
          if (state.editorDraft)
            throw new Error("Сначала завершите открытый редактор");
          return {
            equipmentData: syncEquipmentRooms(
              data,
              state.premisesData?.rooms ?? [],
            ),
            drafts: withoutDraft(state.drafts, "equipmentData"),
          };
        }),
      setEngineeringData: (data) =>
        set((state) => {
          if (state.editorDraft)
            throw new Error("Сначала завершите открытый редактор");
          return {
            engineeringData: data,
            drafts: withoutDraft(state.drafts, "engineeringData"),
          };
        }),
      lastStep: null,

      setLastStep: (step) => {
        if (!Number.isInteger(step) || step < 1 || step > 9) {
          return;
        }

        set({ lastStep: step });
      },

      resetBrief: () =>
        set({
          drafts: {},
          editorDraft: null,
          commonData: null,
          residentsData: null,
          premisesData: null,
          interiorData: null,
          demolitionData: null,
          constructionData: null,
          equipmentData: null,
          engineeringData: null,
          lastStep: null,
        }),
    }),
    {
      name: "brief-storage",
      storage: createJSONStorage(() => {
        // Access may throw on the server or if the browser denies storage.
        const storage = window.localStorage;
        return {
          getItem: (name) => {
          const raw = storage.getItem(name);
          if (raw !== null) assertStorageEnvelope(raw, BRIEF_STORAGE_VERSION);
          return raw;
        },
          setItem: (name, value) => {
            try {
              storage.setItem(name, value);
              useBriefWriteStatus.setState({ status: "saved" });
            } catch (error) {
              useBriefWriteStatus.setState({ status: "error" });
              throw error;
            }
          },
          removeItem: (name) => storage.removeItem(name),
        };
      }),
      version: BRIEF_STORAGE_VERSION,
      // merge also runs for current-version data (where migrate is skipped).
      // A failed check keeps hasHydrated false; the recovery screen preserves raw storage.
      merge: (persisted, current) => persisted === undefined
        ? current
        : { ...current, ...validateLocalSnapshot(persisted) },
      migrate: (persistedState, version) =>
        migrateBriefState(persistedState, version) as BriefState,
    },
  ),
);
