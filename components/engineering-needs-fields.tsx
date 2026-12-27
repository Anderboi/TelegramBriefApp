"use client";

import { useId } from "react";
import { Check, Info, Lightbulb, X } from "lucide-react";
import { Popover } from "radix-ui";
import { engineeringExplanations } from "@/lib/engineering-explanations";
import EngineeringRecommendations from "@/components/engineering-recommendations";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { engineeringGroups, engineeringHints, toggleEngineeringNeed, type EngineeringContext, type EngineeringNeeds, type EngineeringNeedKey } from "@/lib/engineering-options";

// Separate controls: opening help must not toggle the actual answer.
function NeedOption({ item, selected, onToggle }: {
  item: { id: EngineeringNeedKey; label: string };
  selected: boolean;
  onToggle: () => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  return <div className="inline-flex min-w-0 max-w-full items-stretch">
    <Button type="button" aria-pressed={selected} variant={selected ? "default" : "outline"}
      className="min-h-11 h-auto min-w-0 flex-1 shrink rounded-r-none whitespace-normal px-3 py-2 text-left text-sm"
      onClick={onToggle}>
      {selected && <Check className="size-4 shrink-0" aria-hidden="true"/>}{item.label}
    </Button>
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button type="button" variant={selected ? "default" : "outline"} size="icon"
          aria-label={`Подробнее: ${item.label}`}
          className="-ml-px min-h-11 min-w-11 h-auto w-11 shrink-0 rounded-l-none px-0">
          <Info className="size-4" strokeWidth={1.75} aria-hidden="true"/>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content side="bottom" align="end" sideOffset={8} collisionPadding={12}
          aria-labelledby={titleId} aria-describedby={descriptionId}
          className="z-50 w-72 max-w-[var(--radix-popover-content-available-width)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto rounded-lg border border-border bg-popover p-3 text-popover-foreground shadow-md outline-none">
          <div className="flex items-start gap-2">
            <p id={titleId} className="flex-1 text-sm font-medium pt-1">{item.label}</p>
            <Popover.Close asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Закрыть пояснение" className="size-11 shrink-0 -mt-2 -mr-2">
                <X className="size-4" strokeWidth={1.75} aria-hidden="true"/>
              </Button>
            </Popover.Close>
          </div>
          <p id={descriptionId} className="text-sm leading-relaxed text-muted-foreground">{engineeringExplanations[item.id]}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  </div>;
}

export default function EngineeringNeedsFields({ needs, context, onChange }: {
  needs?: EngineeringNeeds;
  context: EngineeringContext;
  onChange: (next: EngineeringNeeds) => void;
}) {
  const selected = new Set(needs?.selected ?? []);
  const hints = engineeringHints(context);
  return <section className="space-y-3" aria-label="Пожелания к комфорту">
    <h2 className="text-base font-medium">Пожелания к комфорту</h2>
    <p className="text-sm text-muted-foreground">Выберите то, что важно в повседневной жизни. Нажмите на значок информации, чтобы узнать, что означает каждый вариант. Конкретные системы подбираются со специалистом.</p>
    <Accordion type="single" collapsible className="w-full space-y-2">
      {engineeringGroups.map(group => {
        const count = group.items.filter(item => selected.has(item.id)).length;
        return <AccordionItem key={group.id} value={group.id} className="rounded-lg border border-border bg-card px-3 sm:px-4">
          <AccordionTrigger className="-mx-3 sm:-mx-4 px-3 sm:px-4 rounded-t-lg rounded-b-none data-[state=closed]:rounded-b-lg py-4">
            <span className="flex-1 text-left">{group.label}</span>
            {count > 0 && <span className="text-xs tabular-nums text-muted-foreground">{count} выбрано</span>}
          </AccordionTrigger>
          <AccordionContent className="space-y-3 pt-2 pb-4">
            {hints[group.id] && <div className="flex gap-2 text-sm text-muted-foreground"><Lightbulb className="size-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true"/><p>{hints[group.id]}</p></div>}
            <div className="flex flex-wrap gap-2" role="group" aria-label={group.label}>
              {group.items.map(item => <NeedOption key={item.id} item={item} selected={selected.has(item.id)}
                onToggle={()=>onChange(toggleEngineeringNeed(needs,item.id))}/>)}
            </div>
          </AccordionContent>
        </AccordionItem>;
      })}
    </Accordion>
    <EngineeringRecommendations context={context} needs={needs}/>
    <details className="rounded-lg border border-border px-3 bg-card">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Дополнительные пожелания{needs?.notes?.trim()?' · заполнено':''}</summary>
      <div className="space-y-2 pb-3">
        <Label htmlFor="engineering-needs-notes">Пожелания по помещениям и другие уточнения</Label>
        <Textarea id="engineering-needs-notes" rows={3} placeholder="Например, прохладнее в спальне, мягкий свет в гостиной, зарядка рядом с кроватью" value={needs?.notes??''} onChange={e=>onChange({...needs,notes:e.target.value})}/>
      </div>
    </details>
  </section>;
}
