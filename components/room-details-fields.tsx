"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Slider } from "radix-ui";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { roomAreaError, roomAreaLabel, compactRoomAreaSlider, areaFromSlider, clearRoomArea, roomDetailChoices, type RoomDetails } from "@/lib/room-details";

export type RoomDetailTab = "main" | "storage" | "items";

function RoomArea({ id, data, legacyArea, update }: {
  id: string; data: RoomDetails; legacyArea?: number; update: (patch: Partial<RoomDetails>) => void;
}) {
  const [extraUpper, setExtraUpper] = useState(() => compactRoomAreaSlider(data, legacyArea).upper);
  const slider = compactRoomAreaSlider(data, legacyArea, extraUpper);
  const label = roomAreaLabel(data, legacyArea);
  const error = roomAreaError(data);
  const format = (n: number) => String(n).replace('.', ',');
  return <div className="min-w-0 space-y-1" role="group" aria-labelledby={`${id}-area-label`}>
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-2">
      <span id={`${id}-area-label`} className="text-sm font-medium">Площадь, м²</span>
      <div className="flex items-center gap-2">
        <span className="text-sm tabular-nums text-muted-foreground">{label ?? (error ? 'Требует уточнения' : 'Не указана')}</span>
        {(label || error) && <Button type="button" variant="ghost" className="min-h-11 px-2 text-xs text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground" onClick={()=>update(clearRoomArea())} aria-label="Сбросить площадь">Сбросить</Button>}
      </div>
    </div>
    <Slider.Root className="relative flex h-11 w-full touch-none select-none items-center" value={slider.values} min={slider.lower} max={slider.upper} step={slider.step} minStepsBetweenThumbs={0} onValueChange={values=>{const patch=areaFromSlider(values);if(patch)update(patch);}}>
      <Slider.Track className="relative h-1.5 grow rounded-sm bg-muted-foreground/30">
        <Slider.Range className={`absolute h-full rounded-sm bg-primary ${label ? '' : 'opacity-25'}`}/>
      </Slider.Track>
      {(['Нижняя граница площади','Верхняя граница площади'] as const).map((name,i)=><Slider.Thumb key={name} aria-label={name} aria-valuetext={`${format(slider.values[i])} м²`} aria-describedby={error?`${id}-area-error`:undefined} className="relative block size-11 cursor-ew-resize rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-foreground after:absolute after:inset-[8px] after:rounded-full after:border-2 after:border-foreground after:bg-card after:content-['']"/>)}
    </Slider.Root>
    <div className="flex items-center justify-between px-1 text-xs tabular-nums text-muted-foreground" aria-hidden="true"><span>{format(slider.lower)}</span><span>{format(Math.round((slider.lower+slider.upper)/2))}</span><span>{format(slider.upper)} м²</span></div>
    {slider.values[1] >= slider.upper && label && <Button type="button" variant="ghost" className="min-h-11 px-2 text-xs text-muted-foreground" onClick={()=>setExtraUpper(slider.upper+60)}>Увеличить диапазон</Button>}
    {error && <p id={`${id}-area-error`} className="text-sm text-destructive" role="status">Уточните площадь ползунками или сбросьте её.</p>}
  </div>;
}

export default function RoomDetailsFields({ name, id, details, legacyArea, tab, onChange }: {
  name: string; id: string; details?: RoomDetails; legacyArea?: number; tab: RoomDetailTab;
  onChange: (next: RoomDetails) => void;
}) {
  const data = details ?? {};
  const update = (patch: Partial<RoomDetails>) => onChange({ ...data, ...patch });
  const choices = (kind: 'scenarios' | 'storage', label: string) => {
    const chosen = data[kind] ?? [];
    return <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {roomDetailChoices(name,kind,chosen).map(option => {
          const selected = chosen.includes(option);
          return <Button key={option} type="button" aria-pressed={selected} variant={selected?'default':'outline'} className="min-h-11 h-auto max-w-full whitespace-normal rounded-md px-3 py-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground" onClick={()=>update({[kind]:selected?chosen.filter(v=>v!==option):[...chosen,option]})}>
            {selected && <Check className="size-4 shrink-0" aria-hidden="true"/>}{option}
          </Button>;
        })}
      </div>
    </fieldset>;
  };
  if (tab === 'storage') return <div className="space-y-3">{choices('storage','Что нужно хранить здесь?')}<p className="text-xs text-muted-foreground">Выберите всё подходящее. Другие требования можно описать в индивидуальных пожеланиях.</p></div>;
  if (tab === 'items') return <div className="space-y-1.5">
    <Label htmlFor={`${id}-existing`}>Какие предметы нужно оставить?</Label>
    <Textarea id={`${id}-existing`} value={data.existing??""} onChange={e=>update({existing:e.target.value})} placeholder="Мебель, техника, личные вещи" rows={2} className="text-base"/>
  </div>;
  return <div className="space-y-4">
    <RoomArea id={id} data={data} legacyArea={legacyArea} update={update}/>
    <div className="border-t border-border pt-4">{choices('scenarios','Как будете использовать помещение?')}</div>
    <details className="rounded-lg border border-border px-3">
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">Индивидуальные пожелания{data.notes?.trim() ? ' · заполнено' : ''}</summary>
      <div className="space-y-1.5 pb-3"><Label htmlFor={`${id}-notes`}>Дополнительные сведения</Label><Textarea id={`${id}-notes`} value={data.notes??""} onChange={e=>update({notes:e.target.value})} placeholder="Другие сценарии, зоны, размеры или ограничения" rows={2} className="text-base"/></div>
    </details>
  </div>;
}
