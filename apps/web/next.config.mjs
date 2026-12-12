import { createMDX } from "fumadocs-mdx/next";

const withMDX = createMDX();

/**
 * Vercel Blob store holding the CI-generated OG cards
 * (`scripts/generate-og-images.mjs`), e.g.
 * `https://<store>.public.blob.vercel-storage.com`. When set, og:image points
 * at `/og-images/*` (see `lib/chart-og.ts`), proxied here to the store.
 */
const ogImagesBaseUrl = process.env.OG_IMAGES_BASE_URL?.replace(/\/$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@bklitui/ui", "@bklitui/studio", "geist"],
  serverExternalPackages: ["@sparticuz/chromium-min", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/og/studio": ["./lib/og-fonts/**"],
  },
  experimental: {
    // Keeps dev/prod from pulling the entire charts package per MDX page.
    optimizePackageImports: ["@bklitui/ui", "@bklitui/ui/charts"],
    viewTransition: true,
  },
  async redirects() {
    return [
      {
        source: "/docs/components/shader-reveal",
        destination: "/docs/utility/shader-reveal",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    if (!ogImagesBaseUrl) {
      return [];
    }
    return [
      {
        source: "/og-images/:path*",
        destination: `${ogImagesBaseUrl}/og/:path*`,
      },
    ];
  },
  async headers() {
    // Internal OG render surfaces: never index or follow (also disallowed in
    // app/robots.ts and marked noindex in their metadata).
    const noIndexHeaders = [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    return [
      { source: "/og/:path*", headers: noIndexHeaders },
      { source: "/studio/og-preview", headers: noIndexHeaders },
      { source: "/charts/og-preview", headers: noIndexHeaders },
      // Hidden dev labs (e.g. /lab/regression); 404 on the production deploy.
      { source: "/lab/:path*", headers: noIndexHeaders },
      {
        source: "/studio/embed",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *",
          },
        ],
      },
      {
        source: "/studio/demo",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "frame-ancestors *",
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "pbs.twimg.com",
      },
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
    ],
  },
};

export default withMDX(nextConfig);
