type PageSeo = {
  title: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article";
  structuredData?: Record<string, unknown>;
};

export function siteOrigin(): string | undefined {
  const configured = import.meta.env["VITE_SITE_URL"]?.trim();
  if (!configured) return import.meta.env.DEV ? "http://127.0.0.1:5173" : undefined;

  try {
    const url = new URL(configured);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) {
      return url.origin;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function pageSeo({
  title,
  description,
  path,
  image,
  imageAlt,
  type = "website",
  structuredData,
}: PageSeo) {
  const origin = siteOrigin();
  const canonical = origin ? new URL(path, origin).href : undefined;
  const shareImage = origin && image ? new URL(image, origin).href : image;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:site_name", content: "ViralClip" },
      { name: "twitter:card", content: shareImage ? "summary_large_image" : "summary" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      ...(canonical ? [{ property: "og:url", content: canonical }] : []),
      ...(shareImage ? [
        { property: "og:image", content: shareImage },
        { name: "twitter:image", content: shareImage },
      ] : []),
      ...(shareImage && imageAlt ? [
        { property: "og:image:alt", content: imageAlt },
        { name: "twitter:image:alt", content: imageAlt },
      ] : []),
      ...(structuredData ? [{ "script:ld+json": structuredData }] : []),
    ],
    links: canonical ? [{ rel: "canonical", href: canonical }] : [],
  };
}
