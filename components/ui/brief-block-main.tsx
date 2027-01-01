import type { ReactNode } from "react";

const BriefBlockMain = ({ children, title }: { children: ReactNode; title: string }) => (
  <div className="grid w-full min-w-0 gap-6">
    <h2 tabIndex={-1} className="text-2xl font-medium leading-tight text-foreground">{title}</h2>
    {children}
  </div>
);

export default BriefBlockMain;
