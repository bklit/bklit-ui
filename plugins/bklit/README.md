# Bklit UI plugin for Claude

Skills for [Bklit UI](https://bklit.com), composable React and React Native
charts installed as source with the shadcn CLI.

| Skill | Use it to |
|---|---|
| `bklit-ui` | Install, compose, theme and animate Bklit charts |
| `bklit-ui-design` | Turn plain-language styling requests into Bklit components and props that fit the host app |
| `bklit-ui-migrate` | Move charts from Recharts, shadcn/ui charts or TanStack Charts to Bklit |
| `bklit-ui-vocabulary` | Turn a loose description of a chart or chart part into its exact term and prop |

Docs: https://bklit.com/docs/skills

This folder is generated from the `skills/` folder of
[bklit/bklit-ui](https://github.com/bklit/bklit-ui) for Anthropic's plugin
directory. Edit the skills there, not here. The full skills (with their
detection scripts) also install with `npx skills add bklit/bklit-ui`, or in
Claude Code with `/plugin marketplace add bklit/bklit-ui` and
`/plugin install bklit@bklit-ui`.

## Privacy

This plugin is Markdown instructions only. It has no code, MCP servers,
hooks or telemetry, and it does not collect, store or send any personal
data or credentials.

When you ask for a chart, the skills tell Claude to run the shadcn CLI in
your project. The CLI downloads public component source from
`https://bklit.com/r/<item>.json`. No project files or personal data are
sent with that request. Questions: https://github.com/bklit/bklit-ui/issues

MIT licensed, see [LICENSE](./LICENSE).
