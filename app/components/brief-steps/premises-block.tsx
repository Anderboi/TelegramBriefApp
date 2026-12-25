"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { roomList } from "@/lib/templates";
import { PremisesSchema, type PremisesFormValues } from "@/lib/schemas";
import { canUseStarterTemplate, detectRoomType, planRoomAdditions, roomGroups, roomTemplates } from "@/lib/brief-space";
import StyledSelect from "@/components/ui/styled-creatable-select";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import BriefBlockMain from "@/components/ui/brief-block-main";
import { useBriefStore } from "@/lib/store/briefStore";
import RemoveIconButton from "@/components/remove-icon-button";
import { GripVertical, Plus } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { cn } from "@/lib/utils";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface SortableRoomProps {
  id: string;
  index: number;
  form: UseFormReturn<PremisesFormValues>;
  options: typeof roomList;
  onName: (index: number, name: string) => void;
  onRemove: () => void;
}

function SortableRoom({ id, index, form, options, onName, onRemove }: SortableRoomProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <article ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
      className={cn("relative flex min-w-0 items-start gap-1 border-b border-border py-2 sm:gap-2 sm:rounded-lg sm:border sm:bg-card sm:p-2", isDragging && "shadow-md")}>
      <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
        aria-label={`Переместить помещение ${index + 1}`} className="flex size-11 shrink-0 touch-none cursor-grab items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
        <GripVertical aria-hidden="true" size={20} strokeWidth={1.75} />
      </button>
      <span className="hidden h-11 w-5 shrink-0 items-center justify-center font-mono text-xs text-muted-foreground sm:flex">{String(index + 1).padStart(2, "0")}</span>
      <FormField control={form.control} name={`rooms.${index}.name`} render={({ field }) => (
        <FormItem className="min-w-0 flex-1">
          <FormControl>
            <StyledSelect placeholder="Название помещения" aria-label={`Название помещения ${index + 1}`}
              options={options} onBlur={field.onBlur} value={field.value ? { label: field.value, value: field.value } : null}
              onChange={value => onName(index, value ?? "")} onCreateOption={value => onName(index, value.trim())} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />
      <RemoveIconButton label={`Удалить помещение ${index + 1}`} onClick={onRemove} />
    </article>
  );
}

export default function PremisesBlock({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const premisesData = useBriefStore(s => s.premisesData);
  const setPremisesData = useBriefStore(s => s.setPremisesData);
  const form = useBriefForm("premisesData", { resolver: zodResolver(PremisesSchema), mode: "onSubmit", defaultValues: premisesData ?? { rooms: [] } });
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name: "rooms" });
  const rooms = useWatch({ control: form.control, name: "rooms" }) ?? [];
  const [options, setOptions] = useState(() => {
    const values = new Map(roomList.map(option => [option.value, option]));
    for (const name of [...roomGroups.flatMap<string>(group => group.names), ...form.getValues("rooms").map(room => room.name)]) {
      if (name.trim() && !values.has(name)) values.set(name, { value: name, label: name });
    }
    return [...values.values()];
  });
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const namedCount = rooms.filter(room => room.name.trim()).length;
  const protectedIds = premisesData?.rooms.map(room => room.roomId) ?? [];
  const showTemplates = canUseStarterTemplate(rooms, protectedIds);

  function rememberNames(names: readonly string[]) {
    setOptions(previous => {
      const next = new Map(previous.map(option => [option.value, option]));
      for (const name of names) if (name.trim() && !next.has(name)) next.set(name, { label: name, value: name });
      return [...next.values()];
    });
  }
  function addRoom() {
    append({ roomId: uuidv4(), name: "", order: form.getValues("rooms").length + 1 }, { shouldFocus: false });
    form.clearErrors("rooms");
  }
  function applyTemplate(names: readonly string[]) {
    const current = form.getValues("rooms");
    // Recheck live form values so a repeated press cannot add a second template.
    if (!canUseStarterTemplate(current, protectedIds)) return;
    const plan = planRoomAdditions(current, names, uuidv4, false, protectedIds);
    rememberNames(names);
    for (const { index, room } of plan.fills) {
      form.setValue(`rooms.${index}`, room, { shouldDirty: true });
    }
    if (plan.appends.length) append(plan.appends, { shouldFocus: false });
    form.clearErrors("rooms");
  }
  function rename(index: number, name: string) {
    const old = form.getValues(`rooms.${index}`);
    const value = name.trim();
    if (old.name === value) return;
    rememberNames([value]);
    form.setValue(`rooms.${index}`, { ...old, name: value, type: detectRoomType(value) }, { shouldDirty: true });
    if (value) form.clearErrors(`rooms.${index}.name`);
  }
  function dragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = fields.findIndex(field => field.id === active.id);
    const to = fields.findIndex(field => field.id === over.id);
    if (from >= 0 && to >= 0) move(from, to);
  }
  function submit(data: PremisesFormValues) {
    const invalid = data.rooms.findIndex(room => !room.name.trim());
    if (invalid >= 0) {
      form.setError(`rooms.${invalid}.name`, { message: "Укажите название помещения" });
      return;
    }
    try {
      setPremisesData({ ...data, rooms: data.rooms.map((room, index) => ({ ...room, name: room.name.trim(), order: index + 1 })) });
      toast.success("Помещения сохранены");
      onNext();
    } catch (error) {
      console.error(error);
      toast.error("Не удалось сохранить помещения");
    }
  }
  const listError = form.formState.errors.rooms;
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="w-full min-w-0">
        <BriefBlockMain title="Пространство">
          <p className="-mt-3 text-sm leading-relaxed text-muted-foreground">Какие помещения вы хотите предусмотреть? Начните со списка комнат, а детали можно уточнить позже.</p>
          <section className="min-w-0 space-y-3" aria-label="Состав помещений">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">Ваши помещения <span className="ml-1 font-mono text-sm font-normal text-muted-foreground">{String(namedCount).padStart(2, "0")}</span></h3>
            </div>
            {showTemplates && (
              <section aria-label="Примеры состава квартиры" className="rounded-lg border border-border bg-card px-3 py-3 sm:px-4">
                <h4 className="text-base font-medium">Начните с примера</h4>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Готовый список можно изменить под себя.</p>
                <div className="mt-2 divide-y divide-border">
                  {roomTemplates.map(template => (
                    <button key={template.id} type="button" onClick={() => applyTemplate(template.names)}
                      className="flex min-h-11 w-full items-center gap-3 rounded-sm py-3 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{template.id === "studio" ? "Студия" : template.id === "oneBedroom" ? "Одна спальня" : "Две спальни"}</span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{template.id === "twoBedrooms" ? "Прихожая · Кухня-гостиная · 2 спальни · Ванная комната" : template.names.join(" · ")}</span>
                      </span>
                      <Plus aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                    </button>
                  ))}
                </div>
              </section>
            )}
            {fields.length ? (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={dragEnd}>
                <SortableContext items={fields.map(field => field.id)} strategy={verticalListSortingStrategy}>
                  <div className="sm:space-y-2">
                    {fields.map((room, index) => <SortableRoom key={room.id} id={room.id} index={index} form={form} options={options} onName={rename}
                      onRemove={() => { if (window.confirm("Удалить помещение? Связанные позиции отделки, оборудования и инженерии сохранятся для уточнения.")) remove(index); }} />)}
                  </div>
                </SortableContext>
              </DndContext>
            ) : null}
            <Button type="button" variant="outline" className="w-full" onClick={addRoom}>
              <Plus aria-hidden="true" strokeWidth={1.75} /> Добавить помещение
            </Button>
            <p className="text-sm text-muted-foreground">Выберите название из списка или введите своё. Одинаковые названия допустимы.</p>
            {(listError?.message || listError?.root?.message) && <p role="alert" className="text-sm text-destructive">{listError.message ?? listError.root?.message}</p>}
          </section>
        </BriefBlockMain>
        <BottomButtonBlock onBack={onBack} />
      </form>
    </Form>
  );
}
