import Script from "next/script";

/** Google tag container (Google Ads AW-18639024522 is a destination of it). */
export const GOOGLE_TAG_ID = "GTM-N8NZC9SX";

/**
 * Google's snippet for the Google tag container, loaded on production only so
 * previews and local dev don't record visits or conversions.
 *
 * `afterInteractive`, not `lazyOnload`: the tag has to read the landing URL
 * (with its `gclid`) before a client-side navigation replaces it, or ad
 * clicks lose their attribution.
 */
export function GoogleTagScript({ id }: { id: string }) {
  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtm.js?id=${id}`}
        strategy="afterInteractive"
      />
      <Script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Google tag queue stub
        dangerouslySetInnerHTML={{
          __html:
            "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());",
        }}
        id="google-tag-init"
        strategy="afterInteractive"
      />
    </>
  );
}
