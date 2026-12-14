# Docs "Customize" panels

The card under a docs page's top preview: **Customize** heading, `[Copy code] [Reset] [Replay]`, and a grid of controls that drive the preview.

## Pieces

| File | What |
|------|------|
| `customize-context.tsx` | `CustomizeProvider` (added by `ComponentPreview` when `controls` is set) and `useCustomize(defaults)` → `{ values, setValue, reset, replay, triggerReplay }` |
| `customize-panel.tsx` | `CustomizePanel` — the card. Props: `controls`, `defaults`, `code?(values)`, `onChange?`, `onReset?`, `replay?`, `actions?` (extra buttons such as "New data") |
| `customize-fields.tsx` | Stateless field grid: `select`, `segmented`, `slider`, `toggle`, `color` (swatches) |
| `types.ts` | `CustomizeControl` union; `visibleWhen` / `disabledWhen` rules are plain data |
| `studio-controls.ts` | **Server only.** `studioControls(slug, picks)` reads Studio's sidebar metadata (labels, ranges, options, visibility rules) so docs stay in sync with Studio. Throws at build time if a Studio key disappears |
| `snippet.ts` | `prop()`, `jsx()`, `snippet()` — Copy code that only spells out non-default props |
| `color-options.ts` | Theme swatch sets (`CHART_COLOR_OPTIONS`, `CHART_GUIDE_COLOR_OPTIONS`) |
| `pattern-options.ts` | Pattern preset `select` options; Studio `pattern` controls map onto them |
| `data-variants.ts` | `varyRows()` — rescaled demo data for a "New data" action |
| `curves.ts` | Studio curve ids → d3 factories, plus `curve={…}` / import codegen |
| `pages/<page>.tsx` + `pages/<page>.client.tsx` | One pair per docs page |

## Adding a panel to a page

1. `pages/<page>.client.tsx` (`"use client"`): a `DEFAULTS` object (the preview's current look), a `…CustomizePreview` that calls `useCustomize(DEFAULTS)` and keys the chart on `replay`, a `…Snippet(values)` and a `…CustomizeControls({ controls })` that renders `CustomizePanel`.
2. `pages/<page>.tsx` (server): `…Customize()` passes `studioControls(slug, [...picks])` to the client controls, and re-exports the preview.
3. MDX: `<ComponentPreview controls={<XCustomize />} registryName="…"><XCustomizePreview /></ComponentPreview>`.

Pages with no Studio equivalent skip the server file: pass hand-written `CustomizeControl[]` straight to `CustomizePanel` from the client file.

Picks are a Studio key (`"curve"`), a key with overrides (`{ studio: "gridStroke", options: CHART_GUIDE_COLOR_OPTIONS }`, `{ studio: "showHighlight", componentId: "chart" }`, `as: "segmented"`), or a hand-written control. Studio's metadata never reaches the browser — only the picked controls, as JSON.
