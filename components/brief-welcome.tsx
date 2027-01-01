"use client";

import { useRef, useState } from "react";
import { ArrowRight, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BriefFileActions } from "@/components/brief-file-actions";
import { emptyBriefData, hasBriefContent } from "@/lib/brief-entry";
import { createBriefFile, parseBriefFile, type BriefFileData } from "@/lib/brief-file";
import { BriefStorageError, commitBriefFile } from "@/lib/brief-file-storage";
import { getInitialBriefStep, getNavigationState, TOTAL_STEPS } from "@/lib/brief-navigation";
import { briefStepTitle, welcomeRequestedStep, welcomeActionLabel } from "@/lib/brief-step-labels";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";

interface BriefWelcomeProps {
  onStart: (step: number) => void;
  onImported: (data: BriefFileData) => void;
  onRecoveryRequired: (previousSnapshot: string | null) => void;
}

const benefits = ["Без регистрации", "В своём темпе", "Готовое ТЗ в PDF"];

export function BriefWelcome({ onStart, onImported, onRecoveryRequired }: BriefWelcomeProps) {
  const store = useBriefStore();
  const writeStatus = useBriefWriteStatus((state) => state.status);
  const [importBusy, setImportBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const resetInFlight = useRef(false);
  const hasContent = hasBriefContent(store);
  const navigation = getNavigationState(store);
  const resumeStep = getInitialBriefStep(store, null, welcomeRequestedStep(navigation.canExport, hasContent, store.lastStep));
  const storageError = writeStatus === "error";
  const busy = importBusy || resetting;

  const start = () => {
    if (busy || useBriefWriteStatus.getState().status === "error") return;
    const current = useBriefStore.getState();
    onStart(getInitialBriefStep(current, null, welcomeRequestedStep(getNavigationState(current).canExport, hasBriefContent(current), current.lastStep)));
  };

  // Reset only from the landing screen, where no RHF form/editor is mounted.
  // Use the same write-first transaction as file import, not the old
  // memory-first resetBrief action. An unsuccessful write retains the old draft.
  const reset = async () => {
    if (busy || resetInFlight.current || storageError || !hasContent) return;
    if (!window.confirm("Удалить всё ТЗ и незавершённые ответы на этом устройстве? Это действие нельзя отменить без сохранённого файла.")) return;
    resetInFlight.current = true;
    setResetting(true);
    setResetError(null);
    try {
      const empty = parseBriefFile(createBriefFile(emptyBriefData()));
      await commitBriefFile(empty, window.localStorage, async () => {
        await useBriefStore.persist.rehydrate();
        if (!useBriefStore.persist.hasHydrated()) throw new Error("Hydration failed");
      });
      useBriefWriteStatus.setState({ status: "saved" });
    } catch (error) {
      setResetError(error instanceof BriefStorageError ? error.message : "Не удалось удалить черновик. Повторите попытку.");
      if (error instanceof BriefStorageError && error.recoveryRequired) onRecoveryRequired(error.previousSnapshot);
    } finally {
      resetInFlight.current = false;
      setResetting(false);
    }
  };

  return (
    <div className="w-full min-w-0">
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-border pb-4">
        <span className="text-lg font-medium tracking-tight sm:text-xl">21·11 / Brief</span>
        <span className="hidden text-xs text-muted-foreground sm:block">Продуманная повседневность</span>
      </header>
      <section aria-labelledby="welcome-title" className="grid gap-5 py-5 sm:gap-8 sm:py-12 lg:grid-cols-[minmax(0,21fr)_minmax(0,11fr)] lg:gap-8 lg:py-16">
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <p className="font-mono text-xs tracking-wide text-muted-foreground">ТЕХНИЧЕСКОЕ ЗАДАНИЕ</p>
          <h1 id="welcome-title" className="text-[32px] leading-[1.2] font-medium tracking-tight sm:text-[40px] lg:text-[48px] lg:leading-[1.08] lg:font-light">
            Хороший интерьер начинается с правильных вопросов.
          </h1>
          <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
            Сформулируйте свои пожелания, разберитесь в возможных решениях и подготовьте техническое задание для дизайнера.
          </p>
          <ol className="flex flex-wrap gap-x-3 gap-y-1 border-y border-border py-2 sm:grid sm:grid-cols-3 sm:gap-0 sm:py-0" aria-label="Преимущества Brief">
            {benefits.map((benefit, index) => (
              <li key={benefit} className="flex items-center gap-2 sm:flex-col sm:items-start sm:gap-3 sm:py-3 sm:pr-3">
                <span className="hidden font-mono text-xs text-muted-foreground sm:inline">{String(index + 1).padStart(2, "0")}</span>
                <span className="text-xs text-muted-foreground sm:text-sm sm:font-medium sm:text-foreground">{benefit}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0 self-start space-y-4 rounded-lg border border-border bg-card p-4 sm:p-6">
          <h2 className="text-xl font-medium leading-[1.3]">{hasContent ? "Ваше техническое задание" : "Начните с первого вопроса"}</h2>
          {hasContent && (
            <div className="space-y-2 border-b border-border pb-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm text-muted-foreground">Подтверждено: {navigation.completedCount} из {TOTAL_STEPS}</p>
                <span className="font-mono text-sm tabular-nums">{navigation.progress}%</span>
              </div>
              <div role="progressbar" aria-label="Подтверждённые разделы" aria-valuemin={0} aria-valuemax={TOTAL_STEPS} aria-valuenow={navigation.completedCount} className="h-1 bg-muted">
                <div className="h-full bg-primary" style={{ width: `${navigation.completedCount / TOTAL_STEPS * 100}%` }} />
              </div>
              {navigation.editorStep !== null ? <p className="text-xs text-muted-foreground">При продолжении откроется незавершённая карточка: {briefStepTitle(resumeStep)}.</p> : !navigation.canExport ? <p className="text-sm text-muted-foreground">Продолжите раздел «{briefStepTitle(resumeStep)}».</p> : <p className="text-sm text-muted-foreground">ТЗ можно проверить, скачать или отредактировать.</p>}
            </div>
          )}
          {storageError && (
            <div role="alert" className="space-y-2 rounded-sm bg-error-surface p-3 text-sm text-error-foreground">
              <p>Не удалось сохранить изменения. Не закрывайте страницу.</p>
              <Button type="button" variant="outline" className="w-full" onClick={() => {
                try { useBriefStore.getState().retrySave(); } catch { useBriefWriteStatus.setState({ status: "error" }); }
              }}>Повторить сохранение</Button>
            </div>
          )}
          <Button type="button" size="lg" className="h-auto min-h-12 w-full justify-between gap-2 whitespace-normal px-3 py-2 text-left sm:px-5" disabled={busy || storageError} onClick={start}>
            <span className="min-w-0">{welcomeActionLabel(navigation.canExport, hasContent)}</span>
            <ArrowRight className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <BriefFileActions onImported={onImported} onRecoveryRequired={onRecoveryRequired} onBusyChange={setImportBusy} showExport={hasContent || storageError} disabled={resetting} />
          {hasContent && (
            <div className="border-t border-border pt-3">
              <Button type="button" variant="ghost" className="min-h-11 w-full text-error-foreground hover:text-error-foreground" disabled={busy || storageError} onClick={reset}>
                {resetting ? "Удаляем черновик…" : "Удалить черновик"}
              </Button>
            </div>
          )}
          {resetError && <p role="alert" className="text-sm text-error-foreground">{resetError}</p>}
        </div>
      </section>
      <footer className="flex items-start gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <HardDrive className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <p>Ваши ответы сохраняются на этом устройстве. Для переноса между устройствами используйте файл черновика.</p>
      </footer>
    </div>
  );
}
