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

Frontend implementation should follow core design principles. Components, hooks, and methods must respect the Single Responsibility Principle: presentational components should focus on rendering, hooks should focus on state and behavior orchestration, and utility methods should stay pure and domain-focused. Favor the Open/Closed Principle when extending features: add new modules, compose behavior, or split responsibilities instead of continually inflating an existing file with unrelated concerns such as UI rendering, state management, data transformation, and protocol handling in one place.

Single files must stay under 500 physical lines. If a component, hook, utility, or page grows beyond that limit, split or refactor it instead of working around the limit with comment folding or large helper blocks in the same file. Prefer splitting oversized files by `components`, `hooks`, `utils`, `types`, and `styles`. Large page containers should be broken into child components and aggregator hooks; large hooks should be split by data loading, actions, and derived state; large utility files should be divided by domain capability.

Prefer UnoCSS for day-to-day styling, primarily as inline utility classes written directly in JSX or TSX, for example `p-2`, `text-sm`, `flex`, or `gap-2`. Do not move normal page-level styling into a centralized `uno.css` shortcut layer. Global UnoCSS files should be limited to resets, theme tokens, or third-party overrides when needed.

Keep UnoCSS readable by limiting the number of utility classes per element to a maximum of 5. If an element requires more than 5 utility classes, use Less instead. A small group of inline utility classes is preferred over prematurely extracting styles. When utility strings become hard to read or maintain, first consider simplifying the markup or splitting responsibilities. Use Less for cases that are genuinely a better fit for traditional styling, such as deep nesting, complex pseudo states, repeated style blocks, or third-party component overrides.

This project already uses `antd` and `@ant-design/icons`. Prefer existing Ant Design components for common UI building blocks such as forms, tables, tabs, cards, modals, alerts, buttons, and icons instead of re-implementing them from scratch. Build custom wrappers only when there is a clear domain-specific need, and keep those wrappers thin so they do not hide standard Ant Design behavior unnecessarily.

## Testing Guidelines
There is no automated test suite configured yet. For now, validate changes with `pnpm build` and manual browser checks in the flows you changed, especially popup, options, and content highlighting behavior. When tests are added, place them near the feature or under `tests/`, and name them `*.test.ts` or `*.test.tsx`.

## Commit & Pull Request Guidelines
Follow the existing conventional-style history, for example `feat: add domain filter` or `fix: avoid duplicate highlights`. Keep each commit scoped to one change. Pull requests should include a short summary, manual verification steps, linked issues when relevant, and screenshots or recordings for UI changes in `popup/`, `options/`, or content scripts.

## Security & Configuration Tips
Do not commit secrets. Store local values in `.env` and keep `example.env` as the documentation template. Review `manifest` permissions in `package.json` carefully when changing storage usage, active tab behavior, or host access.
