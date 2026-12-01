/**
 * Filters for CategoryFilter.astro: chips pick a category, an optional check box keeps only open items, and a notice
 * replaces the list when nothing matches. Every item is in the page already; filtering only shows and hides them.
 */
export function initCategoryFilters(): () => void {
  const cleanups = [
    ...document.querySelectorAll<HTMLElement>("[data-filter]"),
  ].map((root) => {
    const all = root.dataset["filterAll"] ?? "";
    const chips = [
      ...root.querySelectorAll<HTMLButtonElement>("[data-filter-value]"),
    ];
    const openOnly = root.querySelector<HTMLInputElement>("[data-filter-open]");
    const items = [...root.querySelectorAll<HTMLElement>("[data-filter-item]")];
    const empty = root.querySelector<HTMLElement>("[data-filter-empty]");
    let selected = all;

    const apply = () => {
      let shown = 0;
      for (const item of items) {
        const visible =
          (selected === all || item.dataset["category"] === selected) &&
          (!openOnly?.checked || item.dataset["open"] === "true");
        // Inline style, because the items are `display: contents` wrappers, which the `hidden` attribute can't hide.
        item.style.display = visible ? "" : "none";
        if (visible) shown++;
      }
      for (const chip of chips)
        chip.setAttribute(
          "aria-pressed",
          String(chip.dataset["filterValue"] === selected),
        );
      if (empty) empty.hidden = shown > 0;
    };

    const onClick = (event: Event) => {
      selected =
        (event.currentTarget as HTMLElement).dataset["filterValue"] ?? all;
      apply();
    };
    chips.forEach((chip) => chip.addEventListener("click", onClick));
    openOnly?.addEventListener("change", apply);
    return () => {
      chips.forEach((chip) => chip.removeEventListener("click", onClick));
      openOnly?.removeEventListener("change", apply);
    };
  });
  return () => cleanups.forEach((cleanup) => cleanup());
}
