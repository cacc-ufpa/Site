import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ArrowUpRight } from "lucide-react";
import { DecodeText } from "@/components/site/DecodeText";
import { CardArrow, CardMeta, Cover, PageHead } from "@/components/site/Shell";
import { Button } from "@/components/ui/button";
import {
  produtoAVenda,
  produtos,
  whatsappLink,
  type Produto,
} from "@/lib/content";
import { followPointer } from "@/components/site/spotlight";

export const Route = createFileRoute("/lojinha")({
  head: () => ({
    meta: [
      { title: "Lojinha — CACC" },
      {
        name: "description",
        content:
          "Camisetas, adesivos e produtos do CACC. Pedidos via WhatsApp.",
      },
      { property: "og:title", content: "Lojinha — CACC" },
      {
        property: "og:description",
        content: "Produtos do Centro Acadêmico de Computação.",
      },
    ],
  }),
  component: Lojinha,
});

function Lojinha() {
  const [sel, setSel] = useState<Produto | null>(null);
  return (
    <>
      <PageHead title="Lojinha" />
      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-(--section-y) sm:grid-cols-2 md:px-8 lg:grid-cols-3">
        {produtos.map((p) => {
          const aVenda = produtoAVenda(p);
          const content = (
            <>
              <Cover
                src={p.images[0] ?? ""}
                alt={p.title}
                className="aspect-square w-full"
              />
              <div className="card-surface flex grow flex-col p-5">
                {p.availability && (
                  <CardMeta label={p.availability} highlight="always" />
                )}
                <h2 className="mt-3 text-2xl font-bold leading-tight first:mt-0">
                  <DecodeText>{p.title}</DecodeText>
                </h2>
                <p className="mt-auto pt-4 pr-8 text-lg">{p.price}</p>
                {aVenda && <CardArrow />}
              </div>
            </>
          );
          const className =
            "reveal card-spotlight flex flex-col overflow-hidden text-left";
          return aVenda ? (
            <button
              key={p.slug}
              type="button"
              onClick={() => setSel(p)}
              onPointerMove={followPointer}
              className={`group ${className}`}
            >
              {content}
            </button>
          ) : (
            <div
              key={p.slug}
              onPointerMove={followPointer}
              className={className}
            >
              {content}
            </div>
          );
        })}
      </section>
      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        {sel && (
          <DialogContent className="max-w-3xl rounded-none border border-border bg-background">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="grid gap-2">
                {sel.images.length ? (
                  sel.images.map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      alt={`${sel.title} — foto ${i + 1}`}
                      className="aspect-square w-full object-cover"
                    />
                  ))
                ) : (
                  <Cover
                    src=""
                    alt={sel.title}
                    className="aspect-square w-full"
                  />
                )}
              </div>
              <div>
                {sel.availability && <CardMeta label={sel.availability} />}
                <DialogTitle className="display mt-3 text-display-md">
                  {sel.title}
                </DialogTitle>
                <p className="mt-2 text-lg">{sel.price}</p>
                <DialogDescription asChild>
                  <div
                    className="prose-cacc mt-4 text-sm"
                    dangerouslySetInnerHTML={{ __html: sel.html }}
                  />
                </DialogDescription>
                {sel.sizes.length > 0 && (
                  <div className="mt-4">
                    <p className="text-xs uppercase text-violet">Tamanhos</p>
                    <div className="mt-2 flex gap-1">
                      {sel.sizes.map((s) => (
                        <span
                          key={s}
                          className="border border-paper/30 px-3 py-1 text-sm"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <Button asChild size="cta" className="mt-6">
                  <a href={whatsappLink(sel)} target="_blank" rel="noreferrer">
                    Pedir no WhatsApp <ArrowUpRight />
                  </a>
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
