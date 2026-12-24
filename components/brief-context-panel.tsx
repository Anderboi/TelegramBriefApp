import { Lightbulb } from "lucide-react";
import { getBriefContext } from "@/lib/brief-context";
import type { NavigationState } from "@/lib/brief-navigation";

const formatNumber = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });

export function BriefContextPanel({ state, step }: { state: NavigationState; step: number }) {
  const context = getBriefContext(state, step);
  if (!context) return null;

  return (
    <aside aria-label="Контекст текущего раздела" className="min-w-0 space-y-4 border-t border-border pt-6 xl:border-t-0 xl:pt-0">
      <section className="rounded-lg border border-border bg-muted p-4 sm:p-5">
        {/* <h2 className="mb-4 font-mono text-xs font-normal tracking-wide text-muted-foreground">ВАШЕ ТЗ</h2> */}
        {context.metrics.length > 0 ? (
          <dl className="divide-y divide-border">
            {context.metrics.map((metric) => (
              <div key={metric.label} className="space-y-1 py-4 first:pt-0 last:pb-0">
                <dt className="text-sm text-foreground">{metric.label}</dt>
                <dd className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="break-all font-mono text-[32px] leading-[1.1] tabular-nums">{formatNumber.format(metric.value)}</span>
                  {metric.unit && <span className="text-sm text-muted-foreground">{metric.unit}</span>}
                  {/* {metric.draft && <span className="rounded-sm bg-neutral-surface px-1.5 py-0.5 text-xs text-neutral-foreground">Черновик</span>} */}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">Здесь появятся сведения по мере заполнения раздела.</p>
        )}
      </section>
      <section className="space-y-3 rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Lightbulb aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
          <span className="text-xs font-medium">Полезно учесть</span>
        </div>
        <h2 className="text-lg font-medium leading-snug">{context.question}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{context.explanation}</p>
      </section>
    </aside>
  );
}
