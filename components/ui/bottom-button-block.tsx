"use client";

import { useContext } from "react";
import { Button } from "./button";
import { ChevronLeft, ArrowRight } from "lucide-react";
import { BriefStepActionsContext } from "@/components/brief-step-actions";

const BottomButtonBlock = ({ onBack, submitText }: { onBack?: () => void; submitText?: string }) => {
  const actions = useContext(BriefStepActionsContext);
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background">
      <div className="mx-auto flex w-full max-w-[960px] xl:max-w-[1280px] items-center gap-2 px-4 pt-3 pb-[calc(12px_+_env(safe-area-inset-bottom,0px))] sm:gap-3 sm:px-6 lg:px-8">
        {onBack && (
          <Button variant="outline" type="button" onClick={onBack} size="lg" className="gap-1 px-3 sm:gap-2 sm:px-5">
            <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
            <span className="text-sm sm:text-base">Назад</span>
          </Button>
        )}
        <Button type="submit" size="lg" className="h-auto min-h-12 min-w-0 flex-1 whitespace-normal px-3 py-2 text-center sm:ml-auto sm:max-w-[360px] sm:px-5">
          {actions.submitText !== "Далее" ? actions.submitText : submitText ?? "Далее"}<ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
};

export default BottomButtonBlock;
