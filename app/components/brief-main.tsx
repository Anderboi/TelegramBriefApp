"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import confetti from "canvas-confetti";
import CommonInfoBlock from "./brief-steps/commoninfo-block";
import { PDFDownloadLink, PDFViewer, StyleSheet } from "@react-pdf/renderer";
import PDFDocument from "./PDFDocument";
import ResidentsBlock from "./brief-steps/residents-block";
import PremisesBlock from "./brief-steps/premises-block";
import DemolitionBlock from "./brief-steps/demolition-block";
import ConstructionInfoBlock from "./brief-steps/constructioninfo-block";
import EquipmentBlock from "./brief-steps/equipment-block";
import EngineeringBlock from './brief-steps/engineering-block';
import { ProgressBar } from "@/components/ui/progress-bar";
import { Button } from "@/components/ui/button";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import { firstDraftStep } from "@/lib/store/drafts";
import { editorDraftStep } from "@/lib/store/editor-drafts";
import { CheckCircle2 } from 'lucide-react';

const TOTAL_STEPS = 7;

// Читаем шаг из URL только в браузере (deep-link вида /?step=5).
// Дальше шаг живёт в состоянии: смена ?step= через history.replaceState
// не вызывает RSC-запрос к серверу, поэтому навигация работает офлайн.
const readStepFromUrl = (): number | null => {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("step");
  const parsed = raw ? parseInt(raw, 10) : NaN;
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > TOTAL_STEPS + 1) {
    return null;
  }
  return parsed;
};

// Подписка-заглушка: нужна только для того, чтобы отличить серверный рендер
// (и первую гидратацию) от клиента. В отличие от useEffect + setState
// не вызывает каскадных рендеров и не ломает правило react-hooks.
const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

const BriefMain: React.FC = () => {
  // deep-link читаем в инициализаторе: во время гидратации компонент
  // возвращает null (см. isHydrated), поэтому рассинхрона разметки нет.
  const [requestedStep, setStep] = useState(() =>
    editorDraftStep(useBriefStore.getState().editorDraft) ?? readStepFromUrl() ?? 1,
  );
  const isHydrated = useIsClient();
  const store = useBriefStore();
  const writeStatus = useBriefWriteStatus((state) => state.status);
  const editorStep = editorDraftStep(store.editorDraft);
  const step = editorStep ?? requestedStep;
  const draftStep = editorStep ?? firstDraftStep(store.drafts);

  useEffect(() => {
    if (isHydrated && editorStep !== null) {
      const url = new URL(window.location.href);
      url.searchParams.set("step", String(editorStep));
      window.history.replaceState(null, "", url);
    }
  }, [isHydrated, editorStep]);

  useEffect(() => {
    if (step > 7 && isHydrated) {
      const duration = 3 * 1000; // Анимация длится 3 секунды
      const animationEnd = Date.now() + duration;
      const defaults = {
        startVelocity: 30,
        spread: 360,
        ticks: 60,
        zIndex: 100,
      };

      const randomInRange = (min: number, max: number) =>
        Math.random() * (max - min) + min;

      const interval: NodeJS.Timeout = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        // Запускаем конфетти с двух сторон экрана (имитация хлопушек)
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
        });
      }, 250);

      // Очистка интервала при размонтировании (если пользователь быстро уйдет со страницы)
      return () => clearInterval(interval);
    }
  }, [step, isHydrated]);

  const goToStep = (nextStep: number) => {
    nextStep = editorDraftStep(useBriefStore.getState().editorDraft) ?? nextStep;
    setStep(nextStep);
    // replaceState, а НЕ router.push: URL обновляется без RSC-запроса к серверу.
    // С router.push офлайн каждый переход превращался в MPA-перезагрузку
    // документа с новым query, которого нет в кэше → ошибка «нет подключения».
    if (typeof window !== "undefined") {
      const url = nextStep > 1 ? `?step=${nextStep}` : window.location.pathname;
      window.history.replaceState(null, "", url);
    }
  };

  const handleNext = () => {
    goToStep(step + 1);
  };

  const handleBack = () => {
    goToStep(step - 1);
  };

  const handleReset = () => {
    if (!window.confirm("Удалить всё ТЗ и незавершённые ответы на этом устройстве?")) return;
    try {
      store.resetBrief();
      goToStep(1);
    } catch {
      useBriefWriteStatus.setState({ status: "error" });
    }
  };

  // Пока хранилище не загрузилось из localStorage (на клиенте), не рендерим форму,
  // чтобы избежать ошибок гидратации Next.js
  if (!isHydrated) {
    return null; // или лоадер <div className="spinner">Загрузка...</div>
  }

  // If a legacy draft failed migration, do not mount editable forms:
  // the next write could otherwise replace the original stored answers.
  if (!useBriefStore.persist?.hasHydrated()) {
    const downloadBackup = () => {
      try {
        const raw = window.localStorage.getItem("brief-storage");
        if (!raw) return;
        const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "brief-storage-backup.json";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch {
        window.alert("Не удалось прочитать локальное хранилище. Проверьте настройки браузера.");
      }
    };

    return (
      <div role="alert" className="space-y-4 py-8">
        <h2 className="text-xl font-semibold">Не удалось загрузить черновик</h2>
        <p>Чтобы не потерять ответы, редактирование остановлено. Попробуйте обновить страницу или сохраните резервную копию, если она доступна.</p>
        <p className="text-sm text-muted-foreground">Копия может содержать личные данные. Храните её в безопасном месте.</p>
        <Button type="button" onClick={downloadBackup}>Сохранить резервную копию</Button>
      </div>
    );
  }

  const styles = StyleSheet.create({
    downloadButton: {
      backgroundColor: "tomato",
      width: "100%",
      textAlign: "center",
      color: "white",
      paddingLeft: 24,
      paddingRight: 24,
      paddingTop: 12,
      paddingBottom: 12,
      borderRadius: 50,
      fontWeight: "bold",
      alignSelf: "center",
    },
  });

  return (
    <>
      <ProgressBar step={step} onStepClick={goToStep} />
      {writeStatus === "error" ? (
        <div role="alert" className="mb-4 space-y-2 rounded-lg border p-3 text-sm">
          <p>Не удалось сохранить данные на устройстве. Не закрывайте страницу до успешного сохранения.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => {
            try { store.retrySave(); } catch { useBriefWriteStatus.setState({ status: "error" }); }
          }}>Повторить сохранение</Button>
        </div>
      ) : (
        <p role="status" className="mb-3 text-xs text-muted-foreground">
          {writeStatus === "saved" || draftStep !== null
            ? "Изменения сохранены на этом устройстве"
            : "Ответы будут автоматически сохраняться на этом устройстве"}
        </p>
      )}
      {step === 1 && <CommonInfoBlock onNext={handleNext} />}
      {step === 2 && <ResidentsBlock onNext={handleNext} onBack={handleBack} />}
      {step === 3 && <PremisesBlock onNext={handleNext} onBack={handleBack} />}
      {step === 4 && (
        <DemolitionBlock onNext={handleNext} onBack={handleBack} />
      )}
      {step === 5 && (
        <ConstructionInfoBlock onNext={handleNext} onBack={handleBack} />
      )}
      {step === 6 && <EquipmentBlock onNext={handleNext} onBack={handleBack} />}
      {step === 7 && (
        <EngineeringBlock onNext={handleNext} onBack={handleBack} />
      )}
      {step > TOTAL_STEPS && draftStep !== null && (
        <div className="space-y-3 py-8">
          <h2 className="text-xl font-semibold">Проверьте незавершённые ответы</h2>
          <p>В черновике есть изменения, которые ещё не подтверждены. Чтобы они попали в документ, завершите раздел.</p>
          <Button type="button" onClick={() => goToStep(draftStep)}>Продолжить заполнение</Button>
        </div>
      )}
      {step > 7 && draftStep === null && writeStatus !== "error" &&
        store.commonData &&
        store.residentsData &&
        store.premisesData &&
        store.demolitionData && (
          <div className="flex flex-col items-center justify-center text-center max-w-md mx-auto py-12 px-4 animate-in fade-in zoom-in duration-500">
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-green-100 shadow-sm border border-green-200">
              <CheckCircle2 className="size-12 text-green-600" />
            </div>
            <h2 className="m-3 text-2xl text-balance font-extrabold tracking-tight text-foreground">
              Отличная работа! ТЗ готово.
            </h2>
            <p className="mb-8 text-sm text-muted-foreground text-balance">
              Вы успешно заполнили все разделы. Вы можете скачать документ в PDF
              формате.
            </p>

            <PDFDownloadLink
              style={styles.downloadButton}
              document={
                <PDFDocument
                  commonData={store.commonData}
                  residentsData={store.residentsData || undefined}
                  premisesData={store.premisesData || undefined}
                  constructionData={store.constructionData || undefined}
                  demolitionData={store.demolitionData || undefined}
                  equipmentData={store.equipmentData || undefined}
                  engineeringData={store.engineeringData || undefined}
                />
              }
              fileName={`brief_${store.commonData.clientSurname}_${
                new Date().toISOString().split("T")[0]
              }.pdf`}
            >
              {({ loading }) => (
                <>
                  {/* <Button className="flex-1 sm:flex-none" disabled={loading}> */}
                  {loading ? "Подготовка документа..." : "Скачать PDF"}
                  {/* </Button> */}
                </>
              )}
            </PDFDownloadLink>
            <Button
              variant="outline"
              size="lg"
              onClick={handleReset}
              className="rounded-full w-full mt-4"
            >
              Начать заново
            </Button>
            <small className="p-4 leading-4 text-muted-foreground">
              Информация сохранена на вашем устройстве и будет доступна при
              следующем посещении.
            </small>
            {/* Temp PDF prewiew */}
            <PDFViewer
              style={{ width: "100%", height: "500px" }}
              className="hidden md:block"
            >
              <PDFDocument
                commonData={store.commonData}
                residentsData={store.residentsData || undefined}
                premisesData={store.premisesData || undefined}
                constructionData={store.constructionData || undefined}
                demolitionData={store.demolitionData || undefined}
                equipmentData={store.equipmentData || undefined}
                engineeringData={store.engineeringData || undefined}
              />
            </PDFViewer>
          </div>
        )}
    </>
  );
};

export default BriefMain;
