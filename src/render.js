import { STOCK_TICKERS } from "./news.js";

const AI_STORY_LIMIT = 6;
const LINE_BREAKS = /[\r\n\u2028\u2029]+/g;

function oneLine(value, fallback = "") {
  return String(value ?? "").replace(LINE_BREAKS, " ").replace(/\s+/g, " ").trim() || fallback;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function publishedLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "time unavailable" : date.toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" });
}

function textArticle(item, index) {
  const title = oneLine(item.title, "Untitled story");
  const summary = oneLine(item.summary, "No summary provided.");
  const source = oneLine(item.source, "Source unavailable");
  const link = safeLink(item.link);
  return [
    `${index + 1}. ${title}`,
    `   ${summary}`,
    `   ${source} · ${publishedLabel(item.publishedAt)}${link ? ` · ${link}` : ""}`
  ];
}

function htmlArticle(item, index) {
  const title = escapeHtml(oneLine(item.title, "Untitled story"));
  const summary = escapeHtml(oneLine(item.summary, "No summary provided."));
  const source = escapeHtml(oneLine(item.source, "Source unavailable"));
  const time = escapeHtml(publishedLabel(item.publishedAt));
  const link = safeLink(item.link);
  const linkedTitle = link ? `<a href="${escapeHtml(link)}" style="color:#143a66;text-decoration:none;">${title}</a>` : title;
  const linkedSource = link ? `<a href="${escapeHtml(link)}" style="color:#35685a;text-decoration:underline;">${source}</a>` : source;
  return `<tr><td style="padding:10px 14px 2px;font-size:14px;font-weight:700;color:#16324f;">${index + 1}. ${linkedTitle}</td></tr><tr><td style="padding:2px 14px;color:#344054;font-size:13px;">${summary}</td></tr><tr><td style="padding:2px 14px 10px;color:#667085;font-size:11px;">${linkedSource} · ${time}</td></tr>`;
}

function normalizeItems(items) {
  return Array.isArray(items) ? items : [];
}

export function renderDailyEmail({ healthTip, aiNews = [], aiError = false, stockNews = {}, stockErrors = {}, now = new Date() }) {
  const tip = oneLine(healthTip, "No health tip was generated today.");
  const aiItems = normalizeItems(aiNews).slice(0, AI_STORY_LIMIT);
  const textLines = [
    "DAILY HEALTH TIP",
    `💡 ${tip}`,
    "",
    "AI NEWS — LAST 24 HOURS"
  ];
  const htmlRows = [];

  if (aiError) {
    textLines.push("News feed temporarily unavailable.");
    htmlRows.push(`<tr><td style="padding:12px 14px;color:#667085;">News feed temporarily unavailable.</td></tr>`);
  } else if (aiItems.length === 0) {
    textLines.push("No AI news published in the previous 24 hours.");
    htmlRows.push(`<tr><td style="padding:12px 14px;color:#667085;">No AI news published in the previous 24 hours.</td></tr>`);
  } else {
    aiItems.forEach((item, index) => {
      textLines.push(...textArticle(item, index));
      htmlRows.push(htmlArticle(item, index));
    });
  }

  textLines.push("", "STOCK NEWS — LAST 24 HOURS");
  const stockHtml = [];
  for (let i = 0; i < STOCK_TICKERS.length; i++) {
    const ticker = STOCK_TICKERS[i];
    const items = normalizeItems(stockNews[ticker]);
    if (stockErrors[ticker]) {
      textLines.push(`${ticker} — News feed temporarily unavailable.`);
      stockHtml.push(`<tr><td style="padding:8px 14px;color:#667085;"><strong>${ticker}</strong> — News feed temporarily unavailable.</td></tr>`);
    } else if (items.length === 0) {
      textLines.push(`${ticker} — No news published in the previous 24 hours.`);
      stockHtml.push(`<tr><td style="padding:8px 14px;color:#667085;"><strong>${ticker}</strong> — No news published in the previous 24 hours.</td></tr>`);
    } else {
      const item = items[0];
      const title = oneLine(item.title, "Untitled story");
      const summary = oneLine(item.summary, "No summary provided.");
      const source = oneLine(item.source, "Source unavailable");
      const time = publishedLabel(item.publishedAt);
      const link = safeLink(item.link);
      textLines.push(`${ticker} — ${title}`, `   ${summary}`, `   ${source} · ${time}${link ? ` · ${link}` : ""}`);
      const linkedTitle = link ? `<a href="${escapeHtml(link)}" style="color:#143a66;text-decoration:none;">${escapeHtml(title)}</a>` : escapeHtml(title);
      const linkedSource = link ? `<a href="${escapeHtml(link)}" style="color:#35685a;text-decoration:underline;">${escapeHtml(source)}</a>` : escapeHtml(source);
      stockHtml.push(`<tr><td style="padding:10px 14px 2px;font-size:13px;font-weight:700;color:#16324f;"><span style="display:inline-block;background:#e8f3ee;color:#245b48;border-radius:10px;padding:2px 7px;">${ticker}</span> ${linkedTitle}</td></tr><tr><td style="padding:2px 14px;color:#344054;font-size:12px;">${escapeHtml(summary)}</td></tr><tr><td style="padding:2px 14px 10px;color:#667085;font-size:11px;">${linkedSource} · ${escapeHtml(time)}</td></tr>`);
    }
    if (i < STOCK_TICKERS.length - 1) {
      textLines.push("");
    }
  }

  const timeLabel = escapeHtml(now.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }));
  const html = `<!doctype html><html><body style="margin:0;background:#f3f6f8;font-family:Arial,Helvetica,sans-serif;color:#1f2937;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f6f8;padding:20px 0;"><tr><td align="center"><table role="presentation" width="620" cellspacing="0" cellpadding="0" style="max-width:620px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;"><tr><td style="background:#17324d;padding:22px 24px;color:#ffffff;"><div style="font-size:22px;font-weight:700;">☀️ Daily Brief</div><div style="padding-top:5px;color:#d8e4ec;font-size:12px;">Health · AI · Markets &nbsp;|&nbsp; ${timeLabel}</div></td></tr><tr><td style="padding:16px 20px 6px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff8e8;border-left:4px solid #e8b44d;border-radius:6px;"><tr><td style="padding:12px 14px;"><div style="font-size:15px;font-weight:700;color:#775510;">💡 Health tip</div><div style="padding-top:5px;font-size:14px;line-height:1.5;">${escapeHtml(tip)}</div></td></tr></table></td></tr><tr><td style="padding:12px 20px 4px;"><div style="background:#eaf2f8;border-radius:8px;padding:10px 14px;font-size:15px;font-weight:700;color:#17324d;">🤖 AI news · Previous 24 hours</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${htmlRows.join("")}</table></td></tr><tr><td style="padding:12px 20px 20px;"><div style="background:#e8f3ee;border-radius:8px;padding:10px 14px;font-size:15px;font-weight:700;color:#245b48;">📈 Stock news · Previous 24 hours</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0">${stockHtml.join("")}</table></td></tr><tr><td style="background:#f8fafb;padding:12px 20px;color:#77818c;font-size:11px;">News links go to their publishers. Market headlines are informational, not investment advice.</td></tr></table></td></tr></table></body></html>`;

  return { subject: "Daily Brief: Health, AI & Markets", text: textLines.join("\n"), html };
}
