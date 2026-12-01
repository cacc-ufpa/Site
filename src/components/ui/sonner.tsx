import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      theme="dark"
      toastOptions={{
        // Inline, because sonner's own stylesheet outranks the classes below for these properties.
        style: {
          borderRadius: 0,
          background: "var(--popover)",
          color: "var(--popover-foreground)",
          borderColor: "var(--border)",
          // Icon on the title line, not centered against the whole message.
          alignItems: "flex-start",
        },
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          // Centers the 16px icon on the title's first line instead of its top edge.
          icon: "group-[.toast]:mt-0.5",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
