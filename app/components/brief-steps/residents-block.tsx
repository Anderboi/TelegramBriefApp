"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Info,
  Coffee,
  Dumbbell,
  GraduationCap,
  Laptop,
  Music2,
  Plus,
  Users,
  Armchair,
  X,
  type LucideIcon,
} from "lucide-react";
import { useFieldArray, useWatch } from "react-hook-form";
import { Popover } from "radix-ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import BriefBlockMain from "@/components/ui/brief-block-main";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import RemoveIconButton from "@/components/remove-icon-button";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { useBriefStore } from "@/lib/store/briefStore";
import { cn } from "@/lib/utils";
import {
  ResidentsFormSchema,
  ResidentsSchema,
  type ResidentsDraft,
  type Habit,
  habits,
  habitKeys,
  petStatuses,
  getPetStatus,
  residentsAnswers,
  toResidentsDraft,
  heightInput,
  ageInput,
} from "@/lib/brief-lifestyle";

const icons: Record<Habit, LucideIcon> = {
  work: Laptop,
  study: GraduationCap,
  cooking: Coffee,
  guests: Users,
  reading: BookOpen,
  music: Music2,
  sport: Dumbbell,
  quiet: Armchair,
};

const habitHelp: Record<Habit, string> = {
  work: "Рабочее место с удобным столом, розетками, подходящим светом и возможностью проводить звонки без помех.",
  study:
    "Стол для занятий, регулируемый свет, хранение учебных материалов и тихое место для концентрации.",
  cooking:
    "Удобная рабочая поверхность, хранение продуктов и техники, хорошее освещение и вытяжка. Высоту столешницы подбирают с учётом роста и привычек тех, кто готовит.",
  guests:
    "Места для общения и совместных ужинов, дополнительные посадочные места, хранение посуды и возможность принимать гостей с ночёвкой, если это нужно.",
  reading:
    "Кресло или другое удобное место для чтения, локальный свет, книжные полки и небольшая поверхность для чашки или книги.",
  music:
    "Место для аудиосистемы или инструментов, хранение аксессуаров, розетки, а при необходимости — акустический комфорт и звукоизоляция.",
  sport:
    "Свободная зона для упражнений, хранение инвентаря, подходящее покрытие пола, вентиляция и достаточное пространство для движения.",
  quiet:
    "Уединённое место для отдыха, возможность закрыть дверь, мягкий свет и решения для снижения бытового шума.",
};

// Keep the help control separate from the checkbox label. Use the same
// Radix popover, semantic tokens and mobile target as the engineering step.
function HabitHelp({ habit, selected }: { habit: Habit; selected: boolean }) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={`Подробнее: ${habits[habit]}`}
          className={cn(
            "flex min-h-11 w-11 shrink-0 items-center justify-center rounded-r-lg border-l focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
            selected
              ? "border-current/20 hover:bg-primary-foreground/10"
              : "border-border text-muted-foreground hover:bg-accent",
          )}
        >
          <Info className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="end"
          sideOffset={8}
          collisionPadding={12}
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          className="z-50 w-72 max-w-[var(--radix-popover-content-available-width)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md outline-none"
        >
          <div className="flex items-start gap-2">
            <p id={titleId} className="flex-1 pt-1 text-sm font-medium">
              {habits[habit]}
            </p>
            <Popover.Close asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Закрыть пояснение"
                className="size-11 shrink-0 -mt-2 -mr-2"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Button>
            </Popover.Close>
          </div>
          <p
            id={descriptionId}
            className="text-sm leading-relaxed text-muted-foreground"
          >
            {habitHelp[habit]}
          </p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

type Topic = "household" | "habits" | "pets" | "comfort";
const topics: Topic[] = ["household", "habits", "pets", "comfort"];
const isCompact = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(max-width: 767px)").matches;

function TopicSection({
  topic,
  index,
  title,
  summary,
  expanded,
  onToggle,
  children,
}: {
  topic: Topic;
  index: string;
  title: string;
  summary: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section
      id={`lifestyle-${topic}`}
      className="min-w-0 scroll-mt-4 rounded-lg border border-border bg-card"
    >
      <h3>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-expanded={expanded}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex min-h-16 w-full items-center gap-3 rounded-lg px-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground hover:bg-accent sm:px-4"
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-md font-mono text-xs",
              expanded
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-foreground",
            )}
          >
            {index}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-base font-medium leading-snug sm:text-lg">
              {title}
            </span>
            <span className="mt-0.5 block text-xs font-normal leading-snug text-muted-foreground">
              {summary}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            strokeWidth={1.75}
            className={cn(
              "size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none",
              expanded && "rotate-180",
            )}
          />
        </button>
      </h3>
      <div
        id={`${id}-panel`}
        role="region"
        aria-labelledby={`${id}-trigger`}
        hidden={!expanded}
        className="space-y-4 border-t border-border p-3 sm:p-4"
      >
        {children}
      </div>
    </section>
  );
}

export default function ResidentsBlock({
  onNext,
  onBack,
}: {
  onNext: () => void;
  onBack: () => void;
}) {
  const residentsData = useBriefStore((s) => s.residentsData);
  const setResidentsData = useBriefStore((s) => s.setResidentsData);
  const form = useBriefForm("residentsData", {
    resolver: zodResolver(ResidentsFormSchema),
    defaultValues: toResidentsDraft(residentsData),
    mode: "onSubmit",
    shouldFocusError: false,
  });
  const { control } = form;
  const formRef = useRef<HTMLFormElement>(null);
  const [expanded, setExpanded] = useState<Topic[]>(() =>
    isCompact() ? ["household"] : [...topics],
  );
  const toggle = (topic: Topic) => {
    const opening = !expanded.includes(topic);
    setExpanded((previous) =>
      previous.includes(topic)
        ? previous.filter((item) => item !== topic)
        : isCompact()
          ? [topic]
          : [...previous, topic],
    );
    if (opening && isCompact())
      requestAnimationFrame(() => {
        document
          .getElementById(`lifestyle-${topic}`)
          ?.scrollIntoView({ block: "start", behavior: "auto" });
      });
  };
  const sectionProps = (topic: Topic) => ({
    topic,
    expanded: expanded.includes(topic),
    onToggle: () => toggle(topic),
  });
  const invalid = () => {
    // Only the numeric household inputs have validation rules in this form.
    setExpanded((previous) =>
      previous.includes("household") ? previous : ["household", ...previous],
    );
    requestAnimationFrame(() =>
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.focus(),
    );
  };
  const selectedHabits = useWatch({ control, name: "habits" });
  const notes = useWatch({
    control,
    name: ["habitNotes", "hobbies", "healthIssues"],
  });
  const adults = useFieldArray({ control, name: "adults" });
  const children = useFieldArray({ control, name: "children" });
  const [petStatus, hasPets] = useWatch({
    control,
    name: ["petStatus", "hasPets"],
  });
  const pets = getPetStatus({ petStatus, hasPets });
  const submit = (draft: ResidentsDraft) => {
    try {
      setResidentsData(ResidentsSchema.parse(residentsAnswers(draft)));
      onNext();
    } catch {
      toast.error(
        "Не удалось сохранить ответы. Проверьте данные и повторите попытку.",
      );
    }
  };

  return (
    <Form {...form}>
      <form
        ref={formRef}
        noValidate
        className="w-full min-w-0"
        onSubmit={(event) => form.handleSubmit(submit, invalid)(event)}
      >
        <BriefBlockMain title="Образ жизни">
          <p className="-mt-3 text-sm leading-relaxed text-muted-foreground">
            Расскажите, кто будет жить в доме и как вы проводите время.
            Отвечайте только на те вопросы, которые вам сейчас понятны.
          </p>
          <div className="space-y-3">
            <TopicSection
              {...sectionProps("household")}
              index="01"
              title="Кто будет жить дома?"
              summary={
                adults.fields.length || children.fields.length
                  ? `Взрослые: ${adults.fields.length} · дети: ${children.fields.length}`
                  : "Состав пока не указан"
              }
            >
              <p className="text-sm leading-relaxed text-muted-foreground">
                Рост помогает подобрать высоту кухонной столешницы, раковины и
                других поверхностей. Возраст помогает учесть потребности детей.
                Рост, пол и возраст можно уточнить позднее.
              </p>
              <section aria-label="Взрослые" className="min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-medium">
                    Взрослые{" "}
                    <span className="ml-1 font-mono text-sm text-muted-foreground">
                      {adults.fields.length}
                    </span>
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 shrink-0 px-3"
                    onClick={() =>
                      adults.append({ heightInput: "", gender: "" })
                    }
                    aria-label="Добавить взрослого"
                  >
                    <Plus aria-hidden="true" strokeWidth={1.75} />
                    Добавить
                  </Button>
                </div>
                {adults.fields.length > 0 && (
                  <div
                    aria-hidden="true"
                    className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_44px] gap-2 px-0.5 text-xs text-muted-foreground sm:grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_44px]"
                  >
                    <span className="hidden sm:block">№</span>
                    <span>Рост, см</span>
                    <span>Пол</span>
                    <span />
                  </div>
                )}
                {adults.fields.map((person, index) => (
                  <div
                    key={person.id}
                    className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_44px] items-start gap-2 border-b border-border pb-2 sm:grid-cols-[28px_minmax(0,1fr)_minmax(0,1fr)_44px]"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden h-11 items-center justify-center font-mono text-xs text-muted-foreground sm:flex"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <FormField
                      control={control}
                      name={`adults.${index}.heightInput`}
                      defaultValue={heightInput(person)}
                      render={({ field }) => (
                        <FormItem className="min-w-0 gap-1">
                          <FormLabel className="sr-only">
                            Взрослый {index + 1}: рост, см (необязательно)
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              value={field.value ?? ""}
                              type="text"
                              inputMode="decimal"
                              placeholder="175"
                              className="px-2 sm:px-3"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={control}
                      name={`adults.${index}.gender`}
                      render={({ field }) => (
                        <FormItem className="min-w-0 gap-1">
                          <FormLabel className="sr-only">
                            Взрослый {index + 1}: пол (необязательно)
                          </FormLabel>
                          <Select
                            value={field.value || "unspecified"}
                            onValueChange={(value) =>
                              field.onChange(
                                value === "unspecified" ? "" : value,
                              )
                            }
                          >
                            <FormControl>
                              <SelectTrigger
                                className="w-full min-w-0 gap-1 px-2 sm:px-3"
                                ref={field.ref}
                                onBlur={field.onBlur}
                              >
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="unspecified">
                                Не указан
                              </SelectItem>
                              <SelectItem value="male">Мужской</SelectItem>
                              <SelectItem value="female">Женский</SelectItem>
                              {field.value &&
                                !["male", "female", "unspecified"].includes(
                                  field.value,
                                ) && (
                                  <SelectItem value={field.value}>
                                    {field.value}
                                  </SelectItem>
                                )}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <RemoveIconButton
                      className="h-11 w-11"
                      label={`Удалить взрослого ${index + 1}`}
                      onClick={() => adults.remove(index)}
                    />
                  </div>
                ))}
              </section>
              <section
                aria-label="Дети"
                className="min-w-0 space-y-2 border-t border-border pt-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-medium">
                    Дети{" "}
                    <span className="ml-1 font-mono text-sm text-muted-foreground">
                      {children.fields.length}
                    </span>
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11 shrink-0 px-3"
                    onClick={() => children.append({ ageInput: "" })}
                    aria-label="Добавить ребёнка"
                  >
                    <Plus aria-hidden="true" strokeWidth={1.75} />
                    Добавить
                  </Button>
                </div>
                {children.fields.length > 0 && (
                  <div
                    aria-hidden="true"
                    className="grid grid-cols-[minmax(0,1fr)_44px] gap-2 px-0.5 text-xs text-muted-foreground sm:grid-cols-[28px_minmax(0,1fr)_44px]"
                  >
                    <span className="hidden sm:block">№</span>
                    <span>Возраст, лет</span>
                    <span />
                  </div>
                )}
                {children.fields.map((person, index) => (
                  <div
                    key={person.id}
                    className="grid grid-cols-[minmax(0,1fr)_44px] items-start gap-2 border-b border-border pb-2 sm:grid-cols-[28px_minmax(0,1fr)_44px]"
                  >
                    <span
                      aria-hidden="true"
                      className="hidden h-11 items-center justify-center font-mono text-xs text-muted-foreground sm:flex"
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <FormField
                      control={control}
                      name={`children.${index}.ageInput`}
                      defaultValue={ageInput(person)}
                      render={({ field }) => (
                        <FormItem className="min-w-0 gap-1">
                          <FormLabel className="sr-only">
                            Ребёнок {index + 1}: возраст, лет (необязательно)
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              value={field.value ?? ""}
                              type="text"
                              inputMode="decimal"
                              placeholder="8"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <RemoveIconButton
                      className="h-11 w-11"
                      label={`Удалить ребёнка ${index + 1}`}
                      onClick={() => children.remove(index)}
                    />
                  </div>
                ))}
                {children.fields.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Если ребёнку меньше года, укажите 0.
                  </p>
                )}
              </section>
              <FormField
                control={control}
                name="householdPending"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3 border-t border-border pt-3">
                    <FormControl>
                      <Checkbox
                        ref={field.ref}
                        checked={field.value === true}
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
                        onBlur={field.onBlur}
                      />
                    </FormControl>
                    <FormLabel className="cursor-pointer">
                      Состав жильцов пока не определён или может измениться
                    </FormLabel>
                  </FormItem>
                )}
              />
            </TopicSection>

            <TopicSection
              {...sectionProps("habits")}
              index="02"
              title="Повседневные занятия"
              summary={
                selectedHabits?.length
                  ? `Выбрано: ${selectedHabits.length}`
                  : "Можно выбрать несколько"
              }
            >
              <FormField
                control={control}
                name="habits"
                render={({ field }) => (
                  <fieldset className="min-w-0 space-y-3">
                    <legend className="sr-only">
                      Что вы любите делать дома?
                    </legend>
                    <p className="text-sm text-muted-foreground">
                      Выберите подходящие занятия. Значок информации открывает
                      подсказку.
                    </p>
                    <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-2">
                      {habitKeys.map((habit, index) => {
                        const selected = (field.value ?? []).includes(habit);
                        const Icon = icons[habit];
                        return (
                          <div key={habit} className="min-w-0">
                            <div
                              className={cn(
                                "flex min-w-0 items-stretch rounded-lg border",
                                selected
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-card text-card-foreground",
                              )}
                            >
                              <label className="relative min-w-0 flex-1 cursor-pointer rounded-l-lg">
                                <input
                                  ref={index === 0 ? field.ref : undefined}
                                  name={field.name}
                                  type="checkbox"
                                  value={habit}
                                  checked={selected}
                                  onBlur={field.onBlur}
                                  onChange={(e) =>
                                    field.onChange(
                                      e.target.checked
                                        ? [...(field.value ?? []), habit]
                                        : (field.value ?? []).filter(
                                            (item) => item !== habit,
                                          ),
                                    )
                                  }
                                  className="peer sr-only"
                                />
                                <span
                                  className={cn(
                                    "flex min-h-12 h-full items-center gap-2 rounded-l-lg p-2.5 text-sm font-medium leading-snug peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground",
                                    !selected && "hover:bg-accent",
                                  )}
                                >
                                  <Icon
                                    aria-hidden="true"
                                    className="size-5 shrink-0"
                                    strokeWidth={1.75}
                                  />
                                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                                    {habits[habit]}
                                  </span>
                                  {selected && (
                                    <Check
                                      aria-hidden="true"
                                      className="size-4 shrink-0"
                                      strokeWidth={1.75}
                                    />
                                  )}
                                </span>
                              </label>
                              <HabitHelp habit={habit} selected={selected} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </fieldset>
                )}
              />
            </TopicSection>

            <TopicSection
              {...sectionProps("comfort")}
              index="03"
              title="Привычки и комфорт"
              summary={
                notes.some((value) => value?.trim())
                  ? "Есть пожелания"
                  : "По желанию"
              }
            >
              <FormField
                control={control}
                name="habitNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Привычки и пожелания</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        placeholder="Например, один из нас работает до позднего вечера, а другой рано ложится спать."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="hobbies"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Другие увлечения</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        placeholder="Например, коллекционирование, рукоделие, настольные игры."
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={control}
                name="healthIssues"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Доступность и комфорт</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        value={field.value ?? ""}
                        placeholder="Например, сложно наклоняться, важно избегать порогов или резкого света."
                      />
                    </FormControl>
                    <FormDescription>
                      Необязательно сообщать диагнозы. Достаточно описать, что
                      сделать удобнее.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </TopicSection>

            <TopicSection
              {...sectionProps("pets")}
              index="04"
              title="Домашние животные"
              summary={pets ? petStatuses[pets] : "Пока не указано"}
            >
              <FormField
                control={control}
                name="petStatus"
                render={({ field }) => (
                  <fieldset className="min-w-0 space-y-3">
                    <legend className="mb-2 text-sm font-medium">
                      Есть ли домашние животные?
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {Object.entries(petStatuses).map(
                        ([key, label], index) => (
                          <label key={key} className="relative cursor-pointer">
                            <input
                              ref={index === 0 ? field.ref : undefined}
                              name={field.name}
                              type="radio"
                              value={key}
                              checked={pets === key}
                              onBlur={field.onBlur}
                              onChange={() => field.onChange(key)}
                              className="peer sr-only"
                            />
                            <span
                              className={cn(
                                "flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground",
                                pets === key
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-card hover:bg-accent",
                              )}
                            >
                              {label}
                              {pets === key && (
                                <Check
                                  aria-hidden="true"
                                  className="size-4"
                                  strokeWidth={1.75}
                                />
                              )}
                            </span>
                          </label>
                        ),
                      )}
                    </div>
                  </fieldset>
                )}
              />
              {pets === "yes" && (
                <FormField
                  control={control}
                  name="petDetails"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Что предусмотреть для питомцев?</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          value={field.value ?? ""}
                          placeholder="Например, место для кормления, лежанка, хранение корма."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </TopicSection>
          </div>
        </BriefBlockMain>
        <BottomButtonBlock onBack={onBack} />
      </form>
    </Form>
  );
}
