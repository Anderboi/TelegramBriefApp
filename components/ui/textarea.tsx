import * as React from "react";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-24 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-base font-normal leading-normal text-card-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive",
        "transition-colors duration-[var(--motion-fast)] motion-reduce:transition-none disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
