import test from "node:test";
import assert from "node:assert/strict";
import { runDaily } from "../src/daily.js";

const mockHealthTip = {
  mainTip: "Generated tip",
  exercises: ["Exercise 1", "Exercise 2"],
  nutritionTip: "Eat protein",
  recipe: { name: "Test Recipe", url: "https://example.com/recipe" }
};

const mockHealthNews = { items: [], error: false };

const mockStockPrices = {
  ADM: { price: 100, previousClose: 99, change: 1, changePercent: 1.01, isUp: true },
  AMCR: { price: 50, previousClose: 51, change: -1, changePercent: -1.96, isUp: false }
};

test("emails a generated daily tip only when email delivery is requested", async () => {
  const sent = [];
  const output = [];
  const tip = await runDaily({
    emailDelivery: true,
    generate: async () => mockHealthTip,
    loadNews: async () => ({ ai: [], aiError: false, stocks: {}, stockErrors: {} }),
    loadHealthNews: async () => mockHealthNews,
    loadStockPrices: async () => mockStockPrices,
    deliver: async value => sent.push(value),
    logger: { log: value => output.push(value) }
  });

  assert.deepEqual(tip, mockHealthTip);
  assert.equal(sent.length, 1);
  assert.ok(sent[0].subject);
  assert.ok(sent[0].text);
  assert.ok(sent[0].html);
  assert.match(sent[0].text, /Generated tip/);
  assert.ok(output.some(line => /emailed successfully/i.test(line)));
});

test("includes recent news in the email brief before delivery", async () => {
  let delivered;
  let newsRequested = false;
  await runDaily({
    emailDelivery: true,
    generate: async () => mockHealthTip,
    loadNews: async () => {
      newsRequested = true;
      return {
        ai: [{ title: "New AI release", summary: "A new model was announced.", source: "AI Journal", publishedAt: "2026-12-02T11:00:00Z", link: "https://example.com/ai" }],
        aiError: false,
        stocks: { ADM: [{ title: "ADM update", summary: "Company news.", source: "Market Journal", publishedAt: "2026-12-02T11:00:00Z", link: "https://example.com/adm" }] },
        stockErrors: {}
      };
    },
    loadHealthNews: async () => mockHealthNews,
    loadStockPrices: async () => mockStockPrices,
    deliver: async content => { delivered = content; },
    logger: { log() {} }
  });

  assert.equal(newsRequested, true);
  assert.match(delivered.subject, /Health, AI & Markets/);
  assert.match(delivered.text, /New AI release/);
  assert.match(delivered.text, /ADM \+1\.01% — ADM update/);
  assert.match(delivered.html, /Daily Brief/);
});

test("prints the tip without sending email in default mode", async () => {
  const sent = [];
  const output = [];
  await runDaily({
    generate: async () => mockHealthTip,
    loadHealthNews: async () => mockHealthNews,
    loadStockPrices: async () => mockStockPrices,
    deliver: async value => sent.push(value),
    logger: { log: value => output.push(value) }
  });

  assert.deepEqual(sent, []);
  assert.ok(output.some(line => line && line.includes("Generated tip")));
});
