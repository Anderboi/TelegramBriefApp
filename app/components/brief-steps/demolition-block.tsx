"use client";

import React from "react";
import { useBriefForm } from "@/lib/hooks/useBriefForm";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { DemolitionSchema, DemolitionType } from "@/lib/schemas";
import FormBlock from "@/components/ui/formblock";
import BottomButtonBlock from "@/components/ui/bottom-button-block";
import BriefBlockMain from "@/components/ui/brief-block-main";
import { useBriefStore } from "@/lib/store/briefStore";
import AnimatedArea from "@/components/animated-area";

interface DemolitionBlockProps {
  onNext: () => void;
  onBack: () => void;
}

const DemolitionBlock: React.FC<DemolitionBlockProps> = ({
  onNext,
  onBack,
}) => {
  const { demolitionData, setDemolitionData } = useBriefStore();

  const form = useBriefForm("demolitionData", {
    resolver: zodResolver(DemolitionSchema),
    mode: "onBlur",
    defaultValues: demolitionData || {
      planChange: false,
      entranceDoorChange: false,
      furnitureDemolition: false,
      windowsChange: false,
      isOther: false,
    },
  });

  function onSubmit(data: DemolitionType) {
    try {
      // Move to the next step
      setDemolitionData(data);
      toast.success("Информация по демонтажу сохранена");
      onNext();
    } catch (error) {
      console.error(error);
      toast.error("Ошибка при попытке сохранения данных");
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex h-full w-full flex-col justify-between"
      >
        <BriefBlockMain title="Информация по демонтажу">
          <FormBlock title="">
            <FormField
              control={form.control}
              name="planChange"
              render={({ field }) => (
                <FormItem className="flex min-h-11 flex-row items-center justify-between gap-4 border-b border-border pb-2">
                  <FormLabel>Демонтаж перегородок</FormLabel>
                  <FormControl>
                    <Switch
                      className="!m-0"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <AnimatedArea formWatch={form.watch("planChange")}>
              <FormField
                control={form.control}
                name="planChangeInfo"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormControl>
                      <Textarea
                        placeholder="Подробная информация по необходимому демонтажу."
                        {...field}
                      />
                    </FormControl>
                    {/* <FormDescription>
                    Подробная информация по необходимому демонтажу.
                  </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </AnimatedArea>
          </FormBlock>
          <FormBlock title="">
            <FormField
              control={form.control}
              name="entranceDoorChange"
              render={({ field }) => (
                <FormItem className="flex min-h-11 flex-row items-center justify-between gap-4 border-b border-border pb-2">
                  <FormLabel>Замена входной двери</FormLabel>
                  <FormControl>
                    <Switch
                      className="!m-0"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <AnimatedArea formWatch={form.watch("entranceDoorChange")}>
              <FormField
                control={form.control}
                name="enteranceDoorType"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormControl>
                      <Textarea
                        placeholder="Предпочтительный тип входной двери. Более подробное описание."
                        {...field}
                      />
                    </FormControl>
                    {/* <FormDescription>
                    Предпочтительный тип входной двери. Более подробное
                    описание.
                  </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </AnimatedArea>
          </FormBlock>
          <FormBlock title="">
            <FormField
              control={form.control}
              name="windowsChange"
              render={({ field }) => (
                <FormItem className="flex min-h-11 flex-row items-center justify-between gap-4 border-b border-border pb-2">
                  <FormLabel>Замена окон</FormLabel>
                  <FormControl>
                    <Switch
                      className="!m-0"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <AnimatedArea formWatch={form.watch("windowsChange")}>
              <FormField
                control={form.control}
                name="windowsType"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormControl>
                      <Textarea
                        placeholder=" Предпочтительный тип окон. Более подробное описание."
                        {...field}
                      />
                    </FormControl>
                    {/* <FormDescription>
                    Предпочтительный тип окон. Более подробное описание.
                  </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </AnimatedArea>
          </FormBlock>
          <FormBlock title="">
            <FormField
              control={form.control}
              name="furnitureDemolition"
              render={({ field }) => (
                <FormItem className="flex min-h-11 flex-row items-center justify-between gap-4 border-b border-border pb-2">
                  <FormLabel>Демонтаж встроенной мебели</FormLabel>
                  <FormControl>
                    <Switch
                      className="!m-0"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <AnimatedArea formWatch={form.watch("furnitureDemolition")}>
              <FormField
                control={form.control}
                name="furnitureToDemolish"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormControl>
                      <Textarea
                        placeholder="Описание демонтируемой мебели."
                        {...field}
                      />
                    </FormControl>
                    {/* <FormDescription>
                    Описание демонтируемой мебели.
                  </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </AnimatedArea>
          </FormBlock>
          {/* //? Other */}
          <FormBlock title="">
            <FormField
              control={form.control}
              name="isOther"
              render={({ field }) => (
                <FormItem className="flex min-h-11 flex-row items-center justify-between gap-4 border-b border-border pb-2">
                  <FormLabel>Другие демонтируемые элементы</FormLabel>
                  <FormControl>
                    <Switch
                      className="!m-0"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <AnimatedArea formWatch={form.watch("isOther")}>
              <FormField
                control={form.control}
                name="other"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormControl>
                      <Textarea
                        placeholder="Описание демонтируемых элементов."
                        {...field}
                      />
                    </FormControl>
                    {/* <FormDescription>
                    Описание демонтируемой мебели.
                  </FormDescription> */}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </AnimatedArea>
          </FormBlock>
        </BriefBlockMain>
        {/* Кнопка */}
        <BottomButtonBlock onBack={onBack} />
      </form>
    </Form>
  );
};

export default DemolitionBlock;
