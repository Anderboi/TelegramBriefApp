import { Button } from "./button";
import { ChevronLeft } from "lucide-react";

const BottomButtonBlock = ({ onBack, submitText = "Далее" }: { onBack?: () => void; submitText?: string }) => (
  <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background px-4 pt-3 pb-[calc(12px_+_env(safe-area-inset-bottom,0px))] md:px-6">
    <div className="mx-auto flex w-full max-w-[852px] items-center gap-3">
      {onBack && (
        <Button variant="outline" type="button" onClick={onBack} size="lg">
          <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />Назад
        </Button>
      )}
      <Button type="submit" size="lg" className="min-w-0 flex-1">{submitText}</Button>
    </div>
  </div>
);

export default BottomButtonBlock;
