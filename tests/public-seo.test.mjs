import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { personJsonLd, websiteJsonLd, serviceJsonLd, resourceArticleStructuredData, resourceIndexStructuredData, structuredDataJson } from "../lib/public-seo.ts";

const articles = JSON.parse(fs.readFileSync(new URL("../data/growth/articles.json", import.meta.url), "utf8"));

test("site and service identify the published practitioner and real channels", () => {
  assert.equal(websiteJsonLd.publisher["@id"], personJsonLd["@id"]);
  assert.equal(serviceJsonLd.provider["@id"], personJsonLd["@id"]);
  assert.equal(personJsonLd.email, "info@conseiller-conjugal-israel.com");
  assert.equal(serviceJsonLd.availableChannel.length, 2);
  assert.ok(serviceJsonLd.availableChannel.every(channel => channel.availableLanguage === "fr"));
  assert.equal(serviceJsonLd.availableChannel[1].serviceLocation.address.streetAddress, undefined);
});

test("guide markup describes every published guide without inventing dates, authors or ratings", () => {
  const [index] = resourceIndexStructuredData(articles);
  assert.equal(index.mainEntity.itemListElement.length, articles.length);
  for (const article of articles) {
    const [data, breadcrumb] = resourceArticleStructuredData(article);
    const listed = index.mainEntity.itemListElement.find(item => item.name === article.title);
    assert.equal(data.url, listed.url);
    assert.equal(data.mainEntityOfPage, data.url);
    assert.equal(data.dateModified, article.updatedAt);
    assert.equal(data.headline, article.title);
    assert.equal(data.publisher["@id"], personJsonLd["@id"]);
    assert.equal(data.author, undefined);
    assert.equal(data.aggregateRating, undefined);
    assert.equal(data.datePublished, undefined);
    assert.equal(breadcrumb.itemListElement.at(-1).item, data.url);
  }
});

test("JSON-LD cannot close its HTML script element", () => {
  const data = { headline: "</script><script>alert(1)</script>" };
  const serialized = structuredDataJson(data);
  assert.ok(!serialized.includes("<"));
  assert.deepEqual(JSON.parse(serialized), data);
});
