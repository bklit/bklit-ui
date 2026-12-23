import type {
  BlockContent,
  Code,
  Heading,
  Html,
  Link,
  Nodes,
  Paragraph,
  Parents,
  PhrasingContent,
  Root,
  RootContent,
} from "mdast";
import { gfmTableToMarkdown } from "mdast-util-gfm-table";
import type {
  MdxJsxAttribute,
  MdxJsxFlowElement,
  MdxJsxTextElement,
} from "mdast-util-mdx-jsx";
import { type Options, toMarkdown } from "mdast-util-to-markdown";
import type { Processor } from "unified";
import { skillsInstallCommand } from "../skills-install";

/**
 * Remark plugin that turns a docs page's MDX tree into plain Markdown for
 * coding agents (`/docs/<slug>.md`, `/llms-full.txt`, `Accept: text/markdown`).
 *
 * It runs inside the fumadocs-mdx compile, so the result ships as a compiled
 * `agentMarkdown` export (see `valueToExport` in `source.config.ts`). Request
 * time code never reads `content/**\/*.mdx`, which Vercel doesn't deploy.
 *
 * MDX components become what an agent can act on: install widgets become
 * shell commands, showcase code becomes fenced code, interactive-only widgets
 * (live previews, customizers, demos) are dropped. A few widgets whose data
 * lives in the app (component index, platform table) become `<!-- bklit:… -->`
 * tokens that `docs-markdown.ts` fills in at build time.
 */

export const AGENT_MARKDOWN_EXPORT = "agentMarkdown";

/** shadcn registry namespace (matches `shadcnAddItem` in `@bklitui/studio`). */
const REGISTRY_NAMESPACE = "@bklit";

export interface RemarkAgentMarkdownOptions {
  /** Origin used to absolutize root-relative links, e.g. `https://bklit.com`. */
  siteUrl?: string;
}

type JsxElement = MdxJsxFlowElement | MdxJsxTextElement;

/** Token the docs Markdown builder replaces with app data. */
export function agentToken(name: string, arg?: string): string {
  return arg ? `<!-- bklit:${name}:${arg} -->` : `<!-- bklit:${name} -->`;
}

function attribute(
  node: JsxElement,
  name: string
): MdxJsxAttribute | undefined {
  return node.attributes.find(
    (attr): attr is MdxJsxAttribute =>
      attr.type === "mdxJsxAttribute" && attr.name === name
  );
}

interface EstreeNode {
  type: string;
  start?: number;
  end?: number;
  value?: unknown;
  quasis?: { value: { cooked?: string | null; raw: string } }[];
  expressions?: unknown[];
  elements?: (EstreeNode | null)[];
  expression?: EstreeNode;
  body?: EstreeNode[];
}

function attributeExpression(attr: MdxJsxAttribute): EstreeNode | undefined {
  if (typeof attr.value !== "object" || attr.value === null) {
    return;
  }
  const program = attr.value.data?.estree as EstreeNode | undefined;
  return program?.body?.[0]?.expression;
}

/**
 * Original source text of the MDX file being converted. MDX strips leading
 * whitespace from every line of a multi-line attribute expression, so
 * template literal code samples are re-read from the source to keep their
 * indentation.
 */
let currentSource: string | undefined;

function templateFromSource(expression: EstreeNode): string | undefined {
  const { start, end } = expression;
  if (currentSource === undefined || start === undefined || end === undefined) {
    return;
  }
  const raw = currentSource.slice(start, end);
  if (!(raw.startsWith("`") && raw.endsWith("`"))) {
    return;
  }
  return raw.slice(1, -1).replace(/\\([`$\\])/g, "$1");
}

/** String value of a JSX attribute: `a="x"`, `a={"x"}` or a template literal. */
export function stringAttribute(
  node: JsxElement,
  name: string
): string | undefined {
  const attr = attribute(node, name);
  if (!attr) {
    return;
  }
  if (typeof attr.value === "string") {
    return attr.value;
  }
  const expression = attributeExpression(attr);
  if (expression?.type === "Literal" && typeof expression.value === "string") {
    return expression.value;
  }
  if (expression?.type === "TemplateLiteral" && expression.quasis) {
    const fromSource = templateFromSource(expression);
    if (fromSource !== undefined) {
      return fromSource;
    }
    if (expression.expressions?.length) {
      // Interpolated templates: keep the source text between the backticks.
      const raw = typeof attr.value === "object" ? attr.value?.value : "";
      return raw?.trim().replace(/^`|`$/g, "");
    }
    return expression.quasis
      .map((quasi) => quasi.value.cooked ?? quasi.value.raw)
      .join("");
  }
}

/** `a={["x", "y"]}` → `["x", "y"]`. */
export function stringArrayAttribute(node: JsxElement, name: string): string[] {
  const attr = attribute(node, name);
  if (!attr) {
    return [];
  }
  const expression = attributeExpression(attr);
  if (expression?.type !== "ArrayExpression") {
    return [];
  }
  return (expression.elements ?? []).flatMap((element) =>
    element?.type === "Literal" && typeof element.value === "string"
      ? [element.value]
      : []
  );
}

function code(value: string, lang = "tsx"): Code {
  return { type: "code", lang, value: value.replace(/^\n+|\s+$/g, "") };
}

function paragraph(children: PhrasingContent[]): Paragraph {
  return { type: "paragraph", children };
}

function text(value: string): PhrasingContent {
  return { type: "text", value };
}

function html(value: string): Html {
  return { type: "html", value };
}

function installation(node: JsxElement): RootContent[] {
  const name = stringAttribute(node, "name");
  if (!name) {
    return [];
  }
  const dependencies = stringArrayAttribute(node, "dependencies");
  const manual: PhrasingContent[] = dependencies.length
    ? [
        text("Manual install: add the dependencies ("),
        { type: "inlineCode", value: `npm install ${dependencies.join(" ")}` },
        text("), then copy the source files listed in the registry item "),
      ]
    : [
        text(
          "Manual install: copy the source files listed in the registry item "
        ),
      ];
  return [
    code(`npx shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`, "bash"),
    paragraph([
      text(
        "Without shadcn/ui, use the Bklit CLI. It needs Tailwind CSS and sets up the rest:"
      ),
    ]),
    code(`npx @bklit/add ${name}`, "bash"),
    paragraph([
      text("Without Tailwind CSS, install the charts as a package (beta), "),
      { type: "inlineCode", value: "npm install @bklit/ui@beta" },
      text(". See "),
      {
        type: "link",
        url: "/docs/npm-package",
        children: [text("npm package")],
      },
      text("."),
    ]),
    paragraph([
      ...manual,
      {
        type: "link",
        url: `/r/${name}.json`,
        children: [{ type: "inlineCode", value: `/r/${name}.json` }],
      },
      text(" and update the import paths to match your project."),
    ]),
  ];
}

function packageManager(node: JsxElement): RootContent[] {
  const name = stringAttribute(node, "name");
  if (!name) {
    return [];
  }
  if (name.startsWith("__deps:")) {
    return [code(`npm install ${name.slice("__deps:".length)}`, "bash")];
  }
  return [code(`npx shadcn@latest add ${REGISTRY_NAMESPACE}/${name}`, "bash")];
}

const CALLOUT_LABELS: Record<string, string> = {
  info: "Note",
  warn: "Warning",
  warning: "Warning",
  error: "Error",
  success: "Tip",
};

function callout(node: JsxElement, children: RootContent[]): RootContent[] {
  const type = stringAttribute(node, "type") ?? "info";
  const title =
    stringAttribute(node, "title") ?? CALLOUT_LABELS[type] ?? "Note";
  return [
    {
      type: "blockquote",
      children: [
        paragraph([{ type: "strong", children: [text(title)] }]),
        ...(children as BlockContent[]),
      ],
    },
  ];
}

function studioLink(node: JsxElement): RootContent[] {
  const slug = stringAttribute(node, "slug");
  const url = slug ? `/studio?chart=${slug}` : "/studio";
  const link: Link = {
    type: "link",
    url,
    children: [text("Open in Studio")],
  };
  return node.type === "mdxJsxTextElement" ? [link] : [paragraph([link])];
}

const HEADING_TAG = /^h([1-6])$/;
const LOWERCASE_TAG = /^[a-z]/;
const TRAILING_SLASH = /\/$/;

/** fumadocs layout components whose children are regular docs content. */
const LAYOUT_COMPONENTS = new Set([
  "Accordion",
  "Accordions",
  "Card",
  "Cards",
  "Step",
  "Steps",
  "Tab",
  "Tabs",
]);

/** Replacement nodes for one JSX element (children already converted). */
function convertElement(
  node: JsxElement,
  children: RootContent[]
): RootContent[] {
  const name = node.name ?? "";
  switch (name) {
    case "ComponentShowcase": {
      const source = stringAttribute(node, "code");
      return source
        ? [code(source, stringAttribute(node, "lang") ?? "tsx")]
        : [];
    }
    case "InstallationTabs":
      return installation(node);
    case "SkillsInstallCommand":
      return [
        code(skillsInstallCommand(stringAttribute(node, "skill")), "bash"),
      ];
    case "SkillPrompt": {
      const prompt = stringAttribute(node, "text");
      return prompt ? [code(prompt, "text")] : [];
    }
    case "PackageManagerTabs":
      return packageManager(node);
    case "Callout":
      return callout(node, children);
    case "OpenInStudioButton":
      return studioLink(node);
    case "ComponentsList":
      return [
        html(
          agentToken(
            "components-list",
            stringAttribute(node, "section") ?? "components"
          )
        ),
      ];
    case "PlatformCompat":
      return [html(agentToken("platform-compat"))];
    case "SocialLinks":
      return [html(agentToken("social-links"))];
    case "a": {
      const href = stringAttribute(node, "href");
      return href
        ? [{ type: "link", url: href, children: children as PhrasingContent[] }]
        : children;
    }
    case "br":
      return [{ type: "break" }];
    case "code":
      return [{ type: "inlineCode", value: plainText(children) }];
    case "strong":
    case "b":
      return [{ type: "strong", children: children as PhrasingContent[] }];
    case "em":
    case "i":
      return [{ type: "emphasis", children: children as PhrasingContent[] }];
    default:
      break;
  }
  const heading = HEADING_TAG.exec(name);
  if (heading) {
    const depth = Number(heading[1]) as Heading["depth"];
    return [
      {
        type: "heading",
        depth,
        children: inline(children),
      },
    ];
  }
  // Fragments, plain HTML wrappers (div, span, p…) and layout components:
  // keep their content.
  if (name === "" || LOWERCASE_TAG.test(name) || LAYOUT_COMPONENTS.has(name)) {
    return children;
  }
  // Any other component is a live preview, demo or customizer: drop it.
  return [];
}

function plainText(nodes: Nodes[]): string {
  return nodes
    .map((node) => {
      if ("value" in node && typeof node.value === "string") {
        return node.value;
      }
      if ("children" in node) {
        return plainText(node.children as Nodes[]);
      }
      return "";
    })
    .join("");
}

/** Flatten paragraphs into phrasing content (for headings built from HTML). */
function inline(nodes: RootContent[]): PhrasingContent[] {
  return nodes.flatMap((node) =>
    node.type === "paragraph" ? node.children : [node as PhrasingContent]
  );
}

const DROPPED = new Set(["mdxjsEsm", "mdxFlowExpression", "mdxTextExpression"]);

function transformChildren(parent: Parents) {
  const next: RootContent[] = [];
  for (const child of parent.children as RootContent[]) {
    next.push(...transformNode(child));
  }
  (parent as { children: RootContent[] }).children = next;
}

function transformNode(node: RootContent): RootContent[] {
  if (DROPPED.has(node.type)) {
    return [];
  }
  if ("children" in node) {
    transformChildren(node);
  }
  if (node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") {
    return convertElement(node, node.children as RootContent[]);
  }
  // Paragraphs left empty by dropped inline components.
  if (
    node.type === "paragraph" &&
    plainText(node.children as Nodes[]).trim() === "" &&
    !node.children.some((child) => child.type === "image")
  ) {
    return [];
  }
  return [node];
}

/** Root-relative links (`/docs/…`) → absolute, so they work out of context. */
function absolutizeLinks(node: Nodes, siteUrl: string) {
  if (
    (node.type === "link" ||
      node.type === "image" ||
      node.type === "definition") &&
    node.url.startsWith("/") &&
    !node.url.startsWith("//")
  ) {
    node.url = `${siteUrl.replace(TRAILING_SLASH, "")}${node.url}`;
  }
  if ("children" in node) {
    for (const child of node.children) {
      absolutizeLinks(child, siteUrl);
    }
  }
}

/** Convert an MDX tree to agent Markdown. Mutates a deep copy, not `tree`. */
export function mdxTreeToAgentMarkdown(
  tree: Root,
  options: RemarkAgentMarkdownOptions & {
    extensions?: Options["extensions"];
    /** MDX source `tree` was parsed from (keeps code sample indentation). */
    source?: string;
  } = {}
): string {
  const copy = stripPositions(tree) as Root;
  currentSource = options.source;
  try {
    transformChildren(copy);
  } finally {
    currentSource = undefined;
  }
  if (options.siteUrl) {
    absolutizeLinks(copy, options.siteUrl);
  }
  return toMarkdown(copy, {
    bullet: "-",
    emphasis: "_",
    fences: true,
    rule: "-",
    // Compact tables: column-aligned padding bloats wide prop tables.
    extensions: [
      ...(options.extensions ?? []),
      gfmTableToMarkdown({ tablePipeAlign: false }),
    ],
  })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Shallow-copy every node (minus `position`) so edits never touch `tree`. */
function stripPositions(node: Nodes): Nodes {
  const { position: _position, ...rest } = node as Nodes & {
    position?: unknown;
  };
  const copy = { ...rest } as Nodes & { children?: Nodes[] };
  if ("attributes" in copy) {
    copy.attributes = copy.attributes.map((attr) => ({ ...attr }));
  }
  if (copy.children) {
    copy.children = copy.children.map(stripPositions);
  }
  return copy;
}

export function remarkAgentMarkdown(
  this: Processor,
  options: RemarkAgentMarkdownOptions = {}
) {
  // remark-mdx / remark-gfm register their serializers here.
  const { toMarkdownExtensions: extensions } = this.data() as {
    toMarkdownExtensions?: Options["extensions"];
  };
  return (
    tree: Root,
    file: { data: Record<string, unknown>; value?: unknown }
  ) => {
    file.data[AGENT_MARKDOWN_EXPORT] = mdxTreeToAgentMarkdown(tree, {
      ...options,
      extensions,
      source:
        typeof file.value === "string" ? file.value : String(file.value ?? ""),
    });
  };
}
