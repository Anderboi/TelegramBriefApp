"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import CommonInfoBlock from "./brief-steps/commoninfo-block";
import ResidentsBlock from "./brief-steps/residents-block";
import PremisesBlock from "./brief-steps/premises-block";
import InteriorBlock from "./brief-steps/interior-block";
import DemolitionBlock from "./brief-steps/demolition-block";
import ConstructionInfoBlock from "./brief-steps/constructioninfo-block";
import EquipmentBlock from "./brief-steps/equipment-block";
import EngineeringBlock from "./brief-steps/engineering-block";
import { BriefPDFExport } from "@/components/brief-pdf-export";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Button } from "@/components/ui/button";
import { BriefHeader } from "@/components/brief-header";
import { BriefWelcome } from "@/components/brief-welcome";
import { BriefContextPanel } from "@/components/brief-context-panel";
import { BriefSectionRecap } from "@/components/brief-section-recap";
import { BriefReview } from "@/components/brief-review";
import { BriefStepActionsContext } from "@/components/brief-step-actions";
import { briefSubmitLabel } from "@/lib/brief-step-labels";
import { reviewNextStep } from "@/lib/brief-review";
import { buildSectionRecap, type SectionRecap } from "@/lib/brief-section-recap";
import type { BriefFileData } from "@/lib/brief-file";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import {
  getInitialBriefStep,
  getNavigationState,
  parseBriefStep,
  resolveBriefStep,
  resolveBriefTransition,
  SUMMARY_STEP,
} from "@/lib/brief-navigation";

// Mount the interactive workspace only in the browser, after local hydration.
const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(emptySubscribe, () => true, () => false);

function BackupRecovery({ rollbackFailed = false, previousSnapshot = null }: {
  rollbackFailed?: boolean;
  previousSnapshot?: string | null;
}) {
  const downloadBackup = (snapshot: string | null = null) => {
    try {
      // A captured snapshot is independent of the browser storage permissions.
      const raw = snapshot ?? window.localStorage.getItem("brief-storage");
      if (raw === null) {
        window.alert("Резервная копия не найдена.");
        return;
      }
      const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = snapshot !== null ? "brief-storage-before-replacement.json" : "brief-storage-backup.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      window.alert("Не удалось прочитать локальное хранилище. Проверьте настройки браузера.");
    }
  };

  return (
    <div role="alert" className="space-y-4 py-8">
      <h2 className="text-xl font-semibold">Не удалось загрузить черновик</h2>
      <p>{rollbackFailed
        ? "Не удалось восстановить прежнее ТЗ после ошибки импорта. Редактирование остановлено. Сохраните доступную резервную копию, если она есть, прежде чем обновлять страницу."
        : "Чтобы не потерять ответы, редактирование остановлено. Попробуйте обновить страницу или сохраните резервную копию, если она доступна."}</p>
      <p className="text-sm text-muted-foreground">Копия может содержать личные данные. Храните её в безопасном месте.</p>
      {previousSnapshot !== null ? (
        <div className="space-y-3">
          <p>Исходная запись сохранена в памяти этой страницы. Скачайте её до обновления или закрытия страницы.</p>
          <Button type="button" onClick={() => downloadBackup(previousSnapshot)}>Скачать копию прежнего ТЗ</Button>
          <Button type="button" variant="outline" onClick={() => downloadBackup()}>Скачать текущую запись хранилища</Button>
        </div>
      ) : <Button type="button" onClick={() => downloadBackup()}>Сохранить резервную копию</Button>}
      <p className="text-xs text-muted-foreground">Это техническая резервная копия хранилища, а не переносимый файл .brief.json.</p>
    </div>
  );
}

function BriefWorkspace({ initialStep, onImported, onRecoveryRequired, onHome }: {
  initialStep: number | null;
  onImported: (data: BriefFileData) => void;
  onRecoveryRequired: (previousSnapshot: string | null) => void;
  onHome: () => void;
}) {
  const store = useBriefStore();
  const writeStatus = useBriefWriteStatus((state) => state.status);
  const [requestedStep, setRequestedStep] = useState(() => {
    const state = useBriefStore.getState();
    if (initialStep !== null) return resolveBriefStep(initialStep, state);
    const urlStep = parseBriefStep(new URLSearchParams(window.location.search).get("step"));
    return getInitialBriefStep(state, urlStep, state.lastStep);
  });

  const stepContentRef = useRef<HTMLDivElement>(null);
  const [recap, setRecap] = useState<SectionRecap | null>(null);
  const [returnToReview, setReturnToReview] = useState(false);
  const navigation = getNavigationState(store);
  const step = resolveBriefStep(requestedStep, store);
  const storageError = writeStatus === "error";

  // Reflect the *resolved* step, never an inaccessible requested step.
  // Native history keeps navigation offline and preserves other URL parameters.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("step") !== String(step)) {
      url.searchParams.set("step", String(step));
      window.history.replaceState(window.history.state, "", url);
    }
  }, [step]);

  useEffect(() => {
    if (storageError) return;
    const state = useBriefStore.getState();
    if (state.lastStep === step) return;
    try {
      state.setLastStep(step);
    } catch {
      useBriefWriteStatus.setState({ status: "error" });
    }
  }, [step, storageError]);

  // Move focus only after a section is mounted. A restored modal editor
  // owns its own focus; do not take focus away from it.
  useEffect(() => {
    if (useBriefStore.getState().editorDraft) return;
    const content = stepContentRef.current;
    if (!content) return;
    const heading = content.querySelector<HTMLElement>('h2[tabindex="-1"]');
    window.scrollTo(0, 0);
    (heading ?? content).focus();
  }, [step]);

  const goToStep = (target: number, fromConfirmation = false) => {
    // Form submit updates Zustand synchronously before calling onNext.
    // Read fresh state rather than the previous render's navigation result.
    if (useBriefWriteStatus.getState().status === "error") return;
    const state = useBriefStore.getState();
    const next = resolveBriefTransition(step, target, state);
    if (next === null) return;
    setReturnToReview(false);
    setRecap(fromConfirmation ? buildSectionRecap(state, step, next) : null);
    setRequestedStep(next);
  };

  const openReviewSection = (target: number) => {
    if (useBriefWriteStatus.getState().status === "error") return;
    const current = useBriefStore.getState();
    if (!getNavigationState(current).canExport || resolveBriefStep(target, current) !== target) return;
    goToStep(target);
    setReturnToReview(true);
  };
  const handleNext = () => {
    const target = reviewNextStep(step, returnToReview, getNavigationState(useBriefStore.getState()).canExport);
    goToStep(target, !returnToReview);
  };
  const handleBack = () => goToStep(step - 1);

  const retrySave = () => {
    try {
      useBriefStore.getState().retrySave();
    } catch {
      useBriefWriteStatus.setState({ status: "error" });
    }
  };

  // Explicit checks also narrow nullable store fields for PDFDocument's props.
  const summaryExport =
    step === SUMMARY_STEP && navigation.canExport && !storageError &&
    store.commonData && store.residentsData && store.premisesData &&
    store.interiorData && store.demolitionData && store.constructionData && store.equipmentData &&
    store.engineeringData ? (
      <BriefPDFExport
        commonData={store.commonData}
        residentsData={store.residentsData}
        premisesData={store.premisesData}
        interiorData={store.interiorData}
        demolitionData={store.demolitionData}
        constructionData={store.constructionData}
        equipmentData={store.equipmentData}
        engineeringData={store.engineeringData}
      />
    ) : null;

  return (
    <div className="w-full min-w-0">
      <BriefHeader
        writeStatus={writeStatus}
        onImported={onImported}
        onRecoveryRequired={onRecoveryRequired}
        onHome={onHome}
        canGoHome={!storageError && navigation.editorStep === null}
      />
      <ProgressBar
        step={step}
        navigation={navigation}
        disabled={storageError}
        onStepClick={goToStep}
      />
      {storageError && (
        <div role="alert" className="mb-6 space-y-3 rounded-lg border border-error-foreground bg-error-surface p-4 text-sm text-error-foreground">
          <p>Не удалось сохранить данные на устройстве. Не закрывайте страницу до успешного сохранения.</p>
          <Button type="button" variant="outline" size="sm" onClick={retrySave}>
            Повторить сохранение
          </Button>
        </div>
      )}

      {!storageError && navigation.editorStep === null && recap?.nextStep === step && (
        <BriefSectionRecap recap={recap} onDismiss={() => setRecap(null)} />
      )}

      {returnToReview && step !== SUMMARY_STEP && !storageError && (
        <p className="mb-3 text-sm text-muted-foreground">После подтверждения ответов вы вернётесь к проверке ТЗ.</p>
      )}

      {step !== SUMMARY_STEP && (
        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,21fr)_minmax(0,11fr)] xl:gap-6">
          <BriefContextPanel key={step} state={store} step={step} />
          <div ref={stepContentRef} tabIndex={-1} className="min-w-0 xl:col-start-1 xl:row-start-1">
            <BriefStepActionsContext.Provider value={{ submitText: briefSubmitLabel(step, returnToReview, navigation.firstIncomplete) }}>
            {step === 1 && <CommonInfoBlock onNext={handleNext} />}
            {step === 2 && <ResidentsBlock onNext={handleNext} onBack={handleBack} />}
            {step === 3 && <PremisesBlock onNext={handleNext} onBack={handleBack} />}
            {step === 4 && <InteriorBlock onNext={handleNext} onBack={handleBack} />}
            {step === 5 && <DemolitionBlock onNext={handleNext} onBack={handleBack} />}
            {step === 6 && <ConstructionInfoBlock onNext={handleNext} onBack={handleBack} />}
            {step === 7 && <EquipmentBlock onNext={handleNext} onBack={handleBack} />}
            {step === 8 && <EngineeringBlock onNext={handleNext} onBack={handleBack} />}
            </BriefStepActionsContext.Provider>
          </div>
        </div>
      )}

      {step === SUMMARY_STEP && summaryExport && store.commonData && (
        <div ref={stepContentRef} tabIndex={-1} className="mx-auto w-full max-w-[896px] space-y-5 pb-6">
          <BriefReview state={store} onEdit={openReviewSection} />
          {summaryExport}
        </div>
      )}
    </div>
  );
}

// This component mounts only after client hydration. A plain URL shows the
// welcome screen; a valid deep link restores the existing guarded workspace.
function BriefEntry({ onRecoveryRequired }: { onRecoveryRequired: (previousSnapshot: string | null) => void }) {
  const [workspace, setWorkspace] = useState<{ revision: number; step: number | null }>(() => ({
    revision: 0,
    step: parseBriefStep(new URLSearchParams(window.location.search).get("step")),
  }));
  const openWorkspace = (step: number) => {
    setWorkspace((previous) => ({ revision: previous.revision + 1, step }));
    window.scrollTo(0, 0);
  };
  const onImported = (data: BriefFileData) => {
    openWorkspace(getInitialBriefStep(data, null, data.lastStep));
  };
  const goHome = () => {
    if (useBriefWriteStatus.getState().status === "error" || useBriefStore.getState().editorDraft) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("step");
    window.history.replaceState(window.history.state, "", url);
    setWorkspace((previous) => ({ revision: previous.revision + 1, step: null }));
    window.scrollTo(0, 0);
  };

  if (workspace.step === null) return (
    <div className="mx-auto w-full max-w-[896px]">
      <BriefWelcome onStart={openWorkspace} onImported={onImported} onRecoveryRequired={onRecoveryRequired} />
    </div>
  );
  return <BriefWorkspace
    key={workspace.revision}
    initialStep={workspace.step}
    onImported={onImported}
    onRecoveryRequired={onRecoveryRequired}
    onHome={goHome}
  />;
}

export default function BriefMain() {
  const isClient = useIsClient();
  const [recovery, setRecovery] = useState<{ previousSnapshot: string | null } | null>(null);
  if (!isClient) return null;
  // Keep the captured backup above the hydration guard and workspace remounts.
  if (recovery) return <BackupRecovery rollbackFailed previousSnapshot={recovery.previousSnapshot} />;
  // Do not mount anything that can persist a new draft if migration failed.
  if (!useBriefStore.persist?.hasHydrated()) return <BackupRecovery />;
  return <BriefEntry onRecoveryRequired={(previousSnapshot) => setRecovery({ previousSnapshot })} />;
}
