import type { DemolitionType } from "../schemas.ts";
import type { ObjectDraft } from "../brief-object.ts";
import type { Recommendation } from "./types.ts";
import { readChangeDecision } from "../planning-options.ts";
export function planningRecommendations(data:DemolitionType|null,object:ObjectDraft|null):Recommendation[] {
  const tips:Recommendation[]=[];
  const add=(id:string,title:string,explanation:string)=>tips.push({id:`planning.${id}`,category:"Планировка",title,explanation});
  if (["change","discuss"].includes(readChangeDecision(data,"planChange"))) add("layout","Сначала — бытовые сценарии","Опишите, что неудобно в существующей конфигурации. Возможность изменений и переносов проверяется по плану объекта и техническим ограничениям.");
  if (object?.condition==="bare") add("bare","Уточните исходную конфигурацию","Отсутствие перегородок не означает, что все планировочные решения допустимы. Полезно передать дизайнеру исходный план и сведения о коммуникациях.");
  if (object?.condition==="prepared") add("prepared","Проверьте подготовку застройщика","Уточните, какие работы уже выполнены и какие из них совместимы с будущим проектом. Не нужно заранее назначать демонтаж.");
  if (object?.condition==="finished"||object?.condition==="livedIn"||data?.preserveNotes?.trim()) add("preserve","Не всё нужно заменять","Отметьте удобные и пригодные элементы. Возможность их сохранения стоит оценить при обследовании объекта.");
  if (object?.condition==="unknown") add("unknown","Зафиксируйте известные сведения","Если состояние объекта неизвестно, не выбирайте работы наугад. Оставьте открытые вопросы до обследования.");
  return tips;
}
