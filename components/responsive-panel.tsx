"use client";

import type { ReactNode } from "react";
import { XIcon, CheckCircle2 } from "lucide-react";
import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import { Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerDescription } from "./ui/drawer";
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetDescription } from "./ui/sheet";
import { Button } from "./ui/button";
import { StatusBadge } from "./ui/status-badge";
import { BriefExportButton } from "./brief-file-actions";

interface ResponsivePanelProps {
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
  title: string;
  isSaveDisabled?: boolean;
  footer?: boolean;
  persistedEditor?: boolean;
}

export function ResponsivePanel({ children, onClose, open, onOpenChange, title, isSaveDisabled, footer = true, persistedEditor = false }: ResponsivePanelProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const description = persistedEditor ? "Измените параметры и сохраните карточку." : "Просмотрите информацию или выберите подходящий вариант.";
  const saveButton = (
    <Button type="button" size="lg" className="w-full" onClick={onClose} disabled={isSaveDisabled}>
      Сохранить и закрыть
    </Button>
  );
  // One scroll owner. Existing editor and guide roots already have padding;
  // remove their obsolete nested height/overflow constraints here.
  const body = (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [&>div]:max-h-none [&>div]:overflow-visible">
      {persistedEditor && (
        <div className="space-y-2 border-b px-4 py-3">
          <EditorSaveNotice />
          <BriefExportButton />
        </div>
      )}
      {children}
    </div>
  );
  if (isDesktop) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription className="sr-only">{description}</SheetDescription>
          </SheetHeader>
          {body}
          {footer && <SheetFooter>{persistedEditor ? saveButton : <SheetClose asChild>{saveButton}</SheetClose>}</SheetFooter>}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="relative pr-14">
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className="sr-only">{description}</DrawerDescription>
          <DrawerClose asChild>
            <Button type="button" variant="ghost" size="icon" aria-label="Закрыть панель" className="absolute top-1 right-2 size-11">
              <XIcon strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </DrawerClose>
        </DrawerHeader>
        {body}
        {footer && <DrawerFooter>{persistedEditor ? saveButton : <DrawerClose asChild>{saveButton}</DrawerClose>}</DrawerFooter>}
      </DrawerContent>
    </Drawer>
  );
}

function EditorSaveNotice() {
  const status = useBriefWriteStatus((state) => state.status);
  const retrySave = useBriefStore((state) => state.retrySave);
  if (status === "error") {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <StatusBadge tone="error">Не сохранено</StatusBadge>
        <p>Черновик не сохранён на устройстве. Не закрывайте страницу.</p>
        <Button type="button" variant="outline" size="sm" onClick={() => {
          try { retrySave(); } catch { useBriefWriteStatus.setState({ status: "error" }); }
        }}>Повторить сохранение</Button>
      </div>
    );
  }
  return <p role="status"><StatusBadge tone="success"><CheckCircle2 className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />Черновик карточки сохранён на устройстве</StatusBadge></p>;
}
