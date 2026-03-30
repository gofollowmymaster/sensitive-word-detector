# Repository Guidelines

## Project Structure & Module Organization
This is a Plasmo browser extension built with TypeScript and React. Feature entrypoints live at the repo root: `background/` for extension lifecycle logic, `contents/` for page scanning and highlighting, `popup/` for the browser action UI, and `options/` for settings and word management. Shared code lives in `services/`, `storage/`, `utils/`, `constants/`, and `types/`. Static assets are stored in `assets/`. Use the `~` alias for root imports, for example `~/utils/domain-matcher`.

## Build, Test, and Development Commands
Use `pnpm`; the repo is locked with `pnpm-lock.yaml`.

- `pnpm dev`: starts the Plasmo dev build; load `build/chrome-mv3-dev` in Chrome.
- `pnpm build`: creates a production bundle in `build/`.
- `pnpm package`: packages the extension for distribution.
- `pnpm prettier --check .`: verifies formatting before review.
- `pnpm prettier --write .`: reformats the repository.

## Coding Style & Naming Conventions
Prettier is the enforced formatter, with 2-space indentation, double quotes, no semicolons, 80-character line width, and sorted imports via `@ianvs/prettier-plugin-sort-imports`. Prefer focused TypeScript modules and small React components. Use `camelCase` for variables and functions, `PascalCase` for React components and types, and `kebab-case` for folder names. Keep Plasmo entry files named by role, such as `popup/index.tsx` or `background/index.ts`.

## Testing Guidelines
There is no automated test suite configured yet. For now, validate changes with `pnpm build` and manual browser checks in the flows you changed, especially popup, options, and content highlighting behavior. When tests are added, place them near the feature or under `tests/`, and name them `*.test.ts` or `*.test.tsx`.

## Commit & Pull Request Guidelines
Follow the existing conventional-style history, for example `feat: add domain filter` or `fix: avoid duplicate highlights`. Keep each commit scoped to one change. Pull requests should include a short summary, manual verification steps, linked issues when relevant, and screenshots or recordings for UI changes in `popup/`, `options/`, or content scripts.

## Security & Configuration Tips
Do not commit secrets. Store local values in `.env` and keep `example.env` as the documentation template. Review `manifest` permissions in `package.json` carefully when changing storage usage, active tab behavior, or host access.
