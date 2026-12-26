import type { FinishPreferences } from "../finish-options.ts";
import type { Recommendation } from "./types.ts";

type Context = {
  condition?: string;
  purpose?: string;
  residents?: { children?: readonly unknown[]; habits?: readonly string[]; petStatus?: string; hasPets?: boolean } | null;
  interior?: { materials?: readonly string[] } | null;
  preferences?: FinishPreferences;
};

/** The order is deterministic; nothing is added to the client's answers. */
export function finishRecommendations(context: Context): Recommendation[] {
  const result: Recommendation[] = [];
  const add = (id:string, category:string, title:string, explanation:string) => result.push({id:`finish.${id}`, category, title, explanation});
  const selected = new Set(context.preferences?.priorities ?? []);
  const residents = context.residents;
  const pets = residents?.petStatus !== undefined ? residents.petStatus === "yes" : residents?.hasPets === true;
  if (context.condition === "bare" || context.condition === "prepared") {
    add("base", "Исходные условия", "Проверить основание перед выбором отделки", "Состав и состояние пола, стен и потолка влияют на применимость покрытия. Уточните подготовку и допустимые перепады высот со специалистом.");
  } else if (context.condition === "finished" || context.condition === "livedIn") {
    add("reuse", "Исходные условия", "Что можно сохранить?", "Если существующая отделка устраивает, обсудите её состояние и возможность сочетать с новыми материалами. Решение о сохранении принимают после осмотра.");
  }
  if (pets || (residents?.children?.length ?? 0) > 0 || selected.has("easyCare") || selected.has("durability")) {
    add("wear", "Эксплуатация", "Уход и повседневный износ", "Сравните инструкции по уборке, допустимые загрязнения и условия эксплуатации. Устойчивость к царапинам и пятнам зависит от конкретного изделия и покрытия.");
  }
  if (residents?.habits?.includes("cooking") || selected.has("moisture")) {
    add("water", "Эксплуатация", "Вода, пар и загрязнения", "Уточните, где покрытия контактируют с влагой, и проверьте рекомендации производителя по применению, стыкам и уборке. Влагостойкая поверхность сама по себе не заменяет гидроизоляцию.");
  }
  if (selected.has("repair") || context.purpose === "rent") {
    add("repair", "Обслуживание", "Возможность локального ремонта", "Обсудите, можно ли обновить повреждённый участок без замены всей поверхности и имеет ли смысл предусмотреть запас материала.");
  }
  if (selected.has("tactile") || context.interior?.materials?.includes("wood") || context.interior?.materials?.includes("stone")) {
    add("samples", "Материалы", "Оценить реальные образцы", "Сравните текстуру, ощущение при касании и внешний вид при дневном и искусственном свете. Один материал может иметь разные свойства в зависимости от обработки.");
  }
  if (selected.has("quiet") || residents?.habits?.includes("quiet") || residents?.habits?.includes("music")) {
    add("acoustic", "Комфорт", "Учитывать акустику", "Обсудите отражение звука от поверхностей и передачу шума между помещениями. Отделка может влиять на звучание, но не заменяет расчёт звукоизоляции.");
  }
  if (selected.has("natural")) {
    add("natural", "Материалы", "Происхождение и состав материалов", "Уточните, насколько важны природное происхождение, состав и степень обработки материала. Сравните образцы и документацию конкретных изделий: натуральность сама по себе не гарантирует долговечность или экологичность.");
  }
  if (selected.has("ecology")) {
    add("ecology", "Материалы", "Экологические характеристики", "Сравните сведения о происхождении сырья, выбросах при эксплуатации, сроке службы и возможности ремонта или переработки. Проверяйте документацию производителя и применимые сертификаты; природное происхождение само по себе не подтверждает экологичность.");
  }
  if (selected.has("safeWalk")) {
    add("safeWalk", "Комфорт", "Безопасность при ходьбе", "Обсудите с дизайнером устойчивость покрытия к скольжению в реальных условиях, переходы между материалами и перепады высот. Проверяйте характеристики конкретного изделия; внешний вид сам по себе не гарантирует безопасность.");
  }
  if (selected.has("budget") || context.purpose === "rent") {
    add("cost", "Бюджет", "Сравнить полную стоимость", "Сравнивайте не только цену покрытия, но и подготовку основания, монтаж, обслуживание и возможную замену.");
  }
  return result;
}
