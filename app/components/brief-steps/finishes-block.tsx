"use client";
import { useState } from "react";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import DemolitionBlock from "./demolition-block";
import ConstructionInfoBlock from "./constructioninfo-block";

// The established demolition and construction forms retain their own draft and
// validation. They now share the fifth step rather than overwriting a section.
export default function FinishesBlock({onNext,onBack}:{onNext:()=>void;onBack:()=>void}) {
  const [part,setPart] = useState<1|2>(()=>{
    const s = useBriefStore.getState();
    if (s.editorDraft?.section === "constructionData") return 2;
    return s.demolitionData != null && s.drafts.demolitionData === undefined ? 2 : 1;
  });
  const move=(next:1|2)=>{
    const s=useBriefStore.getState();
    if (useBriefWriteStatus.getState().status === "error" || s.editorDraft) return;
    setPart(next); window.scrollTo(0,0);
  };
  return <div className="min-w-0 space-y-4">
    <div className="flex items-center justify-between border-b border-border pb-2 text-sm text-muted-foreground">
      <span>05 / Отделка</span><span>Часть {part} из 2 · {part===1?"Демонтаж":"Монтаж"}</span>
    </div>
    {part===1 ? <DemolitionBlock onNext={()=>move(2)} onBack={onBack}/> : <ConstructionInfoBlock onNext={onNext} onBack={()=>move(1)}/>}
  </div>;
}
