---
name: bklit-changelog
description: bklit-ui monorepo contributors only — write a changelog entry for the website (markdown article + Plotter cover drawing) at apps/web/content/changelog.
metadata:
  internal: true
---

# Bklit Changelog Skill

Write a release note for **bklitui.com/changelog**: one markdown article plus one Plotter cover drawing. The finished entry should read like a short, confident product post (Linear's changelog is the bar), not a commit log.

## Where things live

| What | Path |
|------|------|
| Entries (one `.mdx` per entry) | `apps/web/content/changelog/YYYY-MM-DD-<slug>.mdx` |
| Cover drawings (source) | `apps/web/components/changelog/changelog-drawings.tsx` |
| Cover files (exported, for OG cards) | `apps/web/public/changelog/YYYY-MM-DD-<slug>.svg` |
| Schema (frontmatter) | `apps/web/source.config.ts` → `changelog` |
| Loader / sorting / search text | `apps/web/lib/changelog.ts` |
| Index (scrubber, stage, grid, pager) | `apps/web/components/changelog/changelog-index.tsx`, `changelog-scrubber.ts` |
| Post page and its thread | `apps/web/components/changelog/changelog-post.tsx`, `changelog-spine.tsx` |
| Routes | `apps/web/app/(site)/(home)/changelog/` — `/changelog`, `/changelog/page/<n>`, `/changelog/<slug>`, `/changelog/rss.xml` |
| SEO (metadata, JSON-LD) | `apps/web/lib/changelog-seo.ts` |
| Open Graph cards | `apps/web/lib/changelog-og.ts` → `/api/og/changelog/<slug>` |

The route slug is the file name without `.mdx`. Every entry gets its own permalink, sitemap entry, RSS item, `BlogPosting` JSON-LD and a dark Open Graph card (the cover recoloured light on the dark surface) automatically; nothing else needs registering. The index shows a scrubber over every post, the post it points at, and a grid of 20 cards per page. The full article lives only on its own page, where a thread down the side lists its `##` headings and links the newer and older posts. When a new entry lands on `main`, `.github/workflows/crosspost-changelog.yml` republishes it to dev.to and Hashnode with the canonical URL set to bklit.com (cover art is dropped there and the OG card is used as the cover), so write the body to stand on its own.

## Workflow

1. **Gather facts.** For a weekly write-up, list everything merged: `git log --since=<date> --oneline`, then read each PR body. Give big features their own entry and collect the rest into one **Fixes and improvements** entry (grouped bullets: Charts / Installing / Docs and site). Read the merged PR(s) — `git log --grep="(#NNN)"`, `gh pr view NNN` — and the docs page for every API you mention. Never invent props: grep `apps/web/content/docs` for each prop name you put in a code block.
2. **Pick the slug and date.** `YYYY-MM-DD-short-kebab-name`, dated the day it merged. Several entries on one day? Add a UTC time to `date` (`2026-10-22T18:00:00Z`) — later times sort first.
3. **Make the cover** (see *Cover art* below).
4. **Write the article** (see *Writing*).
5. **Check it** in `pnpm dev` at `/changelog` and `/changelog/<slug>`, in **both light and dark** themes and at phone width. Search for a word from the body to confirm it's indexed.

## Frontmatter

```mdx
---
title: Jittered scatter plots
description: Spread overlapping points into a readable strip plot, with deterministic offsets.
date: 2026-10-22
image: /changelog/2026-10-22-scatter-jitter.svg
imageAlt: Columns of dots scattered around vertical guide lines
tags: [scatter-chart, breaking]
---
```

- `title` — the feature, not the verb: "Linear gauges", "Band and TrendLine". Sentence case, no trailing period, ≤ 6 words.
- `description` — one sentence, ≤ 100 characters. It is the post's summary in the feed and on prev/next cards, and its meta description. Says what users can now do.
- `image` / `imageAlt` — cover path under `public/`; alt describes the shapes ("A semicircle of notches…"), not the feature.
- `tags` — lower-case kebab; chart slugs where relevant (`bar-chart`), plus `breaking` for breaking changes. Tags are searchable.

## Writing

Structure:

1. **Lead paragraph (1–3 sentences).** What's new and why it matters. No heading above it, no "We're excited to…".
2. **`##` sections**, one per idea, each 1–3 short paragraphs. Headings are nouns or short phrases ("Hover follows the point", "New defaults").
3. **A closing link** to the docs page(s): `See the [scatter chart docs](/docs/components/scatter-chart).`

Code: **prose first.** Explain what users can now do in words and mention props inline (`showValue`, `exit={false}`). Use at most one code block per entry, and only when the snippet *is* the news (an install command, a one-line API that replaces a lot of work). Most entries need none — the docs link carries the code.

Style:

- Second person, present tense: "Pass `jitter` to spread them out."
- Concrete over adjectives. Name the prop, the default, the number.
- Breaking changes get their own `## New defaults` / `## Breaking changes` section with the exact props to restore the old behaviour, and the `breaking` tag.
- Open with the problem or the user's moment ("When many rows share the same date…"), then the feature.
- 150–350 words (a fixes roundup can be a longer bullet list). Cut anything a reader can't act on (refactors, internal renames, test changes).
- Use `##` and `###` only — the entry title is already the `h2` on the page. Headings render without anchors (many entries share a page).
- Link internally with root-relative paths (`/docs/...`, `/charts`, `/studio`).

## Cover art

Covers are **Plotter drawings**: thin, monochrome technical line art that shows the feature's shape or motion through one construction relationship. They use the same pen as the `/charts` and `/docs/components` plates, so the three pages read as one set. Never a screenshot, logo or text.

1. **Reuse or draw.** If a plate in `apps/web/components/docs/component-gallery/` (`cartesian`, `polar`, `fields`) already shows the feature, use it. Otherwise add a function to `changelog-drawings.tsx`, built from the helpers in `component-gallery/pen.tsx` (`Stroke`, `Scale`, `Dial`, `dot`, `box`, `arc`, `repeat`).
2. **Register it** in `changelogDrawings` under the entry's full slug.
3. **Export it**: `pnpm --filter web changelog:covers YYYY-MM-DD-<slug>` writes the flat SVG that the frontmatter's `image` points at. Re-run it whenever the drawing changes.

Rules:

- 560×440 canvas, `currentColor`, 1px strokes, no fills. Keep about 50 units clear at the sides.
- Give each stroke a `tone`: `primary` (outline, the subject), `secondary` (hatching, ticks), `guide` (construction lines). On hover and on scroll these three separate into layers, so use at least two.
- One dominant form and one idea. Spacing comes from the data or a rule, not from decoration.
- Repeating entries (such as fixes roundups) share one drawing.
- Import heavy data (maps) with `next/dynamic`, like `Choropleth`, and add it to the lazy list in `scripts/export-changelog-covers.tsx`.

The site shows the drawing itself; Open Graph cards use the exported file and are always flat. A new entry's card is captured by the `OG images` workflow after the production deploy. If you change the cover of a **published** entry, add the `og-generate` label to the PR, or its old card stays.

An entry without a drawing falls back to its `image` file: a black-on-transparent 1600×900 SVG, shown as a mask and without depth.

### Inline images

Extra diagrams inside the body use plain markdown — any `.svg` is rendered with the same masked frame:

```md
![A stepped line with a straight line running through it](/changelog/2026-10-20-trend-line.svg)
```

Use at most one inline image per entry, under the section it illustrates.

## Checklist

- [ ] File named `YYYY-MM-DD-<slug>.mdx`; `date` matches (time added if same-day ordering matters)
- [ ] Every prop / component mentioned exists in `apps/web/content/docs`; at most one code block
- [ ] Cover drawing registered and exported (`changelog:covers`); looks right in light **and** dark, and on the OG card (`/api/og/changelog/<slug>`)
- [ ] Description ≤ 100 chars; title sentence case
- [ ] Breaking changes called out with the restore props + `breaking` tag
- [ ] Ends with a docs link
- [ ] `pnpm --filter web check-types` passes (frontmatter is schema-validated at build)
