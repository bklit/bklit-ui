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
directory. Edit the skills there, not here. The full skills, with their
detection scripts, also install in Claude Code with
`/plugin marketplace add bklit/bklit-ui` and `/plugin install bklit@bklit-ui`.

## Privacy

This plugin is Markdown instructions only. It has no code, MCP servers,
hooks or telemetry, and it does not collect, store or send any personal
data or credentials.

The plugin runs nothing itself and fetches nothing. Claude reads your
project's files (`components.json`, `package.json`, your stylesheet and
`components/charts/`) with its local file tools. When a chart needs
installing, Claude shows you the exact shadcn CLI command and asks you to run
it in your project; it does not run package or CLI commands for you. Web
links in the skills are for you to open; Claude is told not to fetch them.
Questions: https://github.com/bklit/bklit-ui/issues

MIT licensed, see [LICENSE](./LICENSE).
