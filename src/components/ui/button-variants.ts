import { cva } from "class-variance-authority";

/** Compartilhado pelo componente Button (ilhas React) e por links comuns estilizados como botões nas páginas Astro. */
export const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-accent text-ink shadow hover:bg-accent/90",
        outline:
          "border border-paper/30 bg-ink shadow-sm hover:bg-muted hover:text-ink",
        secondary: "bg-deep text-paper shadow-sm hover:bg-deep/80",
      },
      size: {
        default: "h-9 px-4 py-2",
        icon: "h-9 w-9",
        cta: "h-11 px-5 text-xs font-bold uppercase shadow-none transition-[color,background-color,border-color,translate,box-shadow] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-paper)] hover:[&_svg]:animate-arrow-through",
      },
    },
    compoundVariants: [
      {
        variant: "outline",
        size: "cta",
        class:
          "border-paper/60 bg-transparent font-normal hover:border-paper hover:bg-paper hover:text-ink hover:shadow-[4px_4px_0_var(--color-accent)]",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);
