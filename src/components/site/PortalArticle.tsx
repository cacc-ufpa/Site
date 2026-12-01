import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { DecodeText } from "@/components/site/DecodeText";
import { BackLink, CardMeta, type BackPath } from "@/components/site/Shell";
import { Button } from "@/components/ui/button";
import type { Heading } from "../../../plugins/markdown-content";

/** Mesmo renderizador Markdown e classes prose-cacc para notícias, oportunidades, manuais e páginas acadêmicas. */
export function PortalArticle({
  backTo,
  backLabel,
  label,
  title,
  description,
  date,
  sourceUrl,
  html,
  headings,
  extra,
  children,
}: {
  backTo: BackPath;
  backLabel: string;
  label: string;
  title: string;
  description?: string;
  date?: string;
  sourceUrl?: string;
  html: string;
  headings: Heading[];
  extra?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-7xl px-4 py-(--section-y) md:px-8">
      <BackLink to={backTo} label={backLabel} />
      <header className="mt-7 max-w-5xl border-b border-divider pb-8">
        <div className="max-w-3xl">
          <CardMeta label={label} date={date} />
        </div>
        <h1 className="display mt-4 text-display-lg">
          <DecodeText>{title}</DecodeText>
        </h1>
        {description && (
          <p className="mt-5 max-w-3xl text-lg leading-snug text-paper/85">
            {description}
          </p>
        )}
        {extra && <div className="mt-5">{extra}</div>}
        {sourceUrl && (
          <Button asChild variant="outline" size="cta" className="mt-6">
            <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
              Fonte oficial <ArrowUpRight />
            </a>
          </Button>
        )}
      </header>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="min-w-0">
          {headings.length > 2 && (
            <details className="mb-7 border border-paper/30 p-4 lg:hidden">
              <summary className="cursor-pointer text-xs uppercase text-violet">
                Nesta página
              </summary>
              <Contents headings={headings} />
            </details>
          )}
          <div
            className="prose-cacc min-w-0"
            dangerouslySetInnerHTML={{ __html: html }}
          />
          {children}
        </div>
        {headings.length > 2 && (
          <nav aria-label="Sumário do artigo" className="hidden lg:block">
            <div className="sticky top-24 border-l-2 border-neon pl-4">
              <p className="text-xs uppercase text-violet">Nesta página</p>
              <Contents headings={headings} />
            </div>
          </nav>
        )}
      </div>
    </article>
  );
}

function Contents({ headings }: { headings: { id: string; text: string }[] }) {
  return (
    <ol className="mt-3 space-y-2 text-sm text-paper/70">
      {headings.map((heading) => (
        <li key={heading.id}>
          <a href={`#${heading.id}`} className="hover:text-neon">
            {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );
}
