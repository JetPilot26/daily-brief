import OpenAI from "openai";
import dotenv from "dotenv";
import { sendDailyTip } from "./sender.js";
import { fetchDailyNews } from "./news.js";
import { fetchHealthNews } from "./health-news.js";
import { fetchStockPrices } from "./stock-prices.js";
import { renderDailyEmail } from "./render.js";

dotenv.config();

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY in environment variables.");
  }
  return new OpenAI({ apiKey, timeout: 30_000 });
}

const DEFAULT_MODEL = process.env.OPENAI_MODEL || "gpt-4.1-mini";

export async function generateHealthTip() {
  const client = getOpenAIClient();
  const response = await client.responses.create({
    model: DEFAULT_MODEL,
    input: `Generate a comprehensive daily health tip for a 65+ year old man focused on reducing visceral fat and healthy aging. Return as JSON with these exact fields:
{
  "mainTip": "One clear, actionable tip (2-3 sentences max)",
  "exercises": ["Exercise 1 with sets/reps", "Exercise 2 with sets/reps", "Exercise 3 with sets/reps"],
  "nutritionTip": "Specific food recommendation with brief why",
  "recipe": { "name": "Recipe name", "url": "https://recipe-link.com" }
}

Focus on: resistance training, protein timing, anti-inflammatory foods, sleep, stress management. Recipe must be a real, accessible healthy recipe URL (e.g., from eatingwell.com, skinnytaste.com, mayoclinic.org). Keep it practical and specific.`
  });
  let parsed;
  try {
    parsed = JSON.parse(response.output_text);
  } catch {
    parsed = { mainTip: response.output_text, exercises: [], nutritionTip: "", recipe: { name: "", url: "" } };
  }
  return parsed;
}

export async function runDaily({ emailDelivery = false, generate = generateHealthTip, deliver = sendDailyTip, logger = console, loadNews = fetchDailyNews, loadHealthNews = fetchHealthNews, loadStockPrices = fetchStockPrices } = {}) {
  const healthTip = await generate();
  const healthNews = await loadHealthNews();

  if (emailDelivery) {
    const now = new Date();
    const news = await loadNews({ now });
    const stockPrices = await loadStockPrices();
    const email = renderDailyEmail({ healthTip, healthNews, aiNews: news.ai, aiError: news.aiError, stockNews: news.stocks, stockErrors: news.stockErrors, stockPrices, now });
    await deliver(email);
    logger.log("Daily brief emailed successfully.");
  } else {
    logger.log("Daily Insight:");
    logger.log(healthTip.mainTip || healthTip);
  }

  return healthTip;
}

async function main() {
  try {
    await runDaily({ emailDelivery: process.argv.includes("--email") });
  } catch (error) {
    console.error(`Daily health tip failed: ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll("\\", "/")}`).href) {
  await main();
}
