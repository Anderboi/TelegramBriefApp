"use client";

import { useState } from "react";
import { useWatch } from "react-hook-form";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { applyEditorToForm, usePersistentEditor } from "@/lib/hooks/usePersistentEditor";
import type { EditorValues } from "@/lib/store/editor-drafts";
import { formatRoomReference, roomLabel } from "@/lib/room-links";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Settings2, Trash2 } from "lucide-react";
import FinishPreferences from "./finish-preferences";
import { countFinishPriorities, MAX_FINISH_PRIORITIES } from "@/lib/finish-options";
import { toast } from "sonner";

import { useBriefStore } from "@/lib/store/briefStore";
import { cn } from "@/lib/utils";

import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { ConstructionInfoSchema, ConstructionFormValues } from "@/lib/schemas";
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
import { CONSTRUCTION_SECTIONS, type ConstructionCategory } from '@/lib/constants';

interface ConstructionFormProps {
  onNext: () => void;
  onBack: () => void;
}

type ConstructionItem = NonNullable<ConstructionFormValues[ConstructionCategory][number]>;


type EditingState = EditorValues["constructionData"];

export default function ConstructionInfoBlock({
  onBack,
  onNext,
}: ConstructionFormProps) {
  const { constructionData, setConstructionData, premisesData } =
    useBriefStore();
  const availableRooms = premisesData?.rooms || [];

  const form = useBriefForm("constructionData", {
    resolver: zodResolver(ConstructionInfoSchema),
    defaultValues: constructionData || { floor: [], ceiling: [], walls: [] },
    mode: "onChange",
  });

  const [floor, ceiling, walls] = useWatch({
    control: form.control,
    name: ["floor", "ceiling", "walls"] as const,
  });
  const watchedSections = { floor, ceiling, walls };

  type PanelState =
    | { mode: "edit"; data: EditingState }
    | { mode: "guide"; category: ConstructionCategory }
    | null;

  const [guide, setGuide] = useState<ConstructionCategory | null>(null);
  const [editing, persistEditing] = usePersistentEditor("constructionData");
  const panelState: PanelState = editing
    ? { mode: "edit", data: editing }
    : guide ? { mode: "guide", category: guide } : null;

  const setPanelState = (next: PanelState) => {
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

  const handleOpenGuide = (category: ConstructionCategory) => {
    if (
      editing &&
      (editing.material.trim() !== "" || editing.rooms.length > 0)
    ) {
      const confirm = window.confirm(
        "У вас есть несохраненные данные. Если вы откроете справочник, они будут удалены. Продолжить?",
      );
      if (!confirm) return;
    }
    setPanelState({ mode: "guide", category });
  };

  const handleAddNew = (category: ConstructionCategory) => {
    setEditing({
      category,
      index: -1,
      type: "",
      material: "",
      rooms: [],
      isNew: true,
    });
  };

  const handleEdit = (
    category: ConstructionCategory,
    index: number,
    item: ConstructionItem,
  ) => {
    setEditing({
      category,
      index,
      type: item.type || "",
      material: item.material || "",
      rooms: [...(item.rooms || [])],
      isNew: false,
    });
  };

  const handleDelete = (category: ConstructionCategory, index: number) => {
    const current = form.getValues(category) || [];
    form.setValue(
      category,
      current.filter((_, i) => i !== index),
      { shouldDirty: true },
    );
  };

  const saveDrawer = () => {
    if (!editing || !(editing.material.trim() || editing.type.trim())) return;
    const values = form.getValues();
    const items = values[editing.category] ?? [];
    if (!editing.isNew && !items[editing.index]) return;
    const newItem = { type: editing.type, material: editing.material.trim(), rooms: editing.rooms };
    const next = editing.isNew
      ? [...items, newItem]
      : items.map((item, index) => index === editing.index ? newItem : item);
    applyEditorToForm("constructionData", form, { ...values, [editing.category]: next });
  };

  const toggleRoom = (name: string) => {
    if (!editing) return;
    const rooms = editing.rooms.includes(name)
      ? editing.rooms.filter((r) => r !== name)
      : [...editing.rooms, name];
    setEditing({ ...editing, rooms });
  };

  // --- ЛОГИКА ДЛЯ ВЫБОРА ВСЕХ КОМНАТ ---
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

  const handleGuideSelect = (materialTitle: string) => {
    // Если мы в справочнике, берем текущую категорию
    if (panelState?.mode !== "guide") return;

    // Переключаем панель в режим добавления с уже вписанным материалом!
    setPanelState({
      mode: "edit",
      data: {
        category: panelState.category,
        index: -1,
        type: "",
        material: materialTitle,
        rooms: [], // Комнаты он докликает сам
        isNew: true,
      },
    });
  };

  const onSubmit = (data: ConstructionFormValues) => {
    if (countFinishPriorities(data.preferences?.priorities) > MAX_FINISH_PRIORITIES) {
      toast.error("Выберите не больше трёх приоритетов отделки");
      return;
    }
    try {
      setConstructionData(data);
      onNext();
    } catch {
      // The global storage status displays a persistent warning. Stay on this step.
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex-1 flex w-full flex-col"
      >
        <BriefBlockMain title="Отделка">
          <p className="-mt-3 text-sm leading-relaxed text-muted-foreground">Укажите важные свойства и желаемые материалы. Если ещё не определились, оставьте выбор открытым. Все вопросы необязательны.</p>
          {availableRooms.length === 0 ? (
            <div className="rounded-lg border border-border bg-card p-4 text-center">
              <p className="text-sm text-muted-foreground">
                Сначала добавьте помещения в разделе «Помещения»
              </p>
            </div>
          ) : (
            <Accordion type="multiple" className="w-full space-y-2">
              <FinishPreferences form={form} />
              {CONSTRUCTION_SECTIONS.map((section) => {
                const items = watchedSections[section.key] || [];
                return (
                  <AccordionItem
                    value={section.key}
                    key={section.key}
                    className="rounded-lg border border-border px-4 bg-card"
                  >
                    <AccordionTrigger className="hover:no-underline py-4">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span className="font-semibold text-left">
                          {section.label}
                        </span>
                        {items.length > 0 && (
                          <span className="ml-2 font-mono text-xs text-muted-foreground">
                            {items.length}
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-2 pb-4 space-y-4">
                      {items.map((item, idx) =>
                        item ? (
                          <div
                            key={idx}
                            className="flex items-start justify-between gap-2 rounded-md border border-border bg-background p-2"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm truncate">
                                {item.material || item.type || "Материал не указан"}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 leading-snug">
                                {item.rooms?.length > 0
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
                            <div className="flex gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-11 shrink-0"
                                aria-label="Редактировать отделку"
                                onClick={() =>
                                  handleEdit(section.key, idx, item)
                                }
                              >
                                <Settings2 className="size-4" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-11 shrink-0 text-muted-foreground hover:text-destructive"
                                aria-label="Удалить отделку"
                                onClick={() => handleDelete(section.key, idx)}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </div>
                        ) : null,
                      )}

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleOpenGuide(section.key)}
                        className="w-full min-h-11 text-sm"
                      >
                        <BookOpen aria-hidden="true" className="size-4" strokeWidth={1.75} /> Помощь в выборе
                      </Button>

                      <AddButton onClick={() => handleAddNew(section.key)}>
                        Добавить отделку
                      </AddButton>

                      {/* <AddButton onClick={() => handleAddNew(section.key)}>
                        Добавить отделку
                      </AddButton> */}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}
          <ResponsivePanel
            open={!!panelState}
            onOpenChange={(open) => { if (!open) requestClose(); }}
            persistedEditor={!!editing}
            isSaveDisabled={!editing || !(editing.material.trim() || editing.type.trim())}
            onClose={() =>
              panelState?.mode === "edit" ? saveDrawer() : setPanelState(null)
            }
            footer={panelState?.mode === "edit"}
            title={
              panelState?.mode === "guide"
                ? "Справочник материалов"
                : editing?.isNew
                  ? "Новая отделка"
                  : "Редактирование отделки"
            }
          >
            {panelState?.mode === "guide" && (
              <GuideContent
                category={panelState.category}
                onSelect={handleGuideSelect}
              />
            )}
            {panelState?.mode === "edit" && editing && (
              <div className="p-4 space-y-6 overflow-y-auto">
                {/* Поле материала и шаблоны */}
                <div className="space-y-3">
                  <Label>Тип или материал отделки</Label>
                  <Input
                    placeholder="Напр: Ламинат Quick-Step"
                    value={editing?.material || ""}
                    onChange={(e) =>
                      editing &&
                      setEditing({ ...editing, material: e.target.value })
                    }
                    className="min-h-[44px]"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(() => {
                      const templates =
                        CONSTRUCTION_SECTIONS.find(
                          (s) => s.key === editing?.category,
                        )?.templates || [];
                      const currentMaterial = editing?.material?.trim() || "";

                      return templates.map((t) => {
                        const isSelected = currentMaterial === t;
                        if (currentMaterial !== "" && !isSelected) {
                          return null;
                        }
                        return (
                          <Button
                            key={t}
                            type="button"
                            variant={isSelected ? "default" : "secondary"}
                            size="sm"
                            className="min-h-11 h-auto whitespace-normal rounded-md px-3 py-2 text-sm"
                            aria-pressed={isSelected}
                            onClick={() =>
                              editing &&
                              setEditing({
                                ...editing,
                                material: isSelected ? "" : t,
                              })
                            }
                          >
                            {t}
                          </Button>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* Блок выбора помещений с кнопкой "Выбрать все" */}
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
                        "min-h-11 text-xs px-2",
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
                    {availableRooms.map((room) => (
                      <Button
                        key={room.roomId}
                        type="button"
                        variant={
                          editing?.rooms.includes(room.roomId)
                            ? "default"
                            : "outline"
                        }
                        className="min-h-11 h-auto whitespace-normal rounded-md px-3 py-2 text-sm"
                        aria-pressed={editing.rooms.includes(room.roomId)}
                        onClick={() => toggleRoom(room.roomId)}
                      >
                        {roomLabel(room)}
                      </Button>
                    ))}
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
