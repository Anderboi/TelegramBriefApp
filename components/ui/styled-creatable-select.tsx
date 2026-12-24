"use client";

import { useId, useSyncExternalStore } from "react";
import type { ClassNamesConfig, GroupBase } from "react-select";
import CreatableSelect, { type CreatableProps } from "react-select/creatable";
import { cn } from "@/lib/utils";

interface StyledSelectOption { label: string; value: string }
type Group = GroupBase<StyledSelectOption>;
type StyledSelectProps = Omit<CreatableProps<StyledSelectOption, false, Group>, "onChange" | "value" | "options"> & {
  options: StyledSelectOption[];
  value?: StyledSelectOption | null;
  isCreatable?: boolean;
  onChange?: (selectedValue: string | null) => void;
};

const subscribe = () => () => {};
const classNamesStyled: ClassNamesConfig<StyledSelectOption, false, Group> = {
  control: (state) => cn(
    "min-h-11 w-full rounded-md border border-input bg-card px-3 text-base text-card-foreground transition-colors duration-[var(--motion-fast)] motion-reduce:transition-none",
    (state.selectProps["aria-invalid"] === true || state.selectProps["aria-invalid"] === "true") && "border-destructive",
    state.isDisabled && "bg-disabled text-disabled-foreground",
  ),
  valueContainer: () => "min-w-0",
  input: () => "text-base text-card-foreground",
  singleValue: () => "text-card-foreground",
  placeholder: () => "text-muted-foreground",
  indicatorsContainer: () => "gap-2 text-muted-foreground",
  clearIndicator: () => "cursor-pointer hover:text-foreground",
  dropdownIndicator: () => "cursor-pointer hover:text-foreground",
  menu: () => "mt-1 rounded-lg border border-border bg-popover text-popover-foreground shadow-md",
  menuList: () => "p-1",
  option: (state) => cn(
    "min-h-11 cursor-pointer rounded-sm px-3 py-2 text-sm",
    state.isFocused ? "bg-primary text-primary-foreground" : state.isSelected ? "bg-muted font-medium text-foreground" : "text-popover-foreground",
    state.isDisabled && "cursor-not-allowed opacity-50",
  ),
  noOptionsMessage: () => "px-3 py-2 text-sm text-muted-foreground",
};

export default function StyledSelect({ options, value, placeholder = "Выбрать...", isCreatable = true, onChange, onCreateOption, createOptionPosition = "last", id, inputId, ...rest }: StyledSelectProps) {
  const generatedId = useId();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <CreatableSelect<StyledSelectOption, false, Group>
      options={options}
      value={options.find((option) => option.value === value?.value) ?? value ?? null}
      isSearchable
      isClearable={isCreatable}
      placeholder={placeholder}
      onChange={(selected) => onChange?.(selected?.value ?? null)}
      onCreateOption={onCreateOption}
      isValidNewOption={isCreatable ? undefined : () => false}
      styles={{ control: (base) => ({ ...base, minHeight: 44 }), menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
      classNames={classNamesStyled}
      formatCreateLabel={(label) => `Добавить «${label}»`}
      createOptionPosition={createOptionPosition}
      blurInputOnSelect
      menuPlacement="auto"
      menuPosition="fixed"
      unstyled
      menuPortalTarget={mounted ? document.body : null}
      {...rest}
      classNamePrefix="brief-combobox"
      inputId={inputId ?? id ?? generatedId}
      instanceId={rest.instanceId ?? generatedId}
    />
  );
}
