import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

export function Toaster(props: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      theme="dark"
      toastOptions={{
        // Inline, because sonner's own stylesheet outranks utility classes for these properties.
        style: {
          borderRadius: 0,
          background: "var(--color-ink)",
          color: "var(--color-paper)",
          borderColor: "var(--color-border)",
          // Icon on the title line, not centered against the whole message.
          alignItems: "flex-start",
        },
        classNames: {
          description: "text-paper/70!",
          // Centers the 16px icon on the title's first line instead of its top edge.
          icon: "mt-0.5",
        },
      }}
      {...props}
    />
  );
}
