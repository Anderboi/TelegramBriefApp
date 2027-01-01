"use client";
import { useId } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import type { ConstructionFormValues } from "@/lib/schemas";
import { finishPriorities, activeFinishPriorityKeys, legacyFinishPriorityKeys, toggleFinishPriority, countFinishPriorities, MAX_FINISH_PRIORITIES } from "@/lib/finish-options";

export default function FinishPreferences({ form }: { form: UseFormReturn<ConstructionFormValues> }) {
  const preferences = useWatch({control:form.control,name:"preferences"});
  const notesId = useId();
  const count = countFinishPriorities(preferences?.priorities);
  const legacy = legacyFinishPriorityKeys.filter(key=>preferences?.priorities?.includes(key));
  const atLimit = count >= MAX_FINISH_PRIORITIES;
  return <AccordionItem id="finish-priorities" value="preferences" className="rounded-lg border border-border bg-card px-4">
    <AccordionTrigger className="min-h-11 py-3 hover:no-underline">
      <span className="flex w-full items-center justify-between gap-2 pr-2 text-left">
        <span className="font-medium">Приоритеты отделки</span>
        <span className={`shrink-0 font-mono text-xs ${count > MAX_FINISH_PRIORITIES ? "text-destructive" : "text-muted-foreground"}`}>{count} / {MAX_FINISH_PRIORITIES}</span>
      </span>
    </AccordionTrigger>
    <AccordionContent className="space-y-4 pb-4 pt-1">
      <p className="text-sm leading-relaxed text-muted-foreground">Выберите до трёх наиболее важных свойств. Остальные тоже можно учитывать при выборе материалов.</p>
      <div aria-hidden="true" className="grid grid-cols-3 gap-1">
        {Array.from({length:MAX_FINISH_PRIORITIES},(_,i)=><span key={i} className={i<count?"h-1 rounded-sm bg-primary":"h-1 rounded-sm bg-muted"}/>)}
      </div>
      <div role="group" aria-label="Приоритеты отделки" className="grid gap-1.5 sm:grid-cols-2">
        {activeFinishPriorityKeys.map(key=>{
          const checked = preferences?.priorities?.includes(key) ?? false;
          return <Button key={key} type="button" variant={checked?"default":"outline"} aria-pressed={checked} disabled={atLimit && !checked}
            className="h-auto min-h-11 w-full justify-start whitespace-normal px-3 py-2 text-left"
            onClick={()=>{
              const current = form.getValues("preferences");
              form.setValue("preferences",{...current,priorities:toggleFinishPriority(current?.priorities,key)},{shouldDirty:true});
            }}>
            <span className="flex size-4 shrink-0 items-center justify-center">{checked&&<Check className="size-4" strokeWidth={1.75} aria-hidden="true"/>}</span>
            <span className="min-w-0">{finishPriorities[key]}</span>
          </Button>;
        })}
      </div>
      {legacy.length > 0 && <div className="space-y-2 rounded-md border border-border p-3">
        <p className="text-xs text-muted-foreground">Ранее выбранные свойства. Они учитываются в лимите трёх; можно снять их, чтобы выбрать новые.</p>
        {legacy.map(key=><Button key={key} type="button" variant="default" aria-pressed={true} className="h-auto min-h-11 w-full justify-start whitespace-normal px-3 py-2 text-left" onClick={()=>{
          const current = form.getValues("preferences");
          form.setValue("preferences",{...current,priorities:toggleFinishPriority(current?.priorities,key)},{shouldDirty:true});
        }}><Check className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true"/><span>{finishPriorities[key]}</span></Button>)}
      </div>}
      <p aria-live="polite" className={`text-xs ${count > MAX_FINISH_PRIORITIES ? "text-destructive" : "text-muted-foreground"}`}>{count > MAX_FINISH_PRIORITIES ? "Ранее выбрано больше трёх свойств. Снимите лишние перед подтверждением." : atLimit ? "Чтобы изменить выбор, отмените один из приоритетов." : "Не обязательно выбирать все три."}</p>
      <div className="space-y-2">
        <Label htmlFor={notesId}>Дополнительные пожелания</Label>
        <Textarea id={notesId} value={preferences?.notes??""} rows={3} placeholder="Например, пол, который не требует регулярного обновления покрытия"
          onChange={event=>form.setValue("preferences",{...form.getValues("preferences"),notes:event.target.value},{shouldDirty:true})}/>
      </div>
      <p className="text-xs text-muted-foreground">Необязательно. Можно оставить раздел без ответов.</p>
    </AccordionContent>
  </AccordionItem>;
}
