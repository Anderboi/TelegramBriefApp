"use client";

import type { CSSProperties } from "react";
import { CheckCircle2, AlertCircle, Info, TriangleAlert } from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

const Toaster = ({ style, icons, ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      className="toaster group"
      richColors={false}
      icons={{
        success: <CheckCircle2 className="size-5 text-success-foreground" strokeWidth={1.75} />,
        error: <AlertCircle className="size-5 text-error-foreground" strokeWidth={1.75} />,
        warning: <TriangleAlert className="size-5 text-warning-foreground" strokeWidth={1.75} />,
        info: <Info className="size-5 text-info-foreground" strokeWidth={1.75} />,
        ...icons,
      }}
      style={{
        "--normal-bg": "var(--popover)",
        "--normal-text": "var(--popover-foreground)",
        "--normal-border": "var(--border)",
        "--border-radius": "var(--ds-radius-lg)",
        fontFamily: "var(--font-core)",
        ...style,
      } as CSSProperties}
      {...props}
    />
  );
};
export { Toaster };
