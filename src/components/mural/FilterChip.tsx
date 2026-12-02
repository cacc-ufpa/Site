import type { ReactNode } from "react";
import { FILTER_CHIP_CLASS } from "@/components/styles";

/** React twin of the chips in CategoryFilter.astro, for choices made inside the mural islands. */
export function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={FILTER_CHIP_CLASS}
    >
      {children}
    </button>
  );
}
