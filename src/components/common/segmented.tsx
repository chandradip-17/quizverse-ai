"use client";

import { RadioGroup } from "radix-ui";
import { cn } from "cn";

/** One choice out of a few, with arrow-key support from Radix. */
export function Segmented<T extends string | number>({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; disabled?: boolean }[];
  className?: string;
}) {
  return (
    <RadioGroup.Root
      aria-label={label}
      value={String(value)}
      onValueChange={(v) => onChange(options.find((o) => String(o.value) === v)!.value)}
      className={cn("flex flex-wrap gap-1.5", className)}
    >
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={String(o.value)}
          disabled={o.disabled}
          className="h-10 rounded-lg border border-line-strong bg-white/[0.02] px-3.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-40 data-[state=checked]:border-brand data-[state=checked]:bg-brand/18 data-[state=checked]:font-medium data-[state=checked]:text-foreground"
        >
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
