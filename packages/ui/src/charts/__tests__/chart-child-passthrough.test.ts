import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  Children,
  createElement,
  Fragment,
  type FunctionComponent,
  isValidElement,
  lazy,
  type ReactElement,
} from "react";
import {
  isPostOverlayComponent,
  resolveChartChildElement,
  resolveLazyChartChildren,
} from "../chart-child-passthrough";

const Markers: FunctionComponent & { __isChartMarkers?: boolean } = () => null;
Markers.__isChartMarkers = true;

describe("resolveChartChildElement", () => {
  it("unwraps resolved lazy types (RSC client references) so markers stay post-overlay", async () => {
    const LazyMarkers = lazy(() => Promise.resolve({ default: Markers }));
    const element = createElement(LazyMarkers, { key: "m" });
    assert.equal(isPostOverlayComponent(element), false);

    // Kick off and settle the lazy load the way React would.
    const lazyType = LazyMarkers as unknown as {
      _init: (payload: unknown) => unknown;
      _payload: unknown;
    };
    try {
      lazyType._init(lazyType._payload);
    } catch (thenable) {
      await thenable;
    }

    const resolved = resolveChartChildElement(element);
    assert.equal(resolved.type, Markers);
    assert.equal(resolved.key, "m");
    assert.equal(isPostOverlayComponent(resolved), true);
  });

  it("keeps a still-loading lazy element as is", () => {
    const LazyMarkers = lazy(
      () => new Promise<{ default: typeof Markers }>(() => undefined)
    );
    const element = createElement(LazyMarkers);
    assert.equal(resolveChartChildElement(element), element);
  });
});

describe("resolveLazyChartChildren", () => {
  const lazyTypeOf = (type: unknown) =>
    type as { _init: (payload: unknown) => unknown; _payload: unknown };

  it("unwraps lazy children, including inside fragments", async () => {
    const LazyMarkers = lazy(() => Promise.resolve({ default: Markers }));
    const children = [
      createElement(LazyMarkers, { key: "a" }),
      createElement(Fragment, { key: "b" }, createElement(LazyMarkers)),
      createElement("g", { key: "c" }),
    ];
    // Suspends until the module has loaded.
    let pending: unknown;
    try {
      resolveLazyChartChildren(children);
    } catch (thenable) {
      pending = thenable;
    }
    assert.equal(typeof (pending as Promise<unknown>)?.then, "function");
    const { _init, _payload } = lazyTypeOf(LazyMarkers);
    try {
      _init(_payload);
    } catch (thenable) {
      await thenable;
    }

    const [first, fragment, plain] = Children.toArray(
      resolveLazyChartChildren(children)
    ) as ReactElement<{ children?: unknown }>[];
    assert.equal(first?.type, Markers);
    const nested = Children.toArray(fragment?.props.children as ReactElement);
    assert.ok(isValidElement(nested[0]) && nested[0].type === Markers);
    assert.equal(plain?.type, "g");
  });

  it("returns the same children when none are lazy", () => {
    const children = [createElement(Markers, { key: "a" }), null, "text"];
    assert.equal(resolveLazyChartChildren(children), children);
  });
});
