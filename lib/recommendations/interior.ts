import type { InteriorAnswers } from "../interior-options.ts";
import type { Recommendation } from "./types.ts";
export function interiorRecommendations(data: InteriorAnswers | null): Recommendation[] {
  if (!data) return [];
  const result: Recommendation[] = [];
  const add = (id:string,title:string,explanation:string) => result.push({id:`interior.${id}`,category:"Образ интерьера",title,explanation});
  if (data.palettes?.length) add("light", "Цвет зависит от света", "Сравнивайте реальные образцы при дневном и вечернем освещении объекта. Экран и фотография не гарантируют точную передачу оттенка.");
  if (data.materials?.length) add("matter", "Оцените материал в использовании", "Кроме внешнего вида обсудите фактуру, уход, износ и ремонтопригодность. Подходящие материалы и конкретные изделия уточняются при проектировании.");
  if (data.references?.trim()) add("references", "Что именно нравится в примере?", "Отметьте конкретную деталь: свет, сочетание материалов, пропорции, мебель или настроение. Референс не обязательно повторять целиком.");
  if (data.dislikes?.trim()) add("avoid", "Антипредпочтения тоже важны", "Объясните, что именно не подходит: цвет, ощущение, неудобство в быту или сложность ухода. Это поможет избежать неверной интерпретации.");
  return result;
}
