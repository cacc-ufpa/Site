# Code quality

CI (`.github/workflows/ci.yml`) runs on every push and pull request, in this order: `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Run `npm run format` before committing to fix formatting.

## Formatting

Prettier runs with its default options. `.prettierrc` is an empty object on purpose: without a config file, editor extensions fall back to their own settings instead of Prettier's defaults. Prettier also checks Markdown, CSS, JSON and YAML, so a content change in `content/` that isn't formatted fails CI.

The mural approval workflow commits generated files straight to `main`. `scripts/mural-approve.ts` writes frontmatter that Prettier leaves unchanged; if that output changes, keep it Prettier-formatted or `main` stops passing CI.

## Linting

ESLint uses only presets, with no rule overrides: `@eslint/js` recommended, `typescript-eslint` recommended, `react-hooks` `recommended-latest`, `react-refresh` `vite` and `eslint-plugin-prettier` recommended.

`react-refresh/only-export-components` is an error: a `.tsx` file may export only components, or React Fast Refresh reloads the page instead of keeping its state. Constants and hooks shared by components go in a `.ts` module next to them, such as `button-variants.ts` or `use-sidebar.ts` in `src/components/ui/`.

## Decisions

- **Default rules instead of custom ones.** The project follows the tools' defaults and presets, so there is no local style to agree on or maintain, and the config matches what upstream docs and generators assume.
- **Unused variables are errors.** That is the `typescript-eslint` default. `noUnusedLocals` and `noUnusedParameters` stay off in `tsconfig.json`, so the linter is the single place that reports unused code.
