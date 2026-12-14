/**
 * Helpers for "Copy code": build JSX that only spells out props that differ
 * from the component's own defaults, so the snippet stays short.
 */

type PropValue = string | number | boolean | null | undefined;

/**
 * One JSX attribute, or `null` when `value` equals `defaultValue` (the
 * component's default, so the prop can be left out).
 *
 * prop("curve", "linear") → `curve="linear"`; prop("dots", true) → `dots`;
 * prop("grid", false, true) → `grid={false}`; prop("width", 2, 2) → null.
 */
export function prop(
  name: string,
  value: PropValue,
  defaultValue?: PropValue
): string | null {
  if (value === undefined || value === null || value === defaultValue) {
    return null;
  }
  if (value === true) {
    return name;
  }
  if (typeof value === "string") {
    return `${name}="${value}"`;
  }
  return `${name}={${typeof value === "number" ? round(value) : value}}`;
}

/** An attribute whose value is raw JS (`{…}` added for you). */
export function exprProp(name: string, expression: string | null | false) {
  return expression ? `${name}={${expression}}` : null;
}

function round(n: number) {
  return Number.parseFloat(n.toFixed(3));
}

type Child = string | null | false | undefined;

/**
 * A JSX element. Attributes go on one line when short, else one per line;
 * `children` are indented. Falsy props / children are skipped.
 */
export function jsx(
  tag: string,
  props: readonly (string | null | false | undefined)[] = [],
  children?: readonly Child[]
): string {
  const attrs = props.filter(Boolean) as string[];
  const kids = (children ?? []).filter(Boolean) as string[];
  const oneLine = `<${tag}${attrs.map((a) => ` ${a}`).join("")}`;
  const open =
    oneLine.length > 72 || attrs.some((a) => a.includes("\n"))
      ? `<${tag}\n${attrs.map((a) => indent(a)).join("\n")}\n`
      : oneLine;
  if (kids.length === 0) {
    return open.endsWith("\n") ? `${open}/>` : `${open} />`;
  }
  return `${open}>\n${kids.map((k) => indent(k)).join("\n")}\n</${tag}>`;
}

export function indent(block: string, by = "  ") {
  return block
    .split("\n")
    .map((line) => (line ? `${by}${line}` : line))
    .join("\n");
}

/**
 * Full snippet: an import block plus the JSX. Import names are de-duplicated
 * and kept in the order given; `extraImports` are whole lines (e.g. a d3
 * curve) placed above.
 */
export function snippet(
  imports: readonly (string | null | false | undefined)[],
  body: string,
  {
    from = "@bklitui/ui/charts",
    extraImports = [],
  }: {
    from?: string;
    extraImports?: readonly (string | null | false | undefined)[];
  } = {}
) {
  const names = [...new Set(imports.filter(Boolean) as string[])];
  const importBlock =
    names.length > 3
      ? `import {\n${names.map((n) => `  ${n},`).join("\n")}\n} from "${from}";`
      : `import { ${names.join(", ")} } from "${from}";`;
  const lines = [...(extraImports.filter(Boolean) as string[]), importBlock];
  return `${lines.join("\n")}\n\n${body}\n`;
}
