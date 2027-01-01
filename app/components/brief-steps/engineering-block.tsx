"use client";

import { getRoomEquipmentContext } from "@/lib/brief-room-context";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { applyEditorToForm, usePersistentEditor } from "@/lib/hooks/usePersistentEditor";
import type { EditorValues } from "@/lib/store/editor-drafts";
import { formatRoomReference, roomLabel } from "@/lib/room-links";
import { zodResolver } from "@hookform/resolvers/zod";
import { Settings2, Trash2 } from "lucide-react";
import EngineeringNeedsFields from "@/components/engineering-needs-fields";
import { engineeringSystemKeys, type EngineeringCategory } from "@/lib/engineering-options";

import { useBriefStore } from "@/lib/store/briefStore";
import { cn } from "@/lib/utils";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  EngineeringSystemsSchema,
  EngineeringSystemsType,
} from "@/lib/schemas";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import BriefBlockMain from "@/components/ui/brief-block-main";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import AddButton from "@/components/add-button";
import { ResponsivePanel } from "@/components/responsive-panel";
import GuideContent from "@/components/guide-content";
import { ENGINEERING_OPTIONS } from '@/lib/constants';

interface EngineeringFormProps {
  onNext: () => void;
  onBack: () => void;
}

type CategoryKey = EngineeringCategory;
type EngineeringItem = NonNullable<EngineeringSystemsType[CategoryKey]>[number];

// Добавлен optionKey для связи со справочником ENGINEERING_OPTIONS
const categories: {
  key: CategoryKey;
  label: string;
  placeholder: string;
  optionKey: keyof typeof ENGINEERING_OPTIONS;
}[] = [
  {
    key: "heatingSystem",
    label: "Системы отопления",
    placeholder: "Например: Внутрипольные конвекторы",
    optionKey: "heating",
  },
  {
    key: "warmFloorRooms",
    label: "Теплые полы",
    placeholder: "Например: Электрический мат",
    optionKey: "warmFloor",
  },
  {
    key: "conditioningSystem",
    label: "Кондиционирование и вентиляция",
    placeholder: "Например: Канальный кондиционер",
    optionKey: "conditioning",
  },
  {
    key: "purificationSystem",
    label: "Водоочистка и водоснабжение",
    placeholder: "Например: Система обратного осмоса",
    optionKey: "purification",
  },
  {
    key: "electricSystem",
    label: "Электрооборудование и Умный дом",
    placeholder: "Например: Электрокарнизы",
    optionKey: "electric",
  },
];

type EditingState = EditorValues["engineeringData"];

export default function EngineeringBlock({
  onBack,
  onNext,
}: EngineeringFormProps) {
  const { engineeringData, setEngineeringData, premisesData, commonData, residentsData, equipmentData, drafts } = useBriefStore();
  const availableRooms = premisesData?.rooms || [];

  const form = useBriefForm("engineeringData", {
    resolver: zodResolver(EngineeringSystemsSchema),
    defaultValues: engineeringData || {},
    mode: "onChange",
  });

  const [heatingSystem, warmFloorRooms, conditioningSystem, purificationSystem, electricSystem] = useWatch({
    control: form.control,
    name: ["heatingSystem", "warmFloorRooms", "conditioningSystem", "purificationSystem", "electricSystem"] as const,
  });
  const watchedSections = { heatingSystem, warmFloorRooms, conditioningSystem, purificationSystem, electricSystem };
  const needs = useWatch({ control: form.control, name: "needs" });
  const object = drafts.commonData ?? commonData;
  const residents = drafts.residentsData ?? residentsData;
  const equipment = drafts.equipmentData ?? equipmentData;
  const equipmentRooms = availableRooms.map(room => ({
    room_id: room.roomId,
    ...getRoomEquipmentContext(room, equipment?.rooms ?? []),
  }));
  const [systemsOpen, setSystemsOpen] = useState(() =>
    useBriefStore.getState().editorDraft?.section === "engineeringData" ||
    engineeringSystemKeys.some(key => Boolean(form.getValues(key)?.length))
  );

  type PanelState =
    | { mode: "edit"; data: EditingState }
    | { mode: "guide"; category: CategoryKey }
    | null;

  const [guide, setGuide] = useState<CategoryKey | null>(null);
  const [editing, persistEditing] = usePersistentEditor("engineeringData");
  const [saveAttempted, setSaveAttempted] = useState(false);
  const [editorConflict, setEditorConflict] = useState<string | null>(null);
  const editorError = editing && !editing.system.trim() ? "Введите название системы или выберите готовый вариант." : undefined;
  const visibleEditorError = saveAttempted ? editorError : undefined;
  const panelState: PanelState = editing
    ? { mode: "edit", data: editing }
    : guide ? { mode: "guide", category: guide } : null;

  const setPanelState = (next: PanelState) => {
    if (!editing || next?.mode !== "edit") {
      setSaveAttempted(false);
      setEditorConflict(null);
    }
    if (next?.mode === "edit") {
      setGuide(null);
      persistEditing(next.data);
    } else {
      if (editing) persistEditing(null);
      setGuide(next?.category ?? null);
    }
  };
  const setEditing = (data: EditingState | null) =>
    setPanelState(data ? { mode: "edit", data } : null);

  const requestClose = () => {
    if (editing && !window.confirm("Отменить изменения в этой карточке?")) return;
    setPanelState(null);
  };

  const handleOpenGuide = (category: CategoryKey) => {
    if (editing && (editing.system.trim() !== "" || editing.rooms.length > 0)) {
      const confirm = window.confirm(
        "У вас есть несохраненные данные. Если вы откроете справочник, они будут удалены. Продолжить?",
      );
      if (!confirm) return;
    }
    setPanelState({ mode: "guide", category });
  };

  const handleGuideSelect = (systemTitle: string) => {
    if (panelState?.mode !== "guide") return;
    setPanelState({
      mode: "edit",
      data: {
        category: panelState.category,
        id: Date.now(),
        system: systemTitle,
        rooms: [],
        isNew: true,
      },
    });
  };

  const handleAddNew = (category: CategoryKey) => {
    setEditing({
      category,
      id: Date.now(),
      system: "",
      rooms: [],
      isNew: true,
    });
  };

  const handleEdit = (category: CategoryKey, item: EngineeringItem) => {
    setEditing({
      category,
      id: item.id,
      system: item.system,
      rooms: [...item.rooms],
      isNew: false,
    });
  };

  const handleDelete = (category: CategoryKey, id: number) => {
    const currentItems = form.getValues(category) || [];
    form.setValue(
      category,
      currentItems.filter((item) => item.id !== id),
      { shouldDirty: true },
    );
  };

  const saveDrawer = () => {
    if (!editing) return;
    setSaveAttempted(true);
    setEditorConflict(null);
    if (editorError) {
      requestAnimationFrame(() => document.getElementById("system-name")?.focus());
      return;
    }
    const values = form.getValues();
    const items = values[editing.category] ?? [];
    if (!editing.isNew && !items.some((item) => item.id === editing.id)) {
      setEditorConflict("Исходная система не найдена. Закройте карточку и откройте её заново.");
      return;
    }
    const newItem = { id: editing.id, system: editing.system.trim(), rooms: editing.rooms };
    const next = editing.isNew
      ? [...items, newItem]
      : items.map((item) => item.id === editing.id ? { ...item, ...newItem } : item);
    applyEditorToForm("engineeringData", form, { ...values, [editing.category]: next });
    setSaveAttempted(false);
  };

  const toggleRoom = (roomName: string) => {
    if (!editing) return;
    const isSelected = editing.rooms.includes(roomName);
    const newRooms = isSelected
      ? editing.rooms.filter((r) => r !== roomName)
      : [...editing.rooms, roomName];
    setEditing({ ...editing, rooms: newRooms });
  };

  const isAllSelected =
    availableRooms.length > 0 &&
    availableRooms.every((room) => editing?.rooms.includes(room.roomId));

  const toggleAllRooms = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      rooms: isAllSelected
        ? editing.rooms.filter((ref) => !availableRooms.some((r) => r.roomId === ref))
        : [...new Set([...editing.rooms, ...availableRooms.map((r) => r.roomId)])],
    });
  };

  const onSubmit = (data: EngineeringSystemsType) => {
    try {
      setEngineeringData(data);
      onNext();
    } catch {
      // The global storage status displays a persistent warning. Stay on this step.
    }
  };

  // Получаем опции для текущей открытой категории в шторке
  const currentCategoryObj = categories.find(
    (c) => c.key === editing?.category,
  );
  const currentTemplates = currentCategoryObj
    ? ENGINEERING_OPTIONS[currentCategoryObj.optionKey]
    : [];

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex-1 flex w-full flex-col"
      >
        <BriefBlockMain title="Инженерные системы">
          <EngineeringNeedsFields needs={needs} context={{
            objectType: object?.objectType, condition: object?.condition,
            habits: residents?.habits, rooms: availableRooms, equipmentRooms,
          }} onChange={next=>form.setValue("needs", next, {shouldDirty:true, shouldValidate:true})}/>
          <details className="mt-4 rounded-lg border border-border bg-card px-3 sm:px-4" open={systemsOpen} onToggle={event=>setSystemsOpen(event.currentTarget.open)}>
            <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Конкретные системы (если уже знаете)</summary>
            <div className="space-y-3 pb-3">
              <p className="text-sm text-muted-foreground">Укажите известные системы и оборудование. Окончательный выбор и возможность установки уточняются со специалистом.</p>
          {availableRooms.length === 0 ? (
            <div className="p-6 text-center bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-sm text-amber-800">
                Сначала добавьте помещения в разделе «Состав помещений»
              </p>
            </div>
          ) : (
            <Accordion type="multiple" className="w-full space-y-2">
              {categories.map((cat) => {
                const currentItems = watchedSections[cat.key] || [];

                return (
                  <AccordionItem
                    value={cat.key}
                    key={cat.key}
                    className="rounded-lg border border-border px-4 bg-card"
                  >
                    <AccordionTrigger className="hover:no-underline py-4">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span className="font-semibold text-left">
                          {cat.label}
                        </span>
                        {currentItems.length > 0 && (
                          <span className="text-xs bg-primary text-primary-foreground px-2.5 py-0.5 rounded-full ml-2">
                            {currentItems.length}
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-2 pb-4 space-y-4">
                      {/* Список добавленных систем */}
                      {currentItems.length > 0 && (
                        <div className="space-y-2">
                          {currentItems.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-start justify-between p-3 rounded-xl bg-secondary/20 border gap-3"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">
                                  {item.system}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1 leading-snug">
                                  {item.rooms.length > 0
                                    ? item.rooms
                                        .map((ref) =>
                                          formatRoomReference(
                                            ref,
                                            availableRooms,
                                          ),
                                        )
                                        .join(", ")
                                    : "Помещения не выбраны"}
                                </p>
                              </div>
                              <div className="flex shrink-0 gap-1">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 text-muted-foreground hover:text-primary"
                                  onClick={() => handleEdit(cat.key, item)}
                                >
                                  <Settings2 className="size-4" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => handleDelete(cat.key, item.id)}
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleOpenGuide(cat.key)}
                        className="border border-dashed bg-secondary/50 text-sm w-full min-h-11 cursor-pointer"
                      >
                        📖 Помощь в выборе
                      </Button>

                      <AddButton onClick={() => handleAddNew(cat.key)}>
                        Добавить систему
                      </AddButton>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}

            </div>
          </details>

          <ResponsivePanel
            title={
              panelState?.mode === "guide"
                ? "Справочник систем"
                : editing?.isNew
                  ? "Добавление системы"
                  : "Редактирование системы"
            }
            footer={panelState?.mode === "edit"}
            open={!!panelState}
            onClose={() =>
              panelState?.mode === "edit" ? saveDrawer() : setPanelState(null)
            }
            onOpenChange={(open) => { if (!open) requestClose(); }}
            persistedEditor={!!editing}
            isSaveDisabled={!editing}
          >
            {panelState?.mode === "guide" && (
              <GuideContent
                category={panelState.category}
                onSelect={handleGuideSelect}
              />
            )}
            {panelState?.mode === "edit" && editing && (
              <div className="p-4 pb-0 space-y-6 overflow-y-auto">
                {/* Название системы с подсказками */}
                <div className="space-y-3">
                  {editorConflict && <p role="alert" className="text-sm text-destructive">{editorConflict}</p>}
                  <Label htmlFor="system-name">
                    Название оборудования/системы
                  </Label>
                  <Input
                    id="system-name"
                    aria-invalid={!!visibleEditorError}
                    aria-describedby={visibleEditorError ? "system-name-error" : undefined}
                    placeholder={currentCategoryObj?.placeholder}
                    value={editing?.system || ""}
                    onChange={(e) =>
                      editing &&
                      setEditing({ ...editing, system: e.target.value })
                    }
                    className="min-h-[44px]"
                  />
                  {visibleEditorError && <p id="system-name-error" role="alert" className="text-sm text-destructive">{visibleEditorError}</p>}

                  {/* Быстрые шаблоны из ENGINEERING_OPTIONS */}
                  {currentTemplates.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(() => {
                        const currentSystem = editing?.system?.trim() || "";

                        return currentTemplates.map((template) => {
                          const isSelected = currentSystem === template;

                          // Если в поле ввода есть текст (шаблон или кастомный),
                          // прячем все бэджи, кроме того, что точно совпадает
                          if (currentSystem !== "" && !isSelected) {
                            return null;
                          }

                          return (
                            <Button
                              key={template}
                              type="button"
                              variant={isSelected ? "default" : "secondary"}
                              size="sm"
                              className="text-xs h-7 rounded-full transition-all"
                              onClick={() =>
                                editing &&
                                setEditing({
                                  ...editing,
                                  // Сбрасываем выбор при повторном клике (toggle)
                                  system: isSelected ? "" : template,
                                })
                              }
                            >
                              {template}
                            </Button>
                          );
                        });
                      })()}
                    </div>
                  )}
                </div>

                {/* Выбор помещений */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Привязка к помещениям</Label>
                    <Button
                      type="button"
                      variant={isAllSelected ? "secondary" : "ghost"}
                      size="sm"
                      onClick={toggleAllRooms}
                      disabled={availableRooms.length === 0}
                      className={cn(
                        "h-8 text-xs px-2",
                        isAllSelected && "opacity-70",
                      )}
                    >
                      {isAllSelected ? "Снять все" : "Выбрать все"}
                    </Button>
                  </div>

                  {editing.rooms.filter((ref) => !availableRooms.some((room) => room.roomId === ref)).length > 0 && (
                    <div className="space-y-2 rounded-md border p-3 text-sm">
                      <p>Есть прежние связи, которые требуют уточнения. Выберите нужные помещения ниже, затем подтвердите удаление старой связи.</p>
                      {[...new Set(editing.rooms.filter((ref) => !availableRooms.some((room) => room.roomId === ref)))].map((ref) => (
                        <div key={ref} className="flex flex-wrap items-center gap-2">
                          <span>{formatRoomReference(ref, availableRooms)}</span>
                          <Button type="button" variant="outline" size="sm" onClick={() => {
                            if (window.confirm("Удалить эту прежнюю связь? Само пожелание сохранится.")) {
                              setEditing({ ...editing, rooms: editing.rooms.filter((value) => value !== ref) });
                            }
                          }}>Убрать старую связь</Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {availableRooms.map((room) => {
                      const isSelected = editing?.rooms.includes(room.roomId);
                      return (
                        <Button
                          key={room.roomId}
                          type="button"
                          variant={isSelected ? "default" : "outline"}
                          className="rounded-xl min-h-[36px] px-3 transition-colors text-sm"
                          onClick={() => toggleRoom(room.roomId)}
                        >
                          {roomLabel(room)}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </ResponsivePanel>
        </BriefBlockMain>
        <BottomButtonBlock onBack={onBack} />
      </form>
    </Form>
  );
}
