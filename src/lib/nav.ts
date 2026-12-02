export const NAV = [
  { href: "/", label: "Início" },
  { href: "/noticias", label: "Notícias" },
  { href: "/eventos", label: "Eventos" },
  { href: "/oportunidades", label: "Oportunidades" },
  { href: "/projetos", label: "Projetos" },
  { href: "/vida-academica", label: "Vida Acadêmica" },
  { href: "/gestao", label: "Gestão" },
  { href: "/lojinha", label: "Lojinha" },
] as const;

/**
 * Uma seção continua ativa nas suas subpáginas. No build as páginas são arquivos `.html` (`build.format: "file"`),
 * mas os links não têm a extensão.
 */
export function isNavActive(href: string, pathname: string): boolean {
  const path = pathname.replace(/\.html$/, "");
  return href === "/"
    ? path === "/"
    : path === href || path.startsWith(`${href}/`);
}
