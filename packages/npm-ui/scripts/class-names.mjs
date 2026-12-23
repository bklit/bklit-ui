/**
 * Finds the Tailwind class strings in a source file.
 *
 * The package ships plain CSS, so its classes get a prefix to stay clear of the
 * app's own (`.flex`, `.block`). Only strings used as class names may change:
 * `display: "grid"` or `position === "absolute"` must stay as they are.
 */
import ts from "typescript";

const CLASS_NAME = /class_?(?:name|names|es)?$/i;
const MERGE_CALLS = new Set(["cn", "clsx", "twMerge"]);

function nameOf(node) {
  return node && (ts.isIdentifier(node) || ts.isStringLiteral(node))
    ? node.text
    : "";
}

/** True when the value of `node` ends up in a class name. */
function isClassValue(node) {
  const { parent } = node;
  if (!parent) {
    return false;
  }
  if (ts.isJsxAttribute(parent)) {
    return CLASS_NAME.test(parent.name.getText());
  }
  if (ts.isCallExpression(parent)) {
    return (
      parent.expression !== node && MERGE_CALLS.has(parent.expression.getText())
    );
  }
  if (
    ts.isVariableDeclaration(parent) ||
    ts.isBindingElement(parent) ||
    ts.isParameter(parent)
  ) {
    return parent.initializer === node && CLASS_NAME.test(nameOf(parent.name));
  }
  if (ts.isPropertyAssignment(parent)) {
    return (
      parent.initializer === node &&
      (CLASS_NAME.test(nameOf(parent.name)) || isClassValue(parent.parent))
    );
  }
  if (ts.isConditionalExpression(parent)) {
    return parent.condition !== node && isClassValue(parent);
  }
  if (ts.isBinaryExpression(parent)) {
    const { kind } = parent.operatorToken;
    const passesThrough =
      kind === ts.SyntaxKind.PlusToken ||
      kind === ts.SyntaxKind.BarBarToken ||
      kind === ts.SyntaxKind.QuestionQuestionToken ||
      (kind === ts.SyntaxKind.AmpersandAmpersandToken && parent.right === node);
    return passesThrough && isClassValue(parent);
  }
  if (
    ts.isJsxExpression(parent) ||
    ts.isParenthesizedExpression(parent) ||
    ts.isAsExpression(parent) ||
    ts.isSatisfiesExpression(parent) ||
    ts.isArrayLiteralExpression(parent) ||
    ts.isTemplateSpan(parent) ||
    ts.isTemplateExpression(parent)
  ) {
    return isClassValue(parent);
  }
  return false;
}

/** Every string piece in the file: `{ start, end, text, isClass }`. */
export function findStrings(sourceFile) {
  const strings = [];
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      return;
    }
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      strings.push({
        start: node.getStart(sourceFile) + 1,
        end: node.end - 1,
        text: sourceFile.text.slice(
          node.getStart(sourceFile) + 1,
          node.end - 1
        ),
        isClass: isClassValue(node),
      });
      return;
    }
    if (ts.isTemplateExpression(node)) {
      const isClass = isClassValue(node);
      for (const part of [
        node.head,
        ...node.templateSpans.map((span) => span.literal),
      ]) {
        const start = part.getStart(sourceFile) + 1;
        const end = part.end - (ts.isTemplateTail(part) ? 1 : 2);
        strings.push({
          start,
          end,
          text: sourceFile.text.slice(start, end),
          isClass,
        });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return strings;
}
