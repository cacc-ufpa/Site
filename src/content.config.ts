import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import {
  avisoSchema,
  contribuicaoSchema,
  eventoSchema,
  gestaoSchema,
  manualSchema,
  noticiaSchema,
  oportunidadeSchema,
  paginaAcademicaSchema,
  produtoSchema,
  projetoSchema,
  recursoSchema,
  siteSchema,
} from "@/lib/schemas";

/**
 * Lê `content/<pasta>/*.md`. Os modelos terminam em `.md.example`, então nunca entram. O id é o nome do arquivo como
 * foi escrito, o que mantém as URLs dos artigos (`/noticias/<arquivo>`) inalteradas.
 */
const markdown = (folder: string, pattern = "*.md") =>
  glob({
    pattern,
    base: `./content/${folder}`,
    generateId: ({ entry }) => entry.replace(/\.md$/, ""),
  });

export const collections = {
  eventos: defineCollection({
    loader: markdown("eventos"),
    schema: eventoSchema,
  }),
  projetos: defineCollection({
    loader: markdown("projetos"),
    schema: projetoSchema,
  }),
  acervo: defineCollection({
    loader: markdown("acervo"),
    schema: recursoSchema,
  }),
  manuais: defineCollection({
    loader: markdown("manuais"),
    schema: manualSchema,
  }),
  avisos: defineCollection({ loader: markdown("avisos"), schema: avisoSchema }),
  lojinha: defineCollection({
    loader: markdown("lojinha"),
    schema: produtoSchema,
  }),
  gestao: defineCollection({
    loader: markdown("gestao"),
    schema: gestaoSchema,
  }),
  site: defineCollection({
    loader: markdown("", "site.md"),
    schema: siteSchema,
  }),
  noticias: defineCollection({
    loader: markdown("noticias"),
    schema: noticiaSchema,
  }),
  oportunidades: defineCollection({
    loader: markdown("oportunidades"),
    schema: oportunidadeSchema,
  }),
  vidaAcademica: defineCollection({
    loader: markdown("vida-academica"),
    schema: paginaAcademicaSchema,
  }),
  mural: defineCollection({
    loader: markdown("mural"),
    schema: contribuicaoSchema,
  }),
};
