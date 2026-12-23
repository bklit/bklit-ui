import type { ReactNode } from "react";

export interface BlockFile {
  path: string;
  content: string;
  language?: string;
}

export interface BlockDefinition {
  name: string;
  description: string;
  registryName: string;
  files: BlockFile[];
  preview: ReactNode;
  /**
   * `"center"` (default) centers a small block on a fixed-height canvas.
   * `"fill"` gives a full-width block, such as a dashboard, its own height.
   */
  previewLayout?: "center" | "fill";
  previewHeight?: number;
  mobilePreviewWidth?: number;
}

export interface BlockFileTreeNode {
  name: string;
  path: string;
  type: "file" | "folder";
  children?: BlockFileTreeNode[];
}
