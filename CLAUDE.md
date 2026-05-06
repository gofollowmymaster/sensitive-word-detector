# CLAUDE.md

> See [AGENTS.md](./AGENTS.md) for the full repository guidelines. This file is a quick-reference card for Claude Code.

## Quick Reference

**Stack:** Plasmo browser extension · TypeScript · React · Ant Design · UnoCSS · pnpm

```bash
pnpm dev       # Dev build (load build/chrome-mv3-dev in Chrome)
pnpm build     # Production bundle
pnpm package   # Distribution package
pnpm prettier --check .   # Verify formatting
pnpm prettier --write .   # Auto-fix formatting
```

## Path Alias

`~` maps to project root — use `~/utils/domain-matcher` not `./../../utils/domain-matcher`.

## Code Style (Prettier-enforced)

2-space indent, double quotes, no semicolons, 80-char width, sorted imports.
`camelCase` variables/functions, `PascalCase` components/types, `kebab-case` folders.

**500-line hard limit per file.** Split into `components/`, `hooks/`, `utils/`, `types/`, `styles/` when approaching the limit.

## Directory Structure

| Directory | Purpose |
|-----------|---------|
| `background/` | Extension lifecycle (service worker) |
| `contents/` | Content scripts — page scanning & highlighting |
| `popup/` | Browser action popup UI |
| `options/` | Settings & word management page |
| `services/` | Business logic (cloud sync, API interceptor, page alert) |
| `storage/` | Word persistence layer |
| `utils/` | Pure utilities (DOM, domain matching, word matching) |
| `constants/` | App-wide constants |
| `types/` | TypeScript type definitions |

## Conventions

- SRP: presentational components render only; hooks orchestrate state/behavior; utils stay pure.
- OCP: add new modules rather than inflating existing files.
- UnoCSS for styling (max 5 utility classes per element; use Less if more).
- Use existing `antd` / `@ant-design/icons`; only wrap for domain-specific needs.
- Commit style: `feat:`, `fix:`, etc. One change per commit.

## Security

No secrets in code. `.env` for local values; `example.env` is the template.
Review manifest permissions when changing storage, active tab, or host access.
