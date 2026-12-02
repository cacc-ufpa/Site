# Code quality

CI (`.github/workflows/ci.yml`) runs on every push and pull request, in this order: `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. Run `npm run format` before committing to fix formatting. The build is part of CI because it validates every content file against its schema.

## Formatting

Prettier runs with its default options plus two plugins: `prettier-plugin-astro` (formats `.astro` files) and `prettier-plugin-tailwindcss` (sorts utility classes, reading the theme from `src/styles.css`). Prettier also checks Markdown, CSS, JSON and YAML, so a content change in `content/` that isn't formatted fails CI.

The mural approval workflow commits generated files straight to `main`. `scripts/mural-approve.ts` writes frontmatter that Prettier leaves unchanged; if that output changes, keep it Prettier-formatted or `main` stops passing CI.

## Type checking

`npm run typecheck` runs `astro check`, which covers `.astro` files as well as `.ts` and `.tsx`. `tsconfig.json` extends Astro's `strictest` preset.

## Linting

ESLint uses only presets, with no rule overrides: `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-astro` recommended, `react-hooks` `recommended-latest` and `react-refresh` `vite` (both for `.tsx` only), and `eslint-plugin-prettier` recommended.

`react-refresh/only-export-components` is an error: a `.tsx` file may export only components, or Fast Refresh reloads the page instead of keeping its state. Constants shared by components go in a `.ts` module, such as `button-variants.ts` in `src/components/ui/` or `src/components/styles.ts`.

## Decisions

- **Default rules instead of custom ones.** The project follows the tools' defaults and presets, so there is no local style to agree on or maintain, and the config matches what upstream docs and generators assume.
- **Unused variables are errors.** That is the `typescript-eslint` default. `noUnusedLocals` and `noUnusedParameters` stay off in `tsconfig.json`, so the linter is the single place that reports unused code.
- **`exactOptionalPropertyTypes` is off.** Astro components routinely pass values that may be `undefined` (an optional front matter field) to optional props; with the flag on, every such prop would need `| undefined` spelled out, with no bug it would catch here.
