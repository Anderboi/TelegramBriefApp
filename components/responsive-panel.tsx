import { useBriefStore, useBriefWriteStatus } from "@/lib/store/briefStore";
import { useMediaQuery } from "@/lib/hooks/useMediaQuery";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "./ui/drawer";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "./ui/sheet";
import { Button } from "./ui/button";
import { BriefExportButton } from "./brief-file-actions";

interface ResponsivePanelProps {
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
  title: string;
  isSaveDisabled?: boolean;
  footer?: boolean;
  persistedEditor?: boolean;
}
export function ResponsivePanel({
  children,
  onClose,
  open,
  onOpenChange,
  title,
  isSaveDisabled,
  footer=true,
  persistedEditor=false
}: ResponsivePanelProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const saveButton = (className: string) => (
    <Button type="button" className={className} onClick={onClose} disabled={isSaveDisabled}>
      Сохранить и закрыть
    </Button>
  );
  const notice = persistedEditor ? (
    <div className="space-y-2">
      <EditorSaveNotice />
      <div className="px-4"><BriefExportButton /></div>
    </div>
  ) : null;

  if (isDesktop) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="sm:max-w-[400px] bg-slate-50">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          {notice}
          {children}
          {footer && (
            <SheetFooter>
              {persistedEditor ? saveButton("w-full") : (
                <SheetClose asChild>{saveButton("w-full")}</SheetClose>
              )}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
        </DrawerHeader>
        {notice}
        {children}
        {footer && <DrawerFooter>
          {persistedEditor ? saveButton("w-full mb-20") : (
            <DrawerClose asChild>{saveButton("w-full mb-20")}</DrawerClose>
          )}
        </DrawerFooter>}
      </DrawerContent>
    </Drawer>
  );
}

function EditorSaveNotice() {
  const status = useBriefWriteStatus((state) => state.status);
  const retrySave = useBriefStore((state) => state.retrySave);
  if (status === "error") {
    return (
      <div role="alert" className="px-4 text-sm space-y-2">
        <p>Черновик не сохранён на устройстве. Не закрывайте страницу.</p>
        <Button type="button" variant="outline" size="sm" onClick={() => {
          try { retrySave(); } catch { useBriefWriteStatus.setState({ status: "error" }); }
        }}>Повторить сохранение</Button>
      </div>
    );
  }
  return <p role="status" className="px-4 text-xs text-muted-foreground">Черновик карточки сохранён на устройстве</p>;
}
