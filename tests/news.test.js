import test from "node:test";
import assert from "node:assert/strict";
import { fetchDailyNews, parseGoogleNewsRss } from "../src/news.js";
import { renderDailyEmail } from "../src/render.js";

const now = new Date("2026-12-02T12:00:00.000Z");

function rssItem({ title, hoursAgo, source = "Example News", link = "https://example.com/story", description = "Useful story details." }) {
  const published = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000).toUTCString();
  return `<item><title>${title}</title><link>${link}</link><description>${description}</description><pubDate>${published}</pubDate><source>${source}</source></item>`;
}

test("parses RSS and keeps only items published in the previous 24 hours", () => {
  const xml = `<rss><channel>${rssItem({ title: "Fresh AI update", hoursAgo: 23 })}${rssItem({ title: "Old story", hoursAgo: 25 })}${rssItem({ title: "Future story", hoursAgo: -1 })}</channel></rss>`;
  const items = parseGoogleNewsRss(xml, now);

  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Fresh AI update");
  assert.equal(items[0].source, "Example News");
});

test("fetches an AI feed and a separate 24-hour feed for every configured ticker", async () => {
  const urls = [];
  const result = await fetchDailyNews({
    now,
    fetchImpl: async url => {
      urls.push(String(url));
      return { ok: true, text: async () => `<rss><channel>${rssItem({ title: "Current story", hoursAgo: 2 })}</channel></rss>` };
    }
  });

  assert.equal(urls.length, 16);
  assert.ok(urls.every(url => url.includes("when%3A1d")));
  assert.equal(result.ai.length, 1);
  assert.equal(Object.keys(result.stocks).length, 15);
  assert.ok(result.stocks.ADM.length);
  assert.ok(result.stocks.VZ.length);
});

test("renders a styled email with no more than 20 AI-news lines and three lines per ticker", () => {
  const aiNews = Array.from({ length: 10 }, (_, index) => ({
    title: `AI headline ${index + 1}`,
    summary: "A concise summary.",
    source: "AI Journal",
    publishedAt: now.toISOString(),
    link: "https://example.com/ai"
  }));
  const stockNews = Object.fromEntries([
    "ADM", "AMCR", "ARCC", "CLX", "ET", "GIS", "HRL", "MO", "O", "PCF", "PFE", "SCL", "SDIV", "UPS", "VZ"
  ].map(ticker => [ticker, [{
    title: `${ticker} headline`,
    summary: "A brief ticker-specific summary.",
    source: "Market Journal",
    publishedAt: now.toISOString(),
    link: "https://example.com/market"
  }]]));

  const email = renderDailyEmail({ healthTip: "Walk after dinner.", aiNews, stockNews, now });
  const aiSection = email.text.split("AI NEWS — LAST 24 HOURS\n")[1].split("STOCK NEWS — LAST 24 HOURS")[0];

  assert.ok(aiSection.trimEnd().split("\n").length <= 20);
  for (const ticker of Object.keys(stockNews)) {
    const section = email.text.split(`${ticker} — `).slice(1)[0].split("\n\n")[0];
    assert.ok(section.split("\n").length <= 3, `${ticker} exceeded three lines`);
  }
  assert.match(email.html, /background:/i);
  assert.match(email.html, /🤖|📈|💡/u);
  assert.match(email.html, /<a href=/i);
});

test("escapes untrusted news markup before embedding it in HTML", () => {
  const email = renderDailyEmail({
    healthTip: "Tip",
    aiNews: [{ title: "<img src=x onerror=alert(1)>", summary: "Safe summary", source: "Publisher", publishedAt: now.toISOString(), link: "https://example.com" }],
    stockNews: {},
    now
  });

  assert.match(email.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(email.html, /<img src=x onerror/i);
});
