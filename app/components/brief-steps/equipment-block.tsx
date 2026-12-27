"use client";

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

import { EquipmentBlockFormValues, EquipmentBlockSchema, type Equipment } from "@/lib/schemas";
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

const QUICK_ADD_TEMPLATES = [
  { name: "Кровать", category: "Мебель" },
  { name: "Диван", category: "Мебель" },
  { name: "Шкаф", category: "Мебель" },
  { name: "Стол", category: "Мебель" },
  { name: "Стул", category: "Мебель" },
  { name: "Телевизор", category: "Техника" },
  { name: "Аккуст. сист.", category: "Техника" },
  { name: "Унитаз", category: "Сантехника" },
  { name: "Раковина", category: "Сантехника" },
  { name: "Ванна", category: "Сантехника" },
  { name: "Люстра", category: "Освещение" },
  { name: "Встр. светильник", category: "Освещение" },
  { name: "Трек", category: "Освещение" },
  { name: "Бра", category: "Освещение" },
];

interface EquipmentBlockProps {
  onNext: () => void;
  onBack: () => void;
}


export default function EquipmentBlock({
  onNext,
  onBack,
}: EquipmentBlockProps) {
  const { equipmentData, setEquipmentData, premisesData } = useBriefStore();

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
  const [expandedRoom, setExpandedRoom] = useState(editing?.roomId ?? "");
  const [roomTabs, setRoomTabs] = useState<Record<string, RoomDetailTab>>(() => editing ? {[editing.roomId]: "items"} : {});

  const requestClose = () => {
    if (editing && !window.confirm("Отменить изменения в этой карточке?")) return;
    setEditing(null);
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

  // --- ЛОГИКА БЫСТРОГО ДОБАВЛЕНИЯ ---
  const handleQuickAdd = (
    roomId: string,
    roomIndex: number,
    templateName: string,
    templateCategory: string,
  ) => {
    const currentEquipment =
      form.getValues(`rooms.${roomIndex}.equipment`) || [];

    // Ищем, есть ли уже такой предмет
    const existingItemIndex = currentEquipment.findIndex(
      (eq) => eq.name === templateName,
    );

    if (existingItemIndex >= 0) {
      // Если есть - просто плюсуем количество
      const updatedEquipment = currentEquipment.map((item, index) =>
        index === existingItemIndex
          ? { ...item, quantity: (item.quantity ?? 1) + 1 }
          : item,
      );
      form.setValue(`rooms.${roomIndex}.equipment`, updatedEquipment, {
        shouldDirty: true,
      });
    } else {
      // Если нет - добавляем новый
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
    }
  };
  // ----------------------------------

  const handleAddNewCustom = (roomId: string, roomIndex: number) => {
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
    if (!editing || !editing.name.trim()) return;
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
      id: editing.id,
      name: editing.name.trim(),
      room_id: editing.roomId,
      category: editing.category,
      quantity: Math.max(1, editing.quantity),
      manufacturer: editing.manufacturer.trim(),
      url: editing.url.trim(),
      price: editing.price !== "" ? Number(editing.price) : undefined,
      description: editing.description.trim(),
    };
    const equipment = editing.isNew
      ? [...currentEquipment, newItem]
      : currentEquipment.map((item) => item.id === editing.id ? newItem : item);
    applyEditorToForm("equipmentData", form, {
      ...values,
      rooms: values.rooms.map((room, index) => index === roomIndex ? { ...room, equipment } : room),
    });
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
                    <AccordionTrigger className="hover:no-underline py-4">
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
                                      className="flex items-start justify-between p-3 rounded-xl bg-secondary/20 border gap-3"
                                    >
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <p className="font-medium text-sm truncate">
                                            {item.name}
                                          </p>
                                          {(item.quantity ?? 1) > 1 && (
                                            <span className="text-xs bg-secondary px-1.5 py-0.5 rounded text-muted-foreground whitespace-nowrap">
                                              × {item.quantity} шт.
                                            </span>
                                          )}
                                        </div>
                                        {(item.manufacturer || item.price) && (
                                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                            {item.manufacturer}
                                            {item.price
                                              ? ` — ${item.price} ₽`
                                              : ""}
                                          </p>
                                        )}
                                      </div>
                                      <div className="flex shrink-0 gap-1">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-muted-foreground hover:text-primary"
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
                                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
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
                          <Label className="text-xs text-muted-foreground">
                            Быстрое добавление (кликните, чтобы добавить +1)
                          </Label>
                          <div className="flex flex-wrap gap-1.5">
                            {QUICK_ADD_TEMPLATES.map((template) => (
                              <Button
                                key={template.name}
                                type="button"
                                variant="outline"
                                size="sm"
                                className="text-xs h-7 rounded-full bg-background"
                                onClick={() =>
                                  handleQuickAdd(
                                    currentRoom.room_id,
                                    index,
                                    template.name,
                                    template.category,
                                  )
                                }
                              >
                                <Plus className="h-3 w-3 mr-1" />
                                {template.name}
                              </Button>
                            ))}
                          </div>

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
            isSaveDisabled={!editing?.name.trim()}
          >
            {editing && (
              <div className="p-4 space-y-5 overflow-y-auto max-h-[80vh]">
                <div className="space-y-2">
                  <Label>Название</Label>
                  <Input
                    placeholder="Например: Изголовье на заказ"
                    value={editing.name}
                    onChange={(e) =>
                      setEditing({ ...editing, name: e.target.value })
                    }
                  />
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
                  <Label>Количество</Label>
                  <div className="flex items-center gap-3 w-32">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 shrink-0 rounded-lg"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          quantity: Math.max(1, editing.quantity - 1),
                        })
                      }
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input
                      type="number"
                      value={editing.quantity}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          quantity: Math.max(1, parseInt(e.target.value) || 1),
                        })
                      }
                      className="text-center h-9"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 shrink-0 rounded-lg"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          quantity: editing.quantity + 1,
                        })
                      }
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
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
                  <Label>Ориентировочная цена (₽)</Label>
                  <Input
                    type="number"
                    value={editing.price}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        price:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Ссылка (URL)</Label>
                  <Input
                    type="url"
                    value={editing.url}
                    onChange={(e) =>
                      setEditing({ ...editing, url: e.target.value })
                    }
                  />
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
