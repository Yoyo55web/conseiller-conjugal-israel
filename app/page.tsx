import type { Metadata } from "next";
import HomeV2 from "./_components/HomeV2";
import { buildMetadata } from "./_seo/metadata";
import { personJsonLd, websiteJsonLd, serviceJsonLd, structuredDataJson } from "@/lib/public-seo";

export const metadata: Metadata = buildMetadata({
  title: "Conseiller conjugal en Israël – Netanya & visio",
  description:
    "Accompagnement conjugal confidentiel : gestion des conflits, communication, crise, préparation au mariage. Présentiel à Netanya, visio en français partout.",
  pathname: "/",
});


export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson(websiteJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredDataJson(serviceJsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: structuredDataJson(personJsonLd),
        }}
      />
      <HomeV2 />
    </>
  );
}
