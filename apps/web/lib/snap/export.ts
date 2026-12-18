import { settleSnapView } from "@/lib/snap/perspective";

/** Exported PNG pixels per CSS pixel of the canvas layout. */
export const SNAP_PIXEL_RATIO = 2;

/** Nodes marked `data-snap-skip` (empty fields, edit-only UI) stay out. */
function keepNode(node: Node): boolean {
  return !(node instanceof HTMLElement && node.dataset.snapSkip !== undefined);
}

/**
 * Rasterises the canvas DOM exactly as shown (like ray.so), with the on-screen
 * fit transform dropped so the PNG is the layout size × pixel ratio.
 */
export async function renderSnapCanvas(
  canvasEl: HTMLElement,
  size: { width: number; height: number }
): Promise<HTMLCanvasElement> {
  const { domToCanvas } = await import("modern-screenshot");
  await Promise.all([document.fonts.ready, settleSnapView(canvasEl)]);
  return domToCanvas(canvasEl, {
    scale: SNAP_PIXEL_RATIO,
    width: size.width,
    height: size.height,
    filter: keepNode,
    style: { transform: "none", top: "0", left: "0" },
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("PNG encode failed"));
      }
    }, "image/png");
  });
}

export async function snapCanvasToBlob(
  canvasEl: HTMLElement,
  size: { width: number; height: number }
): Promise<Blob> {
  return canvasToBlob(await renderSnapCanvas(canvasEl, size));
}

/**
 * Copies the PNG. The `ClipboardItem` gets the blob as a promise so Safari
 * keeps the user-gesture window open while the capture runs.
 */
export async function copySnapPng(
  canvasEl: HTMLElement,
  size: { width: number; height: number }
): Promise<void> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) {
    throw new Error("Image clipboard not supported in this browser");
  }
  await navigator.clipboard.write([
    new ClipboardItem({ "image/png": snapCanvasToBlob(canvasEl, size) }),
  ]);
}

export async function downloadSnapPng(
  canvasEl: HTMLElement,
  size: { width: number; height: number },
  filename: string
): Promise<void> {
  const blob = await snapCanvasToBlob(canvasEl, size);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSnapSvg(
  canvasEl: HTMLElement,
  size: { width: number; height: number },
  filename: string
): Promise<void> {
  const { domToSvg } = await import("modern-screenshot");
  await Promise.all([document.fonts.ready, settleSnapView(canvasEl)]);
  const dataUrl = await domToSvg(canvasEl, {
    width: size.width,
    height: size.height,
    filter: keepNode,
    style: { transform: "none", top: "0", left: "0" },
  });
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
}

export function snapFilename(title: string, ext: "png" | "svg"): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${slug || "chart"}.${ext}`;
}
