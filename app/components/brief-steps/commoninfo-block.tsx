"use client";

import { useRef } from "react";
import { useController, useFormContext, useWatch } from "react-hook-form";
import { Building2, Check, House, HousePlus, PanelsTopLeft, type LucideIcon } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Form, FormField, FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { MaskedPhoneInput } from "@/components/ui/phone-input";
import { Textarea } from "@/components/ui/textarea";
import FormBlock from "@/components/ui/formblock";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import BriefBlockMain from "@/components/ui/brief-block-main";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { useBriefStore } from "@/lib/store/briefStore";
import {
  ObjectFormSchema, type ObjectDraft, objectAnswers, homes, conditions, purposes, budgets,
} from "@/lib/brief-object";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = {
  apartment: Building2, house: House, townhouse: PanelsTopLeft, other: HousePlus,
};
const captions: Record<string, string> = {
  bare: "Голые стены и перекрытия",
  prepared: "Стены и пол выровнены, осталось выбрать покрытия",
  finished: "Уже есть покрытия на полу и стенах",
  livedIn: "Хотим обновить всё или часть интерьера",
};

type Choice = "objectType" | "condition" | "purpose" | "budget";

function Choices({ name, title, options }: {
  name: Choice;
  title: string;
  options: Record<string, string>;
}) {
  const { control } = useFormContext<ObjectDraft>();
  const { field, fieldState: { error } } = useController({ control, name });
  const isHome = name === "objectType";
  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-lg font-semibold leading-snug">{title}</legend>
      <div className={cn("grid gap-2 sm:grid-cols-2", isHome && "grid-cols-2 sm:grid-cols-4")}>
        {Object.entries(options).map(([key, label], index) => {
          const Icon = isHome ? icons[key] : undefined;
          const selected = field.value === key;
          return (
            <label key={key} className="relative min-w-0 cursor-pointer">
              <input
                type="radio" name={name} value={key} checked={selected}
                ref={index === 0 ? field.ref : undefined}
                onChange={() => field.onChange(key)} onBlur={field.onBlur}
                aria-invalid={!!error}
                aria-describedby={error ? name + "-error" : undefined}
                className="peer sr-only"
              />
              <span className={cn(
                "flex h-full min-h-12 gap-2 rounded-lg border border-input bg-card p-3 text-card-foreground",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground",
                isHome ? "flex-col justify-between gap-4" : "items-center",
                selected ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                error && "border-destructive peer-focus-visible:outline-destructive",
              )}>
                {Icon && <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />}
                <span className="min-w-0 flex-1 self-stretch content-center text-[15px] font-medium leading-snug [overflow-wrap:anywhere]">
                  {label}
                  {name === "condition" && captions[key] && (
                    <span className={cn("mt-1 block text-sm font-normal", !selected && "text-muted-foreground")}>
                      {captions[key]}
                    </span>
                  )}
                </span>
                {selected && <Check aria-hidden="true" className={cn("size-5 shrink-0", isHome && "absolute right-3 top-3")} strokeWidth={1.75} />}
              </span>
            </label>
          );
        })}
      </div>
      {error && <p role="alert" id={name + "-error"} className="mt-2 text-sm text-destructive">{error.message}</p>}
    </fieldset>
  );
}

type TextKey = Exclude<keyof ObjectDraft, Choice | "area" | "areaUnknown" | "hideDetails">;

function Answer({ name, label, placeholder, autoComplete }: {
  name: TextKey; label: string; placeholder?: string; autoComplete?: string;
}) {
  const { control, getValues } = useFormContext<ObjectDraft>();
  const date = name === "startDate" || name === "finalDate";
  const area = getValues("area");
  const fallback = name === "areaInput" && area && area > 0 ? String(area).replace(".", ",") : "";
  return (
    <FormField control={control} name={name} defaultValue={fallback} render={({ field }) => (
      <FormItem className="min-w-0 content-start">
        <FormLabel>{label}</FormLabel>
        <FormControl>
          {name === "phone" ? (
            <MaskedPhoneInput {...field} value={field.value || undefined} autoComplete="tel"
              onChange={(value) => field.onChange(value ?? "")} />
          ) : name === "goal" ? (
            <Textarea {...field} value={field.value ?? ""} placeholder={placeholder} />
          ) : (
            <Input {...field} value={field.value ?? ""} placeholder={placeholder} autoComplete={autoComplete}
              type={date ? "date" : name === "email" ? "email" : "text"}
              inputMode={name === "areaInput" ? "decimal" : name === "budgetAmount" ? "numeric" : undefined} />
          )}
        </FormControl>
        <FormMessage />
      </FormItem>
    )} />
  );
}

const detailsKeys = ["clientSurname", "clientName", "clientPatronymic", "email", "phone", "address", "contractNumber"] as const;

export default function CommonInfoBlock({ onNext }: { onNext: () => void }) {
  const commonData = useBriefStore((s) => s.commonData);
  const setCommonData = useBriefStore((s) => s.setCommonData);
  const details = useRef<HTMLDetailsElement>(null);
  const dates = useRef<HTMLDetailsElement>(null);
  const form = useBriefForm("commonData", {
    resolver: zodResolver(ObjectFormSchema),
    defaultValues: commonData ?? {},
    mode: "onSubmit",
  });
  const [home, areaUnknown, budget] = useWatch({
    control: form.control, name: ["objectType", "areaUnknown", "budget"],
  });

  const [startDate, finalDate, hideDetails] = useWatch({
    control: form.control, name: ["startDate", "finalDate", "hideDetails"],
  });
  const hasDetails = useWatch({ control: form.control, name: detailsKeys })
    .some((value) => value?.trim() && value !== "+7");

  const submit = (data: ObjectDraft) => {
    try {
      setCommonData(objectAnswers(data));
      onNext();
    } catch {
      toast.error("Не удалось сохранить ответы. Попробуйте ещё раз.");
    }
  };

  return (
    <Form {...form}>
      <form noValidate className="w-full min-w-0" onSubmit={(event) => form.handleSubmit(submit, (errors) => {
        if (details.current && detailsKeys.some((key) => errors[key])) details.current.open = true;
        if (dates.current && (errors.startDate || errors.finalDate)) dates.current.open = true;
      })(event)}>
        <BriefBlockMain title="Объект">
          <p className="-mt-4 text-sm leading-relaxed text-muted-foreground">
            Начните с типа жилья и площади. Остальные вопросы можно пропустить.
          </p>
          <Choices name="objectType" title="Что вы обустраиваете?" options={homes} />
          {home === "other" && <Answer name="otherType" label="Как назвать объект?" placeholder="Например, студия в мансарде" />}
          <FormBlock title="Какая площадь жилья?">
            <div className="grid items-start gap-1 sm:grid-cols-2 sm:gap-4">
              {!areaUnknown && <Answer name="areaInput" label="Общая площадь, м²" placeholder="Например, 64,5" />}
              <label className={cn("flex min-h-11 cursor-pointer items-center gap-3 text-sm", !areaUnknown && "sm:mt-6")}>
                <input type="checkbox" className="size-5 shrink-0 accent-primary" {...form.register("areaUnknown")} />
                Пока не знаю площадь
              </label>
            </div>
          </FormBlock>
          <Choices name="condition" title="В каком состоянии жильё?" options={conditions} />
          <Choices name="purpose" title="Как будете использовать жильё?" options={purposes} />
          <Answer name="goal" label="Что хочется изменить в первую очередь?"
            placeholder="Например, хочу работать дома, пока дети играют в соседней комнате" />
          <Choices name="budget" title="Есть ли ориентир по бюджету ремонта?" options={budgets} />
          {budget === "amount" && (
            <div className="grid gap-3">
              <Answer name="budgetAmount" label="Примерная сумма, ₽" placeholder="Например, 3 500 000" />
              <Answer name="budgetScope" label="Что входит в эту сумму?" placeholder="Например, работы и материалы" />
            </div>
          )}
          <FormBlock title="Какие сроки для вас важны?">
            <Answer name="timing" label="Пожелания по срокам" placeholder="Например, переезд к сентябрю" />
            <details ref={dates} className="min-w-0">
              <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
                Даты начала и окончания проекта
                {(startDate || finalDate) && (
                  <span className="ml-2 inline-block font-normal text-muted-foreground">
                    {[startDate && "с " + startDate.split("-").reverse().join("."),
                      finalDate && "до " + finalDate.split("-").reverse().join(".")].filter(Boolean).join(" ")}
                  </span>
                )}
              </summary>
              <div className="grid gap-3 sm:grid-cols-2">
                <Answer name="startDate" label="Начало проекта" />
                <Answer name="finalDate" label="Окончание проекта" />
              </div>
            </details>
          </FormBlock>
          <details ref={details} className="min-w-0 border-t border-border pt-2">
            <summary className="min-h-11 cursor-pointer py-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
              Контакты, адрес и договор <span className="text-sm font-normal text-muted-foreground">· {hasDetails ? (hideDetails ? "скрыты в PDF" : "войдут в PDF") : "необязательно"}</span>
            </summary>
            <div className="grid min-w-0 gap-4 pt-2">
              <p className="text-sm text-muted-foreground">
                Заполните, если эти данные нужны в задании. Они сохранятся в редактируемом файле Brief.
              </p>
              <div className="grid min-w-0 gap-3 sm:grid-cols-2">
                <Answer name="clientName" label="Имя" autoComplete="given-name" />
                <Answer name="clientSurname" label="Фамилия" autoComplete="family-name" />
                <Answer name="clientPatronymic" label="Отчество" autoComplete="additional-name" />
                <Answer name="phone" label="Телефон" />
                <Answer name="email" label="Электронная почта" autoComplete="email" />
                <Answer name="contractNumber" label="Номер договора" />
              </div>
              <Answer name="address" label="Адрес объекта" />
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className="size-5 shrink-0 accent-primary" {...form.register("hideDetails")} />
                Скрыть контакты, адрес и номер договора в PDF
              </label>
            </div>
          </details>
          <BottomButtonBlock submitText="Перейти к жильцам" />
        </BriefBlockMain>
      </form>
    </Form>
  );
}
