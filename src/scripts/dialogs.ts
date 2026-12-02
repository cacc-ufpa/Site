/**
 * `<dialog>`s nativos abertos por um botão com `data-dialog-open="<id do dialog>"` (os detalhes dos produtos da
 * lojinha). O navegador cuida do foco, do Escape e do backdrop; este script só os abre e os fecha com um clique fora.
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
    // Um clique no backdrop cai no próprio elemento dialog, fora da caixa de conteúdo dele.
    if (target instanceof HTMLDialogElement) target.close();
  };
  document.addEventListener("click", onClick);
  return () => document.removeEventListener("click", onClick);
}
