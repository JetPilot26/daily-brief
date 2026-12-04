import { XMLParser } from "fast-xml-parser";

export const STOCK_TICKERS = [
  "ADM", "AMCR", "ARCC", "CLX", "ET", "GIS", "HRL", "MO", "O", "PCF", "PFE", "SCL", "SDIV", "UPS", "VZ"
];

const AI_NEWS_QUERY = '("artificial intelligence" OR "generative AI" OR "AI model" OR OpenAI OR Anthropic OR DeepMind)';
const WINDOW_MS = 24 * 60 * 60 * 1000;
const MAX_FEED_BYTES = 1_000_000;
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  processEntities: false,
  htmlEntities: false,
  maxNestedTags: 16
});

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code) => {
      const number = code[0].toLowerCase() === "x"
        ? Number.parseInt(code.slice(1), 16)
        : Number.parseInt(code, 10);
      return Number.isFinite(number) && number <= 0x10ffff ? String.fromCodePoint(number) : "";
    })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function textValue(value) {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (value && typeof value === "object" && "#text" in value) return String(value["#text"]).trim();
  return "";
}

function stripHtml(value) {
  return decodeEntities(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildGoogleNewsUrl(query) {
  const q = encodeURIComponent(`${query} when:1d`);
  return `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;
}

export function parseGoogleNewsRss(xml, now = new Date()) {
  const parsed = parser.parse(xml);
  const channel = parsed?.rss?.channel;
  const entries = channel?.item == null ? [] : Array.isArray(channel.item) ? channel.item : [channel.item];
  const earliest = now.getTime() - WINDOW_MS;

  return entries.flatMap(entry => {
    const title = stripHtml(textValue(entry.title));
    const link = textValue(entry.link);
    const timestamp = Date.parse(textValue(entry.pubDate));
    if (!title || !link || !Number.isFinite(timestamp) || timestamp < earliest || timestamp > now.getTime()) return [];

    const source = textValue(entry.source) || "Google News";
    const summary = stripHtml(textValue(entry.description)).slice(0, 280);
    return [{ title, summary, source, publishedAt: new Date(timestamp).toISOString(), link }];
  });
}

async function fetchFeed(query, { fetchImpl, now, timeoutMs }) {
  const response = await fetchImpl(buildGoogleNewsUrl(query), {
    headers: { accept: "application/rss+xml, application/xml;q=0.9", "user-agent": "ai-agent-daily-brief/1.0" },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!response.ok) throw new Error(`News feed returned HTTP ${response.status}`);
  const xml = await response.text();
  if (Buffer.byteLength(xml, "utf8") > MAX_FEED_BYTES) throw new Error("News feed response exceeded the size limit");
  return parseGoogleNewsRss(xml, now);
}

export async function fetchDailyNews({ fetchImpl = fetch, now = new Date(), timeoutMs = 10_000 } = {}) {
  const safeFetch = async query => {
    try {
      return { items: await fetchFeed(query, { fetchImpl, now, timeoutMs }), error: false };
    } catch {
      return { items: [], error: true };
    }
  };

  const [aiResult, ...stockResults] = await Promise.all([
    safeFetch(AI_NEWS_QUERY),
    ...STOCK_TICKERS.map(ticker => safeFetch(`${ticker} stock`))
  ]);

  const stocks = Object.fromEntries(STOCK_TICKERS.map((ticker, index) => [ticker, stockResults[index].items]));
  const stockErrors = Object.fromEntries(STOCK_TICKERS.map((ticker, index) => [ticker, stockResults[index].error]));
  return { ai: aiResult.items, aiError: aiResult.error, stocks, stockErrors };
}
