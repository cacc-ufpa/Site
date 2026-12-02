export const NAV = [
  { href: "/", label: "Início" },
  { href: "/noticias", label: "Notícias" },
  { href: "/eventos", label: "Eventos" },
  { href: "/oportunidades", label: "Oportunidades" },
  { href: "/projetos", label: "Projetos" },
  { href: "/vida-academica", label: "Vida Acadêmica" },
  { href: "/gestao", label: "Gestão" },
  { href: "/lojinha", label: "Lojinha" },
  { href: "/contribuidores", label: "Contribuidores" },
] as const;

/**
 * Uma seção continua ativa nas suas subpáginas. No build as páginas são arquivos `.html` (`build.format: "file"`) e a
 * página inicial é `/index.html`, mas os links não têm a extensão nem o `index`.
 */
export function isNavActive(href: string, pathname: string): boolean {
  const path = pathname.replace(/(index)?\.html$/, "");
  return href === "/"
    ? path === "/"
    : path === href || path.startsWith(`${href}/`);
}
