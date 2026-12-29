export const SITE_URL = "https://www.oomalabs.com";
export const SITE_NAME = "Ooma Labs";
export const DEFAULT_TITLE = "Ooma Labs — Software & Agentic Development Company";
export const DEFAULT_DESCRIPTION =
  "Ooma Labs is a software and agentic development company engineering autonomous AI systems, custom software, and high-performance digital platforms.";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

interface RouteSeo {
  title: string;
  description: string;
  noindex?: boolean;
}

const ROUTE_SEO: Record<string, RouteSeo> = {
  "/": {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  "/about": {
    title: "About — Ooma Labs",
    description:
      "Learn about Ooma Labs, a software and agentic development company based in Hyderabad, India, building autonomous AI systems and custom software.",
  },
  "/products": {
    title: "Products — Ooma Labs",
    description:
      "Explore products and platforms engineered by Ooma Labs for intelligent systems, automation, and modern digital operations.",
  },
  "/blog": {
    title: "Blog — Ooma Labs",
    description:
      "Engineering notes and insights from Ooma Labs on software development, agentic AI systems, and intelligent product architecture.",
  },
  "/freelance": {
    title: "Join as a Freelancer — Ooma Labs",
    description:
      "Apply to collaborate with Ooma Labs as a freelance engineer, designer, or specialist on software and agentic AI projects.",
  },
  "/free-quotation": {
    title: "Free Project Quotation — Ooma Labs",
    description:
      "Request a free project quotation from Ooma Labs and share your requirements for custom software or agentic AI development.",
    noindex: true,
  },
  "/privacy-policy": {
    title: "Privacy Policy — Ooma Labs",
    description:
      "Read how Ooma Labs collects, uses, stores, and protects personal information submitted through its website and client portal.",
  },
  "/terms-of-service": {
    title: "Terms of Service — Ooma Labs",
    description:
      "Review the terms and conditions that govern the use of the Ooma Labs website, client portal, and services.",
  },
  "/portal": { title: "Client Portal — Ooma Labs", description: "Secure Ooma Labs client portal.", noindex: true },
  "/portal/login": { title: "Sign In — Ooma Labs Client Portal", description: "Sign in to your Ooma Labs client portal.", noindex: true },
  "/portal/onboarding": { title: "Project Onboarding — Ooma Labs", description: "Set up your Ooma Labs project workspace.", noindex: true },
  "/oomaadmin": { title: "Admin Console — Ooma Labs", description: "Ooma Labs administration console.", noindex: true },
  "/login": { title: "Sign In — Ooma Labs Client Portal", description: "Sign in to your Ooma Labs client portal.", noindex: true },
  "/client-portal": { title: "Client Portal — Ooma Labs", description: "Secure Ooma Labs client portal.", noindex: true },
  "/quotation": { title: "Free Project Quotation — Ooma Labs", description: "Request a free project quotation from Ooma Labs.", noindex: true },
  "/workspace": { title: "Client Portal — Ooma Labs", description: "Secure Ooma Labs client portal.", noindex: true },
  "/workspace-access": { title: "Sign In — Ooma Labs Client Portal", description: "Sign in to your Ooma Labs client portal.", noindex: true },
};

const normalizePathname = (pathname: string): string => {
  if (!pathname || pathname === "/") return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
};

const resolveSeo = (pathname: string): RouteSeo => {
  const normalized = normalizePathname(pathname);
  const exact = ROUTE_SEO[normalized];
  if (exact) return exact;
  if (normalized.startsWith("/portal")) {
    return { title: "Client Portal — Ooma Labs", description: "Secure Ooma Labs client portal.", noindex: true };
  }
  if (normalized.startsWith("/workspace")) {
    return { title: "Client Portal — Ooma Labs", description: "Secure Ooma Labs client portal.", noindex: true };
  }
  return {
    title: "Page Not Found — Ooma Labs",
    description: DEFAULT_DESCRIPTION,
    noindex: true,
  };
};

const setMeta = (attribute: "name" | "property", key: string, content: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
};

const setCanonical = (href: string) => {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
};

export const applyRouteSeo = (pathname: string): void => {
  if (typeof document === "undefined") return;
  const normalized = normalizePathname(pathname);
  const seo = resolveSeo(normalized);
  const canonicalUrl = `${SITE_URL}${normalized === "/" ? "/" : normalized}`;
  const isIndexable = !seo.noindex;

  document.title = seo.title;

  setMeta("name", "description", seo.description);
  setMeta("name", "robots", isIndexable ? "index, follow" : "noindex, nofollow, noarchive");
  setCanonical(canonicalUrl);

  setMeta("property", "og:title", seo.title);
  setMeta("property", "og:description", seo.description);
  setMeta("property", "og:url", canonicalUrl);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:site_name", SITE_NAME);
  setMeta("property", "og:image", DEFAULT_OG_IMAGE);

  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", seo.title);
  setMeta("name", "twitter:description", seo.description);
  setMeta("name", "twitter:image", DEFAULT_OG_IMAGE);
};
