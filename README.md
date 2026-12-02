# CACC — Ciência da Computação UFPA

Site do Centro Acadêmico de Ciência da Computação da UFPA: eventos, notícias, oportunidades, vida acadêmica, projetos, a lojinha e um quadro branco compartilhado (o mural). É um site estático em [Astro](https://astro.build) publicado no Netlify; todo o conteúdo fica em Markdown, em `content/`.

## Desenvolvimento

Requer Node 24.

```sh
npm ci
npm run dev        # http://localhost:4321
```

| Script                            | O que faz                                                           |
| --------------------------------- | ------------------------------------------------------------------- |
| `npm run build`                   | Gera o site em `dist/`, validando cada arquivo de conteúdo.         |
| `npm run preview`                 | Serve o site gerado.                                                |
| `npm test`                        | Testes unitários, incluindo a verificação de sobreposição do mural. |
| `npm run typecheck`               | `astro check` (TypeScript em arquivos `.ts`, `.tsx` e `.astro`).    |
| `npm run lint`                    | ESLint.                                                             |
| `npm run format` / `format:check` | Prettier.                                                           |

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md): stack, organização do projeto e como uma página é gerada.
- [Guia de conteúdo](docs/GUIA-DE-CONTEUDO.md), para quem publica conteúdo: cada coleção e campo.
- [Mural](docs/MURAL.md): fluxo de contribuição, moderação e regras do quadro.
- [Desempenho](docs/PERFORMANCE.md) e [qualidade de código](docs/CODE-QUALITY.md).
- [CLAUDE.md](CLAUDE.md): convenções do projeto (idioma, commits, branches, código e documentação), lidas também pelo Claude Code.
