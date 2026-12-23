import defaultMdxComponents from "fumadocs-ui/mdx";
import type { ComponentProps } from "react";
import { ChangelogImage } from "@/components/changelog/changelog-image";
import { DocsTable } from "@/components/docs/docs-table";
import type { ChangelogEntry } from "@/lib/changelog";

type ImageSource = string | { src: string } | undefined;

/** fumadocs image (next/image for local and static-import sources). */
const MdxImage = defaultMdxComponents.img;

/** Markdown `![alt](/changelog/…svg)` → masked cover art; other images as-is. */
function ArticleImage(props: ComponentProps<typeof MdxImage>) {
  const src = props.src as ImageSource;
  const url = typeof src === "string" ? src : src?.src;
  if (url?.endsWith(".svg")) {
    return <ChangelogImage alt={props.alt} className="my-8" src={url} />;
  }
  return <MdxImage {...props} />;
}

/** A post's markdown, rendered on the server. */
export function ChangelogBody({ entry }: { entry: ChangelogEntry }) {
  const MDX = entry.body;
  return (
    <MDX
      components={{
        ...defaultMdxComponents,
        img: ArticleImage,
        table: DocsTable,
        ChangelogImage,
      }}
    />
  );
}
