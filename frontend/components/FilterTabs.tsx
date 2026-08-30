"use client";

import { Label, ListBox, Select } from "@heroui/react";
import { labels } from "@/lib/copy";
import type { ItemFilter } from "@/lib/types";

export type FilterTabsProps = {
  value: ItemFilter;
  onChange: (value: ItemFilter) => void;
  className?: string;
  sticky?: boolean;
};

const FILTERS: { id: ItemFilter; label: string }[] = [
  { id: "all", label: labels.public.filterAll },
  { id: "reserved", label: labels.public.filterReserved },
  { id: "free", label: labels.public.filterFree },
];

export function FilterTabs({
  value,
  onChange,
  className,
}: FilterTabsProps) {
  return (
    <div
      className={className}
      style={{
        display: "flex",
        justifyContent: "flex-end",
        paddingBlock: "var(--wl-space-1)",
      }}
    >
      <Select
        className="w-[220px]"
        placeholder={labels.public.filterAll}
        value={value}
        onChange={(key) => {
          if (key == null) return;
          onChange(String(key) as ItemFilter);
        }}
      >
        <Label className="sr-only">{labels.public.filterAll}</Label>
        <Select.Trigger
          className="w-full"
          style={{
            background: "var(--wl-surface-public)",
            border: "1px solid var(--wl-border)",
            borderRadius: "var(--wl-radius)",
            color: "var(--wl-fg)",
            minHeight: 40,
            boxShadow: "var(--wl-shadow-sm)",
          }}
        >
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {FILTERS.map((f) => (
              <ListBox.Item key={f.id} id={f.id} textValue={f.label}>
                {f.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
    </div>
  );
}
