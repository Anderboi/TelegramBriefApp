"use client";

import { getRoomEquipmentContext } from "@/lib/brief-room-context";

import { useMemo, useCallback, useState } from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { applyEditorToForm, usePersistentEditor } from "@/lib/hooks/usePersistentEditor";
import { v4 as uuidv4 } from "uuid";
import { assignUnresolvedEquipment, roomLabel, syncEquipmentRooms } from "@/lib/room-links";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Settings2, Trash2, Plus, Minus } from "lucide-react";
import RoomDetailsFields, { type RoomDetailTab } from "@/components/room-details-fields";
import { hasRoomDetails, roomAreaError } from "@/lib/room-details";
import RoomEquipmentSuggestions from "@/components/room-equipment-suggestions";
import RoomRecommendations from "@/components/room-recommendations";
import { hasEquipmentSuggestion } from "@/lib/room-equipment-suggestions";

import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

import BriefBlockMain from "@/components/ui/brief-block-main";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import { ResponsivePanel } from "@/components/responsive-panel";

import { EquipmentBlockFormValues, EquipmentBlockSchema, EquipmentSchema, type Equipment } from "@/lib/schemas";
import { readEquipmentNumber, equipmentEditorCandidate, equipmentEditorFeedback, type EquipmentFeedbackField } from "@/lib/equipment-editor-values";
import { useBriefStore } from "@/lib/store/briefStore";

// 1. Категории и умные шаблоны
const CATEGORIES = [
  "Мебель",
  "Техника",
  "Сантехника",
  "Освещение",
  "Декор",
  "Другое",
];

function EquipmentFieldError({ field, message }: { field: EquipmentFeedbackField; message?: string }) {
  return message ? <p id={`equipment-${field}-error`} role="alert" className="text-xs text-error-foreground">{message}</p> : null;
}

interface EquipmentBlockProps {
  onNext: () => void;
  onBack: () => void;
}


export default function EquipmentBlock({
  onNext,
  onBack,
}: EquipmentBlockProps) {
  const { equipmentData, setEquipmentData, premisesData, residentsData, drafts } = useBriefStore();

  const defaultValues = useMemo(
    () => syncEquipmentRooms(equipmentData, premisesData?.rooms ?? []),
    [equipmentData, premisesData],
  );

  const form = useBriefForm("equipmentData", {
    resolver: zodResolver(EquipmentBlockSchema),
    defaultValues,
    mode: "onChange",
  });

  const { fields: roomsFields, replace: replaceRooms } = useFieldArray({
    control: form.control,
    name: "rooms",
  });

  const [editing, setEditing] = usePersistentEditor("equipmentData");
  const [showEditorErrors, setShowEditorErrors] = useState(false);
  const [numberErrors, setNumberErrors] = useState<Partial<Record<"quantity" | "price", string>>>({});
  const resetEditorFeedback = () => {
    setShowEditorErrors(false);
    setNumberErrors({});
  };
  const editorCandidate = editing ? equipmentEditorCandidate(editing) : null;
  const editorValidation = editorCandidate ? EquipmentSchema.safeParse(editorCandidate) : null;
  const editorFeedback = editing ? equipmentEditorFeedback(
    editing.name, editorValidation && !editorValidation.success ? editorValidation.error.issues : [], numberErrors,
  ) : null;
  const fieldError = (field: EquipmentFeedbackField) => showEditorErrors
    ? editorFeedback?.fields[field]
    : field === "quantity" || field === "price" ? numberErrors[field] : undefined;
  const fieldProps = (field: EquipmentFeedbackField) => ({
    id: `equipment-${field}`,
    "aria-invalid": Boolean(fieldError(field)),
    "aria-describedby": fieldError(field) ? `equipment-${field}-error` : undefined,
  });
  const [expandedRoom, setExpandedRoom] = useState(editing?.roomId ?? "");
  const [roomTabs, setRoomTabs] = useState<Record<string, RoomDetailTab>>(() => editing ? {[editing.roomId]: "items"} : {});

  const requestClose = () => {
    if (editing && !window.confirm("Отменить изменения в этой карточке?")) return;
    setEditing(null);
    resetEditorFeedback();
  };

  const reassignGroup = (sourceId: string, targetId: string) => {
    if (!targetId || !window.confirm("Перенести все предметы в выбранное помещение?")) return;
    try {
      const next = assignUnresolvedEquipment(form.getValues(), sourceId, targetId, premisesData?.rooms ?? []);
      replaceRooms(next.rooms);
      toast.success("Предметы перенесены. Пожелания к прежнему помещению не изменены. Нажмите «Далее».");
    } catch {
      toast.error("Не удалось перенести предметы. Данные не изменены.");
    }
  };

  // Explicit quick add: never merge or change a previously saved item implicitly.
  const handleQuickAdd = (
    roomId: string,
    roomIndex: number,
    templateName: string,
    templateCategory: string,
  ) => {
    const room = form.getValues(`rooms.${roomIndex}`);
    if (!room || room.room_id !== roomId) return;
    const currentEquipment = room.equipment ?? [];
    if (hasEquipmentSuggestion(currentEquipment, templateName)) return;
    const newItem = {
      id: uuidv4(),
      room_id: roomId,
      name: templateName,
      category: templateCategory,
      quantity: 1,
    };
    form.setValue(
      `rooms.${roomIndex}.equipment`,
      [...currentEquipment, newItem],
      { shouldDirty: true },
    );
  };

  const handleAddNewCustom = (roomId: string, roomIndex: number) => {
    resetEditorFeedback();
    setEditing({
      roomId,
      roomIndex,
      id: uuidv4(),
      name: "",
      category: "Другое",
      quantity: 1,
      manufacturer: "",
      url: "",
      price: "",
      description: "",
      isNew: true,
    });
  };

  const handleEdit = (roomId: string, roomIndex: number, item: Equipment) => {
    resetEditorFeedback();
    setEditing({
      roomId,
      roomIndex,
      id: item.id,
      name: item.name || "",
      category: item.category || "Другое",
      quantity: item.quantity ?? 1,
      manufacturer: item.manufacturer || "",
      url: item.url || "",
      price: item.price ?? "",
      description: item.description || "",
      isNew: false,
    });
  };

  const handleDelete = (roomIndex: number, equipmentId: string) => {
    const currentEquipment =
      form.getValues(`rooms.${roomIndex}.equipment`) || [];
    form.setValue(
      `rooms.${roomIndex}.equipment`,
      currentEquipment.filter((eq) => eq.id !== equipmentId),
      { shouldDirty: true },
    );
  };

  const saveDrawer = () => {
    if (!editing || !editorCandidate || !editorFeedback) return;
    setShowEditorErrors(true);
    if (editorFeedback.first || editorFeedback.general) {
      const first = editorFeedback.first;
      if (first) requestAnimationFrame(() => document.getElementById(`equipment-${first}`)?.focus());
      return;
    }
    const values = form.getValues();
    const roomIndex = values.rooms.findIndex((room) => room.room_id === editing.roomId);
    if (roomIndex < 0) {
      toast.error("Помещение не найдено. Черновик предмета сохранён.");
      return;
    }
    const group = values.rooms[roomIndex];
    const currentEquipment = group.equipment ?? [];
    if (!editing.isNew && !currentEquipment.some((item) => item.id === editing.id)) {
      toast.error("Предмет не найден. Черновик сохранён.");
      return;
    }
    const newItem: Equipment = {
      ...currentEquipment.find((item) => item.id === editing.id),
      ...editorCandidate,
    };
    const equipment = editing.isNew
      ? [...currentEquipment, newItem]
      : currentEquipment.map((item) => item.id === editing.id ? newItem : item);
    applyEditorToForm("equipmentData", form, {
      ...values,
      rooms: values.rooms.map((room, index) => index === roomIndex ? { ...room, equipment } : room),
    });
    resetEditorFeedback();
  };

  const onSubmit = useCallback(
    (data: EquipmentBlockFormValues) => {
      try {
        setEquipmentData(data);
        toast.success("Наполнение сохранено");
        onNext();
      } catch {
        toast.error("Ошибка при сохранении данных");
      }
    },
    [setEquipmentData, onNext],
  );

  const watchRooms = useWatch({ control: form.control, name: "rooms" }) ?? [];

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, () => {
          const invalid = form.getValues("rooms").find(room=>roomAreaError(room.details));
          if (invalid) {
            setExpandedRoom(invalid.room_id);
            setRoomTabs(old=>({...old,[invalid.room_id]:"main"}));
            toast.error("Проверьте площадь помещения: " + invalid.room_name);
          } else toast.error("Проверьте заполненные поля в помещениях.");
        })}
        className="flex-1 flex w-full flex-col"
      >
        <BriefBlockMain title="Наполнение помещений">
          <p className="mb-4 text-sm text-muted-foreground">Опишите, как будете использовать каждое помещение, что нужно хранить и какие предметы предусмотреть. Все пожелания необязательны.</p>
          {roomsFields.length === 0 ? (
            <div className="p-6 text-center bg-amber-50 rounded-xl border border-amber-200">
              <p className="text-sm text-amber-800">
                Сначала добавьте помещения
              </p>
            </div>
          ) : (
            <Accordion type="single" collapsible value={expandedRoom} onValueChange={setExpandedRoom} className="w-full space-y-2">
              {roomsFields.map((roomField, index) => {
                const currentRoom = watchRooms[index];
                if (!currentRoom) return null;
                const equipmentList = currentRoom.equipment || [];
                const activeRoom = premisesData?.rooms.find((room) => room.roomId === currentRoom.room_id);
                const activeTab = roomTabs[currentRoom.room_id] ?? (activeRoom ? "main" : "items");

                // Группируем предметы по категориям
                const groupedEquipment = equipmentList.reduce(
                  (acc, curr) => {
                    const cat = curr.category || "Другое";
                    acc.set(cat, [...(acc.get(cat) ?? []), curr]);
                    return acc;
                  },
                  new Map<string, Equipment[]>(),
                );

                return (
                  <AccordionItem
                    value={currentRoom.room_id}
                    key={roomField.id}
                    className="rounded-lg border border-border px-3 sm:px-4 bg-card"
                  >
                    <AccordionTrigger className="-mx-3 sm:-mx-4 px-3 sm:px-4 rounded-t-lg rounded-b-none data-[state=closed]:rounded-b-lg hover:no-underline py-4">
                      <div className="flex items-center justify-between w-full pr-4">
                        <span className="font-semibold text-left">
                          {activeRoom
                            ? roomLabel(activeRoom)
                            : `Требуется уточнить: ${currentRoom.room_name}`}
                        </span>
                        {hasRoomDetails(currentRoom.details) && <span className="ml-auto text-right text-xs text-muted-foreground">Пожелания</span>}
                        {equipmentList.length > 0 && (
                          <span className="text-xs bg-primary text-primary-foreground px-2.5 py-0.5 rounded-full ml-2">
                            {equipmentList.reduce(
                              (acc, curr) => acc + (curr.quantity || 1),
                              0,
                            )}{" "}
                            шт.
                          </span>
                        )}
                      </div>
                    </AccordionTrigger>

                    <AccordionContent className="pt-2 pb-4 space-y-4">
                      <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-muted p-1" role="group" aria-label={`Разделы помещения ${currentRoom.room_name}`}>
                        {([['main','Основное'],['storage','Хранение'],['items','Предметы']] as const).map(([tab,label])=><Button key={tab} type="button" aria-pressed={activeTab===tab} variant={activeTab===tab?'default':'ghost'} className="min-h-11 min-w-0 px-1.5 rounded-md text-sm whitespace-normal h-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground" onClick={()=>setRoomTabs(old=>({...old,[currentRoom.room_id]:tab}))}>{label}</Button>)}
                      </div>
                      <RoomDetailsFields name={activeRoom?.name ?? currentRoom.room_name} id={`details-${roomField.id}`} details={currentRoom.details} legacyArea={activeRoom?.area} tab={activeTab}
                        onChange={next=>form.setValue(`rooms.${index}.details`,next,{shouldDirty:true,shouldValidate:true})}/>
                      {activeTab === "items" && <>
                      <h3 className="border-t border-border pt-4 text-sm font-medium">Мебель и оборудование</h3>
                      {/* ОТОБРАЖЕНИЕ СГРУППИРОВАННЫХ ПРЕДМЕТОВ */}
                      {groupedEquipment.size > 0 && (
                        <div className="space-y-5">
                          {Array.from(groupedEquipment.entries()).map(
                            ([categoryName, items]) => (
                              <div key={categoryName} className="space-y-2">
                                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider ml-1">
                                  {categoryName}
                                </h4>
                                <div className="space-y-2">
                                  {items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/20 border gap-3"
                                    >
                                      <div className="flex-1 min-w-0">
                                        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                          <p className="min-w-0 font-medium text-sm [overflow-wrap:anywhere]">
                                            {item.name}
                                          </p>
                                          {(item.quantity ?? 1) > 1 && (
                                            <span className="text-xs bg-secondary px-1.5 py-0.5 rounded text-muted-foreground whitespace-nowrap">
                                              × {item.quantity} шт.
                                            </span>
                                          )}
                                        </div>
                                        {(item.manufacturer || (item.price !== undefined && Number.isFinite(item.price) && item.price >= 0)) && (
                                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                            {[item.manufacturer, item.price !== undefined && Number.isFinite(item.price) && item.price >= 0 ? `${item.price} ₽` : ""].filter(Boolean).join(" — ")}
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex shrink-0 gap-1">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="size-11 text-muted-foreground hover:text-primary"
                                          aria-label={`Редактировать: ${item.name}`}
                                          onClick={() =>
                                            handleEdit(
                                              currentRoom.room_id,
                                              index,
                                              item,
                                            )
                                          }
                                        >
                                          <Settings2 className="h-4 w-4" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="size-11 text-muted-foreground hover:text-destructive"
                                          aria-label={`Удалить: ${item.name}`}
                                          onClick={() =>
                                            handleDelete(index, item.id)
                                          }
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ),
                          )}
                        </div>
                      )}

                      <hr className="border-border" />

                      {!activeRoom ? (
                        <div className="space-y-2 rounded-md border p-3 text-sm">
                          <p>Данные прежнего помещения сохранены. Предметы можно перенести, пожелания остаются в этой группе, пока вы явно не удалите их.</p>
                          {hasRoomDetails(currentRoom.details) && <Button type="button" variant="outline" className="min-h-11 w-full whitespace-normal h-auto" onClick={()=>{
                            if (!window.confirm("Удалить пожелания к этому прежнему помещению?")) return;
                            const values = form.getValues();
                            replaceRooms(values.rooms.flatMap(room => {
                              if (room.room_id !== currentRoom.room_id) return [room];
                              if (!room.equipment.length) return [];
                              const next = {...room}; delete next.details; return [next];
                            }));
                          }}>Удалить пожелания к прежнему помещению</Button>}
                          {equipmentList.length > 0 && <>
                          <Label htmlFor={`reassign-${roomField.id}`}>
                            Перенести все предметы
                          </Label>
                          <select
                            id={`reassign-${roomField.id}`}
                            className="w-full rounded-md border bg-background p-2 text-base"
                            value=""
                            onChange={(event) =>
                              reassignGroup(
                                currentRoom.room_id,
                                event.target.value,
                              )
                            }
                          >
                            <option value="">Выберите помещение</option>
                            {(premisesData?.rooms ?? []).map((room) => (
                              <option key={room.roomId} value={room.roomId}>
                                {roomLabel(room)}
                              </option>
                            ))}
                          </select>
                          </>}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <RoomEquipmentSuggestions
                            roomName={activeRoom.name}
                            details={currentRoom.details}
                            items={equipmentList}
                            onAdd={(name, category) => handleQuickAdd(currentRoom.room_id, index, name, category)}
                          />

                          <Button
                            type="button"
                            variant="secondary"
                            className="w-full mt-2 border-dashed border"
                            onClick={() =>
                              handleAddNewCustom(currentRoom.room_id, index)
                            }
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Добавить свой предмет / Указать детали
                          </Button>
                        </div>
                      )}
                      </>}
                      {activeRoom && <RoomRecommendations name={activeRoom.name} details={currentRoom.details} equipment={getRoomEquipmentContext(activeRoom, [currentRoom]).equipment} residents={drafts.residentsData ?? residentsData} roomNames={premisesData?.rooms.map(room=>room.name)}/>}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          )}

          <ResponsivePanel
            title={editing?.isNew ? "Свой предмет" : "Детали предмета"}
            open={!!editing}
            onClose={saveDrawer}
            onOpenChange={(open) => { if (!open) requestClose(); }}
            persistedEditor={!!editing}
          >
            {editing && (
              <div className="p-4 space-y-5 overflow-y-auto max-h-[80vh]">
                {showEditorErrors && editorFeedback?.general && (
                  <p role="alert" className="text-sm text-error-foreground">{editorFeedback.general}</p>
                )}
                <div className="space-y-2">
                  <Label htmlFor="equipment-name">Название</Label>
                  <Input
                    {...fieldProps("name")}
                    placeholder="Например: Изголовье на заказ"
                    value={editing.name}
                    onChange={(e) =>
                      setEditing({ ...editing, name: e.target.value })
                    }
                  />
                  <EquipmentFieldError field="name" message={fieldError("name")} />
                </div>

                <div className="space-y-2">
                  <Label>Категория</Label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {CATEGORIES.map((cat) => (
                      <Button
                        key={cat}
                        type="button"
                        variant={
                          editing.category === cat ? "default" : "secondary"
                        }
                        size="sm"
                        className="text-xs h-7 rounded-full"
                        onClick={() =>
                          setEditing({ ...editing, category: cat })
                        }
                      >
                        {cat}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="equipment-quantity">Количество</Label>
                  <div className="grid w-full max-w-[184px] grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11"
                      aria-label="Уменьшить количество"
                      disabled={editing.quantity <= 1}
                      onClick={() => {
                        setNumberErrors(old => ({ ...old, quantity: undefined }));
                        setEditing({ ...editing, quantity: Math.max(1, editing.quantity - 1) });
                      }}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input
                      {...fieldProps("quantity")}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={editing.quantity}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const quantity = e.target.validity.badInput ? undefined : raw === "" ? 1 : readEquipmentNumber(raw);
                        if (quantity === undefined) {
                          setNumberErrors(old => ({ ...old, quantity: "Введите корректное число больше нуля." }));
                          return;
                        }
                        setNumberErrors(old => ({ ...old, quantity: undefined }));
                        setEditing({ ...editing, quantity });
                      }}
                      className="h-11 min-w-0 px-1 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="size-11"
                      aria-label="Увеличить количество"
                      onClick={() => {
                        setNumberErrors(old => ({ ...old, quantity: undefined }));
                        setEditing({ ...editing, quantity: editing.quantity + 1 });
                      }}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <EquipmentFieldError field="quantity" message={fieldError("quantity")} />
                </div>

                <div className="space-y-2">
                  <Label>Производитель / Бренд</Label>
                  <Input
                    value={editing.manufacturer}
                    onChange={(e) =>
                      setEditing({ ...editing, manufacturer: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="equipment-price">Ориентировочная цена (₽)</Label>
                  <Input
                    {...fieldProps("price")}
                    type="number"
                    min={0}
                    step="any"
                    value={editing.price}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const price = e.target.validity.badInput ? undefined : raw === "" ? "" : readEquipmentNumber(raw);
                      if (price === undefined) {
                        setNumberErrors(old => ({ ...old, price: "Введите корректную стоимость или очистите поле." }));
                        return;
                      }
                      setNumberErrors(old => ({ ...old, price: undefined }));
                      setEditing({ ...editing, price });
                    }}
                  />
                  <EquipmentFieldError field="price" message={fieldError("price")} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="equipment-url">Ссылка (URL)</Label>
                  <Input
                    {...fieldProps("url")}
                    type="url"
                    value={editing.url}
                    onChange={(e) =>
                      setEditing({ ...editing, url: e.target.value })
                    }
                  />
                  <EquipmentFieldError field="url" message={fieldError("url")} />
                </div>

                <div className="space-y-2">
                  <Label>Примечание</Label>
                  <Textarea
                    rows={3}
                    value={editing.description}
                    onChange={(e) =>
                      setEditing({ ...editing, description: e.target.value })
                    }
                  />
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
