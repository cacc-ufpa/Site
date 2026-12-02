/**
 * Native `<dialog>`s opened by a button with `data-dialog-open="<dialog id>"` (the shop's product details). The
 * browser handles focus, Escape and the backdrop; this only opens them and closes them on a click outside.
 */
export function initDialogs(): () => void {
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const opener = target?.closest<HTMLElement>("[data-dialog-open]");
    if (opener) {
      document
        .querySelector<HTMLDialogElement>(
          `dialog#${CSS.escape(opener.dataset["dialogOpen"] ?? "")}`,
        )
        ?.showModal();
      return;
    }
    // A click on the backdrop lands on the dialog element itself, outside its content box.
    if (target instanceof HTMLDialogElement) target.close();
  };
  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
