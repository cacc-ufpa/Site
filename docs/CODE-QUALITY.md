# Qualidade de código

O CI (`.github/workflows/ci.yml`) roda a cada push e pull request, nesta ordem: `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test` e `npm run build`. Rode `npm run format` antes de commitar para corrigir a formatação. O build faz parte do CI porque valida cada arquivo de conteúdo contra o seu schema.

## Formatação

O Prettier roda com as opções padrão e dois plugins: `prettier-plugin-astro` (formata arquivos `.astro`) e `prettier-plugin-tailwindcss` (ordena as classes utilitárias, lendo o tema de `src/styles.css`). O Prettier também verifica Markdown, CSS, JSON e YAML, então uma mudança de conteúdo em `content/` que não esteja formatada faz o CI falhar.

O workflow de aprovação do mural commita arquivos gerados direto na `main`. `scripts/mural-approve.ts` escreve um frontmatter que o Prettier mantém como está; se essa saída mudar, mantenha-a formatada pelo Prettier ou a `main` deixa de passar no CI.

## Checagem de tipos

`npm run typecheck` roda `astro check`, que cobre arquivos `.astro`, além de `.ts` e `.tsx`. O `tsconfig.json` estende o preset `strictest` do Astro.

## Lint

O ESLint usa só presets, sem sobrescrever regras: `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-astro` recommended, `react-hooks` `recommended-latest` e `react-refresh` `vite` (ambos só para `.tsx`), e `eslint-plugin-prettier` recommended.

`react-refresh/only-export-components` é um erro: um arquivo `.tsx` só pode exportar componentes, ou o Fast Refresh recarrega a página em vez de manter o estado. Constantes compartilhadas por componentes ficam em um módulo `.ts`, como `button-variants.ts` em `src/components/ui/` ou `src/components/styles.ts`.

## Decisões

- **Regras padrão em vez de regras próprias.** O projeto segue os padrões e presets das ferramentas, então não há estilo local para combinar ou manter, e a configuração bate com o que a documentação e os geradores das ferramentas esperam.
- **Variáveis não usadas são erros.** Esse é o padrão do `typescript-eslint`. `noUnusedLocals` e `noUnusedParameters` ficam desligados no `tsconfig.json`, para que o linter seja o único lugar que aponta código não usado.
- **`exactOptionalPropertyTypes` fica desligado.** Componentes Astro frequentemente passam valores que podem ser `undefined` (um campo opcional do frontmatter) para props opcionais; com a flag ligada, cada uma dessas props precisaria de `| undefined` explícito, sem nenhum bug que ela pegasse aqui.
- **Português como idioma do projeto.** O site é mantido por estudantes do CACC; documentação, comentários, commits, PRs e issues em português deixam o histórico legível para qualquer colaborador. Identificadores continuam em inglês, como no ecossistema das ferramentas. As regras estão no [CLAUDE.md](../CLAUDE.md).
