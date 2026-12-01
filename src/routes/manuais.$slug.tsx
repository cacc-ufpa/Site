import { createFileRoute, notFound } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { PortalArticle } from "@/components/site/PortalArticle";
import { manuais } from "@/lib/content";

export const Route = createFileRoute("/manuais/$slug")({
  loader: ({ params }) => {
    const m = manuais.find((x) => x.slug === params.slug);
    if (!m) throw notFound();
    return m;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — Manuais CACC` },
          { name: "description", content: loaderData.description },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: loaderData.description },
        ]
      : [
          { title: "Manual não encontrado — CACC" },
          { name: "robots", content: "noindex" },
        ],
  }),
  component: ManualPage,
});

function ManualPage() {
  const m = Route.useLoaderData();
  return (
    <PortalArticle
      backTo="/vida-academica"
      backLabel="Vida Acadêmica"
      label={m.category}
      title={m.title}
      description={m.description}
      date={m.updated}
      html={m.html}
      headings={m.headings}
    >
      {m.related.length > 0 && (
        <aside className="mt-10 max-w-[68ch] card-surface p-5">
          <h2 className="text-xl font-bold">Recursos relacionados</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {m.related.map((r) => (
              <li key={r.url}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm hover:text-neon"
                >
                  {r.label}
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 shrink-0 text-neon"
                  />
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </PortalArticle>
  );
}
