import test from "node:test";
import assert from "node:assert/strict";
import { runDaily } from "../src/daily.js";

test("emails a generated daily tip only when email delivery is requested", async () => {
  const sent = [];
  const output = [];
  const tip = await runDaily({
    emailDelivery: true,
    generate: async () => "Generated tip",
    loadNews: async () => ({ ai: [], aiError: false, stocks: {}, stockErrors: {} }),
    deliver: async value => sent.push(value),
    logger: { log: value => output.push(value) }
  });

  assert.equal(tip, "Generated tip");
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
    generate: async () => "Walk after dinner.",
    loadNews: async () => {
      newsRequested = true;
      return {
        ai: [{ title: "New AI release", summary: "A new model was announced.", source: "AI Journal", publishedAt: "2026-12-02T11:00:00Z", link: "https://example.com/ai" }],
        aiError: false,
        stocks: { ADM: [{ title: "ADM update", summary: "Company news.", source: "Market Journal", publishedAt: "2026-12-02T11:00:00Z", link: "https://example.com/adm" }] },
        stockErrors: {}
      };
    },
    deliver: async content => { delivered = content; },
    logger: { log() {} }
  });

  assert.equal(newsRequested, true);
  assert.match(delivered.subject, /Health, AI & Markets/);
  assert.match(delivered.text, /New AI release/);
  assert.match(delivered.text, /ADM — ADM update/);
  assert.match(delivered.html, /Daily Brief/);
});

test("prints the tip without sending email in default mode", async () => {
  const sent = [];
  const output = [];
  await runDaily({
    generate: async () => "Generated tip",
    deliver: async value => sent.push(value),
    logger: { log: value => output.push(value) }
  });

  assert.deepEqual(sent, []);
  assert.ok(output.some(line => line === "Generated tip"));
});
