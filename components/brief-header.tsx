"use client";

import { useId, useRef, useState } from "react";
import { Check, CircleAlert, HardDrive, Ellipsis, House } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BriefFileActions } from "@/components/brief-file-actions";
import type { BriefFileData } from "@/lib/brief-file";

interface BriefHeaderProps {
  writeStatus: "idle" | "saved" | "error";
  onImported: (data: BriefFileData) => void;
  onRecoveryRequired: (previousSnapshot: string | null) => void;
  onHome: () => void;
  canGoHome: boolean;
}

export function BriefHeader({ writeStatus, onImported, onRecoveryRequired, onHome, canGoHome }: BriefHeaderProps) {
  const [open, setOpen] = useState(false);
  const [importBusy, setImportBusy] = useState(false);
  const panelId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const StatusIcon = writeStatus === "error" ? CircleAlert : writeStatus === "saved" ? Check : HardDrive;
  const status = writeStatus === "error" ? "Не сохранено" : writeStatus === "saved" ? "Сохранено" : "Локально";

  return (
    <header
      className="mb-5 border-b border-border pb-3 sm:mb-6 sm:pb-4"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="flex min-h-11 items-center justify-between gap-2 sm:gap-3">
        <span className="text-lg font-medium leading-tight tracking-tight sm:text-xl">21·11 / Brief</span>
        <div role="status" className="ml-auto flex min-w-0 items-center gap-1.5">
          <StatusIcon className={writeStatus === "error" ? "size-4 shrink-0 text-error-foreground" : "size-4 shrink-0 text-muted-foreground"} strokeWidth={1.75} aria-hidden="true" />
          <span className={writeStatus === "error" ? "text-xs text-error-foreground" : "text-xs text-muted-foreground"}>{status}</span>
        </div>
        <Button
          ref={trigger}
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0"
          aria-label="Управление файлами Brief"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((previous) => !previous)}
        >
          <Ellipsis className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>
      {/* Keep the actions mounted: selected files and async errors survive closing the disclosure. */}
      <div id={panelId} hidden={!open} className="mt-3 ml-auto w-full max-w-lg rounded-lg border border-border bg-card p-4 sm:mt-4">
        <p className="mb-3 text-sm font-medium">Файлы технического задания</p>
        <BriefFileActions onImported={onImported} onRecoveryRequired={onRecoveryRequired} onImportError={() => setOpen(true)} onBusyChange={setImportBusy} />
        <div className="border-t border-border pt-3">
          <Button type="button" variant="ghost" className="min-h-11 w-full justify-start" onClick={onHome} disabled={!canGoHome || importBusy}>
            <House className="size-4" strokeWidth={1.75} aria-hidden="true" />
            На главный экран
          </Button>
          {!canGoHome && <p className="mt-2 text-xs text-muted-foreground">Сначала завершите редактор или восстановите сохранение.</p>}
        </div>
      </div>
    </header>
  );
}
