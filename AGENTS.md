# Agent guide (bklit-ui contributors)

This repo uses **Agent Skills** in `.agents/skills/` for monorepo-specific workflows. Read the relevant skill before acting — do not guess at file layout.

## Building or editing a chart

**Always read and follow `.agents/skills/bklit-studio/SKILL.md` first.**

**Name chart parts with `skills/bklit-ui-vocabulary/SKILL.md`.** Before acting on a request about a part of a chart ("the pill", "the box on hover", "the line that follows the mouse"), map the user's words to the glossary term and its prop. If two terms could fit, ask rather than guess. Tooltip anatomy: **crosshair**, **hover dots**, **panel**, **x-axis pill** (`ChartTooltip`); optional **y-axis pill** (`ChartCrosshair`). When the team settles a new term, add it to the glossary and its evals.

Develop and preview charts in **Studio** at **http://localhost:3000/studio** (`pnpm dev` from repo root). Use `?chart=<slug>` for a specific chart (slugs in `packages/studio/src/chart-slugs.ts`).

The local **`/playground`** route is **deprecated** (redirects to Studio). Do not scaffold `apps/web/app/playground/` or `apps/web/components/playground/` for new work.

Committed building blocks (do not reimplement):

| Area | Path |
|------|------|
| Studio app shell | `apps/web/app/studio/page.tsx` → `@bklitui/studio` `StudioShell` |
| Chart registry + preview render | `packages/studio/src/lib/registry.tsx` |
| Layer tree (components panel) | `packages/studio/src/lib/studio-components.ts` |
| Control groups | `packages/studio/src/lib/registry-control-groups.ts` |
| URL state | `packages/studio/src/lib/studio-parsers.ts` |
| Chart primitives | `packages/ui/src/charts/` |

**Pane rules:** left = layers + data + motion; right = selected layer properties; visibility = layer eye toggles.

## Shipping a chart to production

Read `.agents/skills/bklit-ship/SKILL.md` when the chart API is stable in `packages/ui` and Studio.

## The npm package

`packages/npm-ui` builds `@bklit/ui` from `packages/ui/src/charts`, for apps without Tailwind or shadcn/ui. There is no second copy of the charts: edit them in `packages/ui`. The build prefixes Tailwind classes with `bk:` and fails when a chart reads a CSS variable that has no default. When you add a chart color, give it a light and dark default in `packages/npm-ui/styles/tokens.css`.

## Other contributor skills

| Skill | When |
|-------|------|
| `bklit-studio` | New or existing chart — prototype and edit in `/studio` |
| `bklit-ship` | Ship chart to docs, gallery, shadcn registry |
| `bklit-studio-chart-performance` | Studio chart FPS audit, pan/zoom jank, Motion subscription cleanup |
| `bklit-changelog` | Write a website changelog entry (markdown + geometric cover art) |
| `pr-open` | Commit, push, open PR (bklit-ui checklist) |
| `unit-tests` | Adding tests — avoid over-testing |
| `turborepo` | Monorepo tasks, turbo.json, caching |
| `shadcn` | shadcn/ui components in this repo |
| `add-x-tweet` | Homepage testimonial from an X URL |
| `wiki-llms-text` | Generate llms.txt for docs |

## Public vs contributor skills

- **Public** skills for app developers live in `skills/` (`bklit-ui`, `bklit-ui-design`, `bklit-ui-migrate`, `bklit-ui-vocabulary`) and install with `npx skills add bklit/bklit-ui`. Keep them in sync with `packages/ui` and `apps/web/content/docs/skills/`.
- The **Claude Code plugin** (`.claude-plugin/marketplace.json`, `/plugin install bklit@bklit-ui`) ships the whole `skills/` folder through a `git-subdir` source, so a new public skill is picked up automatically. Never point it at `.agents/skills/`. Run `claude plugin validate .` after editing the manifest.
  - `plugins/bklit/` is a **generated** copy of the public skills for Anthropic's plugin directory (submitted as subfolder `plugins/bklit`): Markdown only, no scripts, `!` injections or `allowed-tools`. In it Claude never runs a package or CLI command (the generator rewrites every `npx`/`pnpm dlx`/… as a command for the user to run) and never fetches a link (URLs lose their scheme; project context comes from local files); the build fails on any command or URL that breaks this. Never edit it by hand: change `skills/`, then run `pnpm plugin:build` and commit the result (CI runs `pnpm plugin:check`). If a skill edit moves text the generator rewrites, the build fails: update the edits in `scripts/build-claude-plugin.mjs`.
- The **Cursor plugin** (`.cursor-plugin/plugin.json`, with its MCP config in `.cursor-plugin/mcp.json`) sets `"skills": "./skills/"`. Never point it at `.agents/skills/`.
- **Contributor** skills in `.agents/skills/` must keep `metadata:` → `internal: true` (an unquoted YAML boolean) in their frontmatter so the skills CLI does not ship them to users. The published CLI ignores the string `"true"`. Each skill's `name` must equal its folder name.

`bklit-playground` is **deprecated** — see `.agents/skills/bklit-playground/SKILL.md` for the redirect to `bklit-studio`.
