const siteUrl = "https://www.conseiller-conjugal-israel.com";
const personId = siteUrl + "/#person";
const websiteId = siteUrl + "/#website";

export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": personId,
  name: "Yoni Berrebi",
  jobTitle: "Conseiller conjugal",
  url: siteUrl + "/qui-sommes-nous",
  telephone: "+972585360510",
  email: "info@conseiller-conjugal-israel.com",
  knowsLanguage: ["fr"],
};

const publisher = {
  "@type": "Person",
  "@id": personId,
  name: personJsonLd.name,
  url: personJsonLd.url,
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": websiteId,
  name: "Conseiller conjugal Israël",
  alternateName: "Conseiller conjugal Israël — Yoni Berrebi",
  url: siteUrl + "/",
  inLanguage: "fr-FR",
  publisher,
};

export const serviceJsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": siteUrl + "/#conseil-conjugal",
  name: "Conseil conjugal en français",
  serviceType: "Conseil conjugal",
  url: siteUrl + "/",
  provider: publisher,
  availableChannel: [
    {
      "@type": "ServiceChannel",
      name: "Consultations en visioconférence en français",
      serviceUrl: siteUrl + "/",
      availableLanguage: "fr",
    },
    {
      "@type": "ServiceChannel",
      name: "Consultations en présentiel à Netanya",
      serviceUrl: siteUrl + "/consultation-netanya",
      availableLanguage: "fr",
      serviceLocation: {
        "@type": "Place",
        name: "Netanya",
        address: { "@type": "PostalAddress", addressLocality: "Netanya", addressCountry: "IL" },
      },
    },
  ],
};

type PublicArticle = { slug: string; title: string; description: string; updatedAt: string };

export function resourceArticleStructuredData(article: PublicArticle) {
  const url = siteUrl + "/ressources/" + article.slug;
  return [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "@id": url + "#article",
      headline: article.title,
      description: article.description,
      url,
      mainEntityOfPage: url,
      inLanguage: "fr-FR",
      dateModified: article.updatedAt,
      publisher,
      isPartOf: { "@id": websiteId },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl + "/" },
        { "@type": "ListItem", position: 2, name: "Ressources", item: siteUrl + "/ressources" },
        { "@type": "ListItem", position: 3, name: article.title, item: url },
      ],
    },
  ];
}

export function resourceIndexStructuredData(articles: readonly PublicArticle[]) {
  const url = siteUrl + "/ressources";
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": url + "#webpage",
      name: "Ressources et conseils pratiques",
      url,
      inLanguage: "fr-FR",
      isPartOf: { "@id": websiteId },
      publisher,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: articles.map((article, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: article.title,
          url: siteUrl + "/ressources/" + article.slug,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: siteUrl + "/" },
        { "@type": "ListItem", position: 2, name: "Ressources", item: url },
      ],
    },
  ];
}

export function structuredDataJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
