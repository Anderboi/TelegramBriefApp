"use client";

import { useId, useState } from "react";
import { useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { useBriefStore } from "@/lib/store/briefStore";
import { DemolitionSchema, type DemolitionType } from "@/lib/schemas";
import { changeKeys, changeQuestions, changeDecisions, partitionStates, partitionLabels, occupancyStates, occupancyLabels, planningProfile, visiblePlanningKeys, readChangeDecision, type ChangeDecision } from "@/lib/planning-options";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import BriefBlockMain from "@/components/ui/brief-block-main";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import { toast } from "sonner";

const selectClass = "min-h-11 w-full rounded-md border border-input bg-card px-3 text-base text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

export default function DemolitionBlock({onNext,onBack}:{onNext:()=>void;onBack:()=>void}) {
  const id = useId();
  const condition = useBriefStore(s=>(s.drafts.commonData ?? s.commonData)?.condition);
  const demolitionData = useBriefStore(s=>s.demolitionData);
  const setDemolitionData = useBriefStore(s=>s.setDemolitionData);
  const form = useBriefForm("demolitionData", {resolver:zodResolver(DemolitionSchema), defaultValues:demolitionData ?? {}, mode:"onSubmit"});
  const data = useWatch({control:form.control}) as DemolitionType;
  const [showAll,setShowAll] = useState(false);
  const profile = planningProfile(condition);
  const keys = visiblePlanningKeys(condition,data);
  const visible = showAll ? [...keys,...changeKeys.filter(key=>!keys.includes(key))] : keys;
  const submit = (values:DemolitionType) => {
    try { setDemolitionData(values); onNext(); }
    catch { toast.error("Не удалось сохранить пожелания"); }
  };
  return <form onSubmit={form.handleSubmit(submit,()=>toast.error("Проверьте ответы в разделе"))} className="min-w-0 w-full">
    <BriefBlockMain title="Планировка и демонтаж">
      <div className="-mt-3 space-y-2">
        <p className="text-sm leading-relaxed text-muted-foreground">Состояние объекта: <span className="font-medium text-foreground">{profile.title}</span></p>
        <p className="text-sm leading-relaxed text-muted-foreground">{profile.description} Все вопросы необязательны.</p>
      </div>
      <section className="divide-y divide-border rounded-lg border border-border bg-card px-3 sm:px-4" aria-label="Пожелания к планировке и существующим элементам">
        {(condition === "bare" || (data.partitionState && data.partitionState !== "unset") || showAll) && <div className="space-y-2 py-3">
          <label htmlFor={`${id}-partitions`} className="block text-sm font-medium">Какие перегородки уже есть?</label>
          <select id={`${id}-partitions`} className={selectClass} value={data.partitionState ?? "unset"} onChange={event=>{
            const next = partitionStates.find(v=>v===event.target.value);
            if (next) form.setValue("partitionState",next,{shouldDirty:true});
          }}>{(["unset", ...partitionStates.filter(v=>v!=="unset")] as const).map(v=><option key={v} value={v}>{partitionLabels[v as keyof typeof partitionLabels]}</option>)}</select>
        </div>}
        {visible.map(key=>{
          const q=changeQuestions[key]; const value=readChangeDecision(data,key);
          return <div key={key} className="space-y-2 py-3">
            <label htmlFor={`${id}-${key}`} className="block text-sm font-medium">{q.label}</label>
            <select id={`${id}-${key}`} className={selectClass} value={value} onChange={event=>{
              const next=event.target.value as ChangeDecision;
              if(changeDecisions.includes(next)) form.setValue("changeDecisions",{...form.getValues("changeDecisions"),[key]:next},{shouldDirty:true});
            }}>
              <option value="unset">Не указано</option><option value="change">{q.yes}</option><option value="keep">{q.no}</option><option value="discuss">Обсудить с дизайнером</option>
            </select>
            {(value==="change"||value==="discuss")&&<div className="space-y-1">
              <label htmlFor={`${id}-${key}-note`} className="block text-xs text-muted-foreground">Что хотелось бы изменить или обсудить?</label>
              <Textarea id={`${id}-${key}-note`} value={data[q.note]??""} onChange={event=>form.setValue(q.note,event.target.value,{shouldDirty:true})} placeholder={q.placeholder} rows={2}/>
            </div>}
          </div>;
        })}
        {(condition === "livedIn" || (data.occupancyDuringRepair && data.occupancyDuringRepair !== "unset") || showAll) && <div className="space-y-2 py-3">
          <label htmlFor={`${id}-occupancy`} className="block text-sm font-medium">Планируете жить в этом жилье во время ремонта?</label>
          <select id={`${id}-occupancy`} className={selectClass} value={data.occupancyDuringRepair ?? "unset"} onChange={event=>{
            const next=occupancyStates.find(v=>v===event.target.value);
            if(next) form.setValue("occupancyDuringRepair",next,{shouldDirty:true});
          }}>{(["unset", ...occupancyStates.filter(v=>v!=="unset")] as const).map(v=><option key={v} value={v}>{occupancyLabels[v]}</option>)}</select>
        </div>}
      </section>
      <Button type="button" variant="ghost" className="min-h-11 w-full" aria-expanded={showAll} onClick={()=>setShowAll(v=>!v)}>{showAll?"Скрыть дополнительные вопросы":"Показать дополнительные вопросы"}</Button>
      <section className="space-y-3">
        <label htmlFor={`${id}-preserve`} className="block text-sm font-medium">Что важно сохранить?</label>
        <Textarea id={`${id}-preserve`} value={data.preserveNotes??""} onChange={event=>form.setValue("preserveNotes",event.target.value,{shouldDirty:true})} placeholder="Например, дверь или существующие покрытия" rows={2}/>
        <label htmlFor={`${id}-condition`} className="block text-sm font-medium">Дополнительные сведения об объекте</label>
        <Textarea id={`${id}-condition`} value={data.conditionNotes??""} onChange={event=>form.setValue("conditionNotes",event.target.value,{shouldDirty:true})} placeholder={condition === "bare" ? "Например, какие стены уже возведены" : condition === "prepared" ? "Например, стяжка и штукатурка уже выполнены" : condition === "livedIn" ? "Например, следы протечек или изношенные покрытия" : condition === "finished" ? "Например, покрытие и двери от застройщика" : "Что уже выполнено, что вызывает сомнения?"} rows={2}/>
      </section>
      <p className="text-xs leading-relaxed text-muted-foreground">Это пожелания к проекту, а не утверждённый перечень строительных работ. Возможность изменений проверит специалист.</p>
    </BriefBlockMain>
    <BottomButtonBlock onBack={onBack}/>
  </form>;
}
