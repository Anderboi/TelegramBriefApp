import { Button } from "./button";
import { ChevronLeft, ArrowRight } from "lucide-react";

const BottomButtonBlock = ({ onBack, submitText = "Далее" }: { onBack?: () => void; submitText?: string }) => (
  <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background">
    <div className="mx-auto flex w-full max-w-[960px] xl:max-w-[1280px] items-center gap-3 px-4 pt-3 pb-[calc(12px_+_env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-8">
      {onBack && (
        <Button variant="outline" type="button" onClick={onBack} size="lg" aria-label="Назад" className="px-3 sm:px-5">
          <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
          <span className="hidden sm:inline">Назад</span>
        </Button>
      )}
      <Button type="submit" size="lg" className="min-w-0 flex-1 sm:ml-auto sm:max-w-[360px]">
        {submitText}<ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </Button>
    </div>
  </div>
);

export default BottomButtonBlock;
