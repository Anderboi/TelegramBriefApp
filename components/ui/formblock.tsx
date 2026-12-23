import type { ReactNode } from "react";

function FormBlock({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      {title && <h3 className="text-lg font-semibold leading-[1.35] text-foreground">{title}</h3>}
      {children}
    </section>
  );
}

export default FormBlock;
