/**
 * Rewrites one chart source file for the npm package:
 * - Tailwind classes get the `bk:` prefix
 * - HTML elements get the `bk-el` class, which stands in for a CSS reset
 * - shadcn/ui variables become `--bklit-*`
 * - imports get the `.js` extension that native ESM needs
 */
import ts from "typescript";
import { findStrings } from "./class-names.mjs";

export const PREFIX = "bk";
export const BASE_CLASS = "bk-el";

/** Tailwind classes that are also plain CSS values. */
const CSS_VALUES = new Set([
  "backdrop-filter",
  "ease-in-out",
  "ease-out",
  "tabular-nums",
]);
const GROUP = /^(?:group|peer)(?:\/[\w-]+)?$/;
const CLASS_SYNTAX = /[-:[]/;
const TOKEN = /\S+/g;

const SHARED_VARS = new Set([
  "background",
  "border",
  "card",
  "foreground",
  "muted",
  "muted-foreground",
  "popover",
  "popover-foreground",
  "font-mono",
  "radius-xl",
]);
const COLOR_NAMESPACE = /^color-/;
const PALETTE_VAR = /^[a-z]+-\d{2,3}$/;
const VAR = /var\(--([\w-]+)/g;
/** Variables the charts own or set themselves. */
const OWN_VAR = /^(?:chart|legend|gantt|choropleth|handle|color$|shimmer)/;

const HTML_NAME = /^[a-z][a-z0-9]*$/;
/** Everything inside an `<svg>`. Those need no reset. */
const SVG_ELEMENTS = new Set(
  (
    "animate circle clipPath defs ellipse filter foreignObject g image line " +
    "linearGradient mask path pattern polygon polyline radialGradient rect " +
    "stop text tspan use"
  ).split(" ")
);
const MOTION_ELEMENT = /^m(?:otion)?\.(\w+)$/;

function rewriteVars(text, file, palette) {
  return text.replace(VAR, (match, name) => {
    if (OWN_VAR.test(name)) {
      return match;
    }
    const base = name.replace(COLOR_NAMESPACE, "");
    if (SHARED_VARS.has(base)) {
      return `var(--bklit-${base}`;
    }
    if (name !== base && PALETTE_VAR.test(base)) {
      palette.add(base);
      return `var(--bklit-${base}`;
    }
    throw new Error(`${file}: unknown CSS variable --${name}`);
  });
}

/**
 * @param isTailwindClass Whether Tailwind generates CSS for a class.
 * @param resolveImport Maps an import specifier to its package path.
 */
export function transformSource(
  source,
  file,
  { isTailwindClass, resolveImport }
) {
  const sourceFile = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );
  const classes = new Set();
  const palette = new Set();
  const edits = [];

  const prefixClass = (token) => {
    const rewritten = rewriteVars(token, file, palette);
    if (GROUP.test(token)) {
      return `${PREFIX}:${rewritten}`;
    }
    if (!isTailwindClass(token)) {
      return rewritten;
    }
    classes.add(`${PREFIX}:${rewritten}`);
    return `${PREFIX}:${rewritten}`;
  };

  for (const { start, end, text, isClass } of findStrings(sourceFile)) {
    const tokens = text.match(TOKEN) ?? [];
    // Class maps such as `{ start: "justify-start" }` aren't named as classes.
    const looksLikeClasses =
      tokens.length > 0 &&
      tokens.every(
        (token) =>
          CLASS_SYNTAX.test(token) &&
          !CSS_VALUES.has(token) &&
          isTailwindClass(token)
      );
    const next =
      isClass || looksLikeClasses
        ? text.replace(TOKEN, prefixClass)
        : rewriteVars(text, file, palette);
    if (next !== text) {
      edits.push({ start, end, text: next });
    }
  }

  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier
    ) {
      const specifier = node.moduleSpecifier;
      const next = resolveImport(specifier.text);
      if (next !== specifier.text) {
        edits.push({
          start: specifier.getStart() + 1,
          end: specifier.end - 1,
          text: next,
        });
      }
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      const name = MOTION_ELEMENT.exec(tag)?.[1] ?? tag;
      if (HTML_NAME.test(name) && !SVG_ELEMENTS.has(name)) {
        edits.push(...addBaseClass(node));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);

  // Back to front, so earlier positions stay valid.
  edits.sort((a, b) => b.start - a.start || b.end - a.end);
  let output = source;
  for (const { start, end, text } of edits) {
    output = output.slice(0, start) + text + output.slice(end);
  }
  return { output, classes, palette };
}

const insert = (position, text) => ({ start: position, end: position, text });

function addBaseClass(element) {
  const attribute = element.attributes.properties.find(
    (property) =>
      ts.isJsxAttribute(property) && property.name.getText() === "className"
  );
  if (!attribute) {
    return [insert(element.tagName.end, ` className="${BASE_CLASS}"`)];
  }
  const value = attribute.initializer;
  if (ts.isStringLiteral(value)) {
    return [insert(value.getStart() + 1, `${BASE_CLASS} `)];
  }
  const { expression } = value;
  if (
    ts.isCallExpression(expression) &&
    expression.expression.getText() === "cn"
  ) {
    return [insert(expression.arguments.pos, `"${BASE_CLASS}", `)];
  }
  // The compiler rejects a fallback for a value that can't be empty.
  const canBeEmpty = !(
    ts.isConditionalExpression(expression) &&
    ts.isStringLiteral(expression.whenTrue) &&
    ts.isStringLiteral(expression.whenFalse)
  );
  return [
    insert(expression.getStart(), `"${BASE_CLASS} " + ((`),
    insert(expression.end, canBeEmpty ? `) || "")` : "))"),
  ];
}
