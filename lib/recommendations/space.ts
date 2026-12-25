import type { PremisesFormValues } from "../schemas.ts";
import type { ResidentsDraft } from "../brief-lifestyle.ts";
import type { Recommendation } from "./types.ts";
import { roomNameKey } from "../brief-space.ts";

/** Suggestions are questions for discussion, not automatically added rooms. */
export function spaceRecommendations(premises: PremisesFormValues | null, residents: ResidentsDraft | null): Recommendation[] {
  const names = (premises?.rooms ?? []).map(room => roomNameKey(room.name)).filter(Boolean);
  const hasRoom = (pattern: RegExp) => names.some(name => pattern.test(name));
  const habits = new Set(residents?.habits ?? []);
  const result: Recommendation[] = [];
  const add = (id: string, category: string, title: string, explanation: string) => result.push({ id: `space.${id}`, category, title, explanation });
  if (habits.has("work") || habits.has("study")) {
    add("work", "Работа и учёба", hasRoom(/кабинет/) ? "Что должно быть в кабинете?" : "Место для сосредоточенной работы",
      hasRoom(/кабинет/) ? "Уточните, кто и когда работает или учится в кабинете, нужны ли два рабочих места, хранение и условия для звонков." : "Вы указали работу или учёбу дома. Подумайте, где поставить стол и как обеспечить свет и тишину. Отдельный кабинет не обязателен.");
  }
  if (habits.has("cooking") && habits.has("guests")) {
    add("dining", "Общение", "Связь кухни и обеденной зоны", "Продумайте маршруты от холодильника и столешницы до обеденного стола, количество посадочных мест и возможность общаться во время приготовления еды.");
  }
  if (habits.has("reading") || habits.has("music")) {
    add("rest", "Отдых", "Место для любимых занятий", "Предусмотрите удобное место для чтения или музыки и хранение рядом с использованием. Это может быть часть гостиной или спальни; уточните необходимость отдельной тихой зоны.");
  }
  if (habits.has("sport")) {
    add("sport", "Активность", "Свободное место для движения", "Определите, какие упражнения выполняете и где будете хранить инвентарь. Проверьте свободное пространство и возможность вентиляции при разработке планировки.");
  }
  if ((residents?.children.length ?? 0) > 0 || residents?.householdPending) {
    add("change", "Адаптивность", "Пространство может меняться", "Учтите возможные изменения состава семьи и взросление детей. Обсудите, какие функции смогут меняться без переделки перегородок и инженерных систем.");
  }
  if (names.length && !hasRoom(/гардероб|кладов|постир/)) {
    add("storage", "Хранение", "Где хранятся повседневные вещи?", "В списке пока нет отдельно названной гардеробной, кладовой или постирочной. Возможно, их функции удобнее распределить по встроенным шкафам. Продумайте сезонные вещи, уборку и стирку.");
  }
  if (names.length) {
    add("routes", "Планировка", "Проверьте привычные маршруты", "Представьте возвращение домой с покупками, приготовление завтрака и вечерний отдых. Уточните расположение хранения и связь помещений с учётом реального плана объекта.");
  }
  return result;
}
