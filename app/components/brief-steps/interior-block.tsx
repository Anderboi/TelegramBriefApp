"use client";

import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useWatch } from "react-hook-form";
import { ChevronDown, Check, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { useBriefStore } from "@/lib/store/briefStore";
import { InteriorSchema, type InteriorFormValues } from "@/lib/brief-interior";
import { atmosphere, materials, palettes, normalizeInterior } from "@/lib/interior-options";
import { getInteriorHints, readInteriorGuidancePreference, writeInteriorGuidancePreference } from "@/lib/interior-guidance";
import BriefBlockMain from "@/components/ui/brief-block-main";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import { cn } from "@/lib/utils";

const groups = [
  {key:"atmosphere",title:"Атмосфера",description:"Каким должен ощущаться ваш дом?",options:atmosphere},
  {key:"palettes",title:"Цвет",description:"Какие цветовые сочетания вам ближе?",options:palettes},
  {key:"materials",title:"Материалы и фактуры",description:"Что вам нравится видеть и ощущать?",options:materials},
] as const;
type GroupKey = typeof groups[number]["key"];
type SectionKey = GroupKey | "notes";

export default function InteriorBlock({onNext,onBack}:{onNext:()=>void;onBack:()=>void}) {
  const saved = useBriefStore(s=>s.interiorData);
  const save = useBriefStore(s=>s.setInteriorData);
  const form = useBriefForm("interiorData", {resolver:zodResolver(InteriorSchema), defaultValues:saved ?? {}});
  const values = useWatch({control:form.control});
  const [showHints, setShowHints] = useState(readInteriorGuidancePreference);
  const hintLabelId = useId();
  const hintDescriptionId = useId();
  function toggleHints() {
    const next = !showHints;
    setShowHints(next);
    writeInteriorGuidancePreference(next);
  }
  const [opened,setOpened] = useState<SectionKey | null>("atmosphere");
  const toggle = (key:SectionKey) => setOpened(old=>old===key?null:key);
  function pick(key:GroupKey, option:string) {
    // The option and its field originate in the same static group.
    const current = (form.getValues(key) ?? []) as string[];
    const next = current.includes(option) ? current.filter(v=>v!==option) : [...current,option];
    switch (key) {
      case "atmosphere": form.setValue(key,next as NonNullable<InteriorFormValues["atmosphere"]>,{shouldDirty:true}); break;
      case "palettes": form.setValue(key,next as NonNullable<InteriorFormValues["palettes"]>,{shouldDirty:true}); break;
      case "materials": form.setValue(key,next as NonNullable<InteriorFormValues["materials"]>,{shouldDirty:true}); break;
    }
  }
  function submit(data:InteriorFormValues) {
    try { save(normalizeInterior(data)); toast.success("Пожелания сохранены"); onNext(); }
    catch { toast.error("Не удалось сохранить пожелания"); }
  }
  const sectionButton = "flex min-h-11 w-full items-center gap-3 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
  const choice = "flex min-h-11 items-center gap-2 rounded-md border px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
  const selected = "border-primary bg-primary text-primary-foreground";
  const unselected = "border-input bg-card text-card-foreground hover:bg-accent";
  const textarea = "min-h-20 w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-base text-card-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";
  return (
    <form onSubmit={form.handleSubmit(submit)} className="w-full min-w-0">
      <BriefBlockMain title="Образ интерьера">
        <p className="-mt-3 text-sm leading-relaxed text-muted-foreground">Расскажите, каким вы представляете свой дом. Опишите свои ощущения и предпочтения. Дизайнер поможет сформировать образ интерьера на основе ваших ответов и референсов.</p>
        <button type="button" role="switch" aria-checked={showHints} aria-labelledby={hintLabelId} aria-describedby={hintDescriptionId}
          onClick={toggleHints}
          className="flex min-h-11 w-full items-center gap-3 rounded-md py-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
          <Lightbulb aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.75}/>
          <span className="min-w-0 flex-1 space-y-1">
            <span id={hintLabelId} className="block text-sm font-medium">Показывать пояснения</span>
            <span id={hintDescriptionId} className="block text-sm leading-relaxed text-muted-foreground">Как выбранные предпочтения влияют на восприятие интерьера.</span>
          </span>
          <span aria-hidden="true" className={cn("relative h-6 w-10 shrink-0 rounded-full border border-input p-0.5", showHints ? "border-primary bg-primary" : "bg-muted")}>
            <span className={cn("block size-[18px] rounded-full", showHints ? "translate-x-4 bg-primary-foreground" : "bg-muted-foreground")}/>
          </span>
        </button>
        <div className="divide-y divide-border border-y border-border">
          {groups.map(group=>{
            const chosen = (values[group.key] ?? []) as string[];
            const active = opened===group.key;
            const hints = getInteriorHints(values, group.key, showHints);
            return <section key={group.key} className="min-w-0">
              <button type="button" className={sectionButton} aria-expanded={active} aria-controls={`interior-${group.key}`} onClick={()=>toggle(group.key)}>
                <span className="min-w-0 flex-1 text-base font-medium">{group.title}</span>
                {chosen.length>0&&<span className="text-xs tabular-nums text-muted-foreground">{chosen.length} выбрано</span>}
                <ChevronDown aria-hidden="true" strokeWidth={1.75} className={cn("size-5 shrink-0",active&&"rotate-180")}/>
              </button>
              <div id={`interior-${group.key}`} hidden={!active} className="space-y-3 pb-4">
                <p className="text-sm text-muted-foreground">{group.description}</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(group.options).map(([key,label])=>(
                    <button key={key} type="button" aria-pressed={chosen.includes(key)} className={cn(choice,chosen.includes(key)?selected:unselected)}
                      onClick={()=>pick(group.key,key)}>
                      {chosen.includes(key)&&<Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75}/>}{label}
                    </button>
                  ))}
                </div>
                {showHints && (
                  <div aria-live="polite" aria-atomic="false" className="space-y-2">
                    {hints.length > 0 && <div className="rounded-md bg-muted px-3 py-3">
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Lightbulb aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} /> Как это влияет на интерьер
                      </div>
                      <dl className="divide-y divide-border">
                        {hints.map(hint => <div key={hint.key} className="space-y-1 py-2 first:pt-0 last:pb-0">
                          <dt className="text-sm font-medium text-foreground">{hint.label}</dt>
                          <dd className="text-sm leading-relaxed text-muted-foreground">{hint.explanation}</dd>
                        </div>)}
                      </dl>
                    </div>}
                  </div>
                )}
              </div>
            </section>;
          })}
          <section className="min-w-0">
            <button type="button" className={sectionButton} aria-expanded={opened==="notes"} aria-controls="interior-notes" onClick={()=>toggle("notes")}>
              <span className="min-w-0 flex-1 text-base font-medium">Пожелания и референсы</span>
              <ChevronDown aria-hidden="true" strokeWidth={1.75} className={cn("size-5 shrink-0",opened==="notes"&&"rotate-180")}/>
            </button>
            <div id="interior-notes" hidden={opened!=="notes"} className="space-y-4 pb-4">
              <label className="block space-y-1.5 text-sm font-medium">Что вам нравится?<textarea {...form.register("likes")} className={textarea} rows={3} placeholder="Например, много естественного света и открытые книжные полки"/></label>
              <label className="block space-y-1.5 text-sm font-medium">Чего хотелось бы избежать?<textarea {...form.register("dislikes")} className={textarea} rows={3} placeholder="Например, глянцевые поверхности"/></label>
              <label className="block space-y-1.5 text-sm font-medium">Ссылки и пояснения к референсам<textarea {...form.register("references")} className={textarea} rows={4} placeholder="Вставьте ссылки или опишите понравившиеся интерьеры"/></label>
              <p className="text-xs leading-relaxed text-muted-foreground">Ссылки сохраняются в ТЗ как текст. Приложение не загружает изображения и не проверяет содержимое сайтов.</p>
            </div>
          </section>
        </div>
        <p className="text-sm text-muted-foreground">Все вопросы необязательны. Если вы пока не определились, можно продолжить.</p>
        {Object.keys(form.formState.errors).length>0&&<p role="alert" className="text-sm text-destructive">Проверьте ответы в разделе.</p>}
      </BriefBlockMain>
      <BottomButtonBlock onBack={onBack}/>
    </form>
  );
}
