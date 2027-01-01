"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BriefFileError,
  createBriefFile,
  MAX_BRIEF_FILE_BYTES,
  parseBriefFile,
  type BriefFileData,
} from "@/lib/brief-file";
import { BriefStorageError, commitBriefFile } from "@/lib/brief-file-storage";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";

function downloadBrief() {
  if (!window.confirm("Файл может содержать контактные данные, сведения о жильцах и незавершённые ответы. Храните его в безопасном месте и передавайте только тем, кому доверяете. Сохранить файл?")) return;
  // Export the live snapshot even if a localStorage write has failed.
  const json = createBriefFile(useBriefStore.getState());
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `21-11_${new Date().toISOString().slice(0, 10)}.brief.json`;
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function errorMessage(error: unknown) {
  if (error instanceof BriefFileError || error instanceof BriefStorageError) return error.message;
  return "Не удалось обработать файл Brief. Проверьте настройки браузера и повторите попытку.";
}

export function BriefExportButton({ disabled = false }: { disabled?: boolean }) {
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 h-auto w-full min-w-0 whitespace-normal py-2"
        disabled={disabled}
        onClick={() => {
          setError(null);
          try {
            downloadBrief();
          } catch (err) {
            setError(errorMessage(err));
          }
        }}
      >
        <Download aria-hidden="true" strokeWidth={1.75} className="size-4" />
        Сохранить черновик
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

interface BriefFileActionsProps {
  onImported: (data: BriefFileData) => void;
  onRecoveryRequired: (previousSnapshot: string | null) => void;
  onImportError?: () => void;
  onBusyChange?: (busy: boolean) => void;
  showExport?: boolean;
  disabled?: boolean;
}

export function BriefFileActions({ onImported, onRecoveryRequired, onImportError, onBusyChange, showExport = true, disabled = false }: BriefFileActionsProps) {
  const input = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const storageError = useBriefWriteStatus((state) => state.status === "error");

  const openFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || inFlight.current || disabled) return;
    inFlight.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    try {
      if (file.size > MAX_BRIEF_FILE_BYTES) throw new BriefFileError("Размер файла Brief превышает 2 МБ.");
      const parsed = parseBriefFile(await file.text());
      // Recheck the latest state after asynchronous file reading.
      if (useBriefWriteStatus.getState().status === "error") {
        throw new BriefStorageError("Сначала сохраните текущие изменения или скачайте резервную копию черновика.");
      }
      if (useBriefStore.getState().editorDraft) {
        throw new BriefFileError("Сначала завершите открытый редактор или сохраните его черновик.");
      }
      if (!window.confirm("Открыть выбранный файл? Он полностью заменит текущее ТЗ на этом устройстве. Если нужно сохранить прежнее ТЗ, нажмите «Отмена» и сначала скачайте черновик.")) return;
      await commitBriefFile(parsed, window.localStorage, async () => {
        await useBriefStore.persist.rehydrate();
        if (!useBriefStore.persist.hasHydrated()) throw new Error("Hydration failed");
      });
      useBriefWriteStatus.setState({ status: "saved" });
      onImported(parsed.data);
    } catch (err) {
      setError(errorMessage(err));
      onImportError?.();
      if (err instanceof BriefStorageError && err.recoveryRequired) onRecoveryRequired(err.previousSnapshot);
    } finally {
      inFlight.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  };

  return (
    <section aria-label="Файлы технического задания" className="mb-4 space-y-2">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] items-start gap-2">
        {showExport && <BriefExportButton disabled={busy || disabled} />}
        <Button
          type="button"
          variant="outline"
          className="min-h-11 h-auto w-full min-w-0 whitespace-normal py-2"
          disabled={busy || disabled || storageError}
          onClick={() => input.current?.click()}
        >
          <Upload aria-hidden="true" strokeWidth={1.75} className="size-4" />
          {busy ? "Проверяем файл…" : "Открыть черновик"}
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={openFile}
        disabled={busy || disabled || storageError}
        aria-label="Выбрать файл Brief"
      />
      <p className="text-xs text-muted-foreground">
        Файл .brief.json позволяет продолжить заполнение на другом устройстве.
        Он не отправляется на сервер.
      </p>
      {storageError && (
        <p className="text-xs text-muted-foreground">
          Открытие другого файла недоступно до успешного сохранения текущего ТЗ.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
