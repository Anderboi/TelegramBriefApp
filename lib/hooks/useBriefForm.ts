"use client";

import { useEffect, useState } from "react";
import { useForm, type DefaultValues, type UseFormProps } from "react-hook-form";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import type { BriefDraftValues, BriefSection } from "@/lib/store/drafts";

/** Restore the complete raw snapshot before RHF mounts, including invalid fields. */
export function useBriefForm<K extends BriefSection>(
  section: K,
  options: UseFormProps<BriefDraftValues[K]>,
) {
  const [draft] = useState(() => useBriefStore.getState().drafts[section]);
  const form = useForm<BriefDraftValues[K]>({
    ...options,
    defaultValues: (draft as DefaultValues<BriefDraftValues[K]> | undefined) ?? options.defaultValues,
  });

  useEffect(() => {
    let previous = JSON.stringify(form.getValues());
    // No debounce: the last input must survive immediate navigation/reload.
    return form.subscribe({
      formState: { values: true },
      callback: () => {
        try {
          const serialized = JSON.stringify(form.getValues());
          if (serialized === previous) return;
          useBriefStore.getState().setDraft(section, JSON.parse(serialized) as BriefDraftValues[K]);
          previous = serialized;
        } catch {
          // Keep the current form usable. The global status warns of failed writes.
          useBriefWriteStatus.setState({ status: "error" });
        }
      },
    });
  }, [form, section]);

  return form;
}
