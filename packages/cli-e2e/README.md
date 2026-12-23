# CLI end-to-end tests

Creates real Next.js and Vite apps, adds the area chart with the published CLI, builds each app and checks the chart in a browser.

| App | How the chart is added |
| --- | --- |
| Tailwind only | `npx @bklit/add area-chart`, which sets shadcn up first |
| Tailwind and shadcn | `npx @bklit/add area-chart` |
| Neither | `@bklit/add` explains it needs Tailwind, then `npm install @bklit/ui` |

```sh
pnpm --filter @bklitui/cli-e2e exec playwright install chromium   # once
pnpm --filter @bklitui/cli-e2e e2e
pnpm --filter @bklitui/cli-e2e report                             # http://localhost:3040
```

The report shows each terminal next to the chart it produced, and updates while the tests run. Use `-g next` or `-g vite-shadcn` to run some of the apps.

- It needs a network connection and `python3`, which gives the CLI a real terminal. It isn't part of `pnpm test`.
- `@bklit/ui` is packed from `packages/npm-ui`. To test the npm version, set `BKLIT_UI=@bklit/ui@beta`.
- The apps are created in `bklit-cli-e2e` in your temp folder and kept afterwards, so you can open them.
