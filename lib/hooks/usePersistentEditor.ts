"use client";

import type { UseFormReturn } from "react-hook-form";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import type { BriefDraftValues } from "@/lib/store/drafts";
import type { EditorDraft, EditorSection, EditorValues } from "@/lib/store/editor-drafts";

export function usePersistentEditor<K extends EditorSection>(section: K) {
  const editor = useBriefStore((state) => state.editorDraft);
  const editing = editor?.section === section ? editor.value as EditorValues[K] : null;

  const setEditing = (value: EditorValues[K] | null) => {
    try {
      useBriefStore.getState().setEditorDraft(value ? { section, value } as EditorDraft : null);
    } catch {
      useBriefWriteStatus.setState({ status: "error" });
    }
  };

  return [editing, setEditing] as const;
}

/** Persist the updated section and clear the editor in the same store update. */
export function applyEditorToForm<K extends EditorSection>(
  section: K,
  form: UseFormReturn<BriefDraftValues[K]>,
  values: BriefDraftValues[K],
) {
  try {
    useBriefStore.getState().applyEditorDraft(section, values);
  } catch {
    useBriefWriteStatus.setState({ status: "error" });
  }
  // Zustand updates memory before attempting storage. Keep RHF in sync even
  // if the disk write failed; retrySave will persist the whole current state.
  if (useBriefStore.getState().editorDraft === null) form.reset(values);
}
