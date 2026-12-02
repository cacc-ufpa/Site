import type { ReactNode } from "react";
import { FILTER_CHIP_CLASS } from "@/components/styles";

/** Versão React dos chips do CategoryFilter.astro, para escolhas feitas dentro das ilhas do mural. */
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
