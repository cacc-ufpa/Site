import { Slider as SliderPrimitive } from "@base-ui/react/slider";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Slider de um único controle; `value` e `onValueChange` usam um número simples. */
export function Slider({
  className,
  ...props
}: ComponentProps<typeof SliderPrimitive.Root<number>>) {
  return (
    <SliderPrimitive.Root className={cn("w-full", className)} {...props}>
      <SliderPrimitive.Control className="flex w-full touch-none items-center py-2 select-none">
        <SliderPrimitive.Track className="h-1.5 w-full grow overflow-hidden bg-accent/20">
          <SliderPrimitive.Indicator className="bg-accent" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block size-4 cursor-pointer rounded-full border border-accent/50 bg-ink shadow transition-colors focus-visible:ring-1 focus-visible:ring-accent focus-visible:outline-none" />
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}
