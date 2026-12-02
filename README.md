# CACC — Ciência da Computação UFPA

Website of the Centro Acadêmico de Ciência da Computação at UFPA: events, news, opportunities, academic life, projects, the shop and a shared whiteboard (the mural). It is a static [Astro](https://astro.build) site deployed on Netlify; all content lives as Markdown in `content/`.

## Development

Requires Node 24.

```sh
npm ci
npm run dev        # http://localhost:4321
```

| Script                            | What it does                                                    |
| --------------------------------- | --------------------------------------------------------------- |
| `npm run build`                   | Builds the site into `dist/`, validating every content file.    |
| `npm run preview`                 | Serves the built site.                                          |
| `npm test`                        | Unit tests, including the mural overlap check.                  |
| `npm run typecheck`               | `astro check` (TypeScript in `.ts`, `.tsx` and `.astro` files). |
| `npm run lint`                    | ESLint.                                                         |
| `npm run format` / `format:check` | Prettier.                                                       |

## Documentation

- [Architecture](docs/ARCHITECTURE.md): stack, project layout and how a page is built.
- [Content guide](docs/GUIA-DE-CONTEUDO.md) (in Portuguese, for the people who publish content): every collection and field.
- [Mural](docs/MURAL.md): contribution flow, moderation and board rules.
- [Performance](docs/PERFORMANCE.md) and [code quality](docs/CODE-QUALITY.md).
