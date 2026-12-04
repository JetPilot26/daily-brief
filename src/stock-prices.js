const STOCK_TICKERS = [
  "ADM", "AMCR", "ARCC", "CLX", "ET", "GIS", "HRL", "MO", "O", "PCF", "PFE", "SCL", "SDIV", "UPS", "VZ"
];

const YAHOO_CHART_URL = "https://query1.finance.yahoo.com/v8/finance/chart";

async function fetchYahooChart(ticker, { fetchImpl = fetch, timeoutMs = 10_000 } = {}) {
  const url = `${YAHOO_CHART_URL}/${ticker}?interval=1d&range=2d`;

  const response = await fetchImpl(url, {
    headers: { 
      accept: "application/json", 
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "origin": "https://finance.yahoo.com",
      "referer": "https://finance.yahoo.com/"
    },
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (!response.ok) throw new Error(`Yahoo Finance chart returned HTTP ${response.status}`);

  const data = await response.json();
  const result = data?.chart?.result?.[0];
  if (!result) throw new Error("No chart data");

  const meta = result.meta;
  const currentPrice = meta.regularMarketPrice;
  const previousClose = meta.previousClose || meta.chartPreviousClose;

  if (typeof currentPrice !== "number" || typeof previousClose !== "number") {
    throw new Error("Invalid price data");
  }

  const change = currentPrice - previousClose;
  const changePercent = previousClose !== 0 ? (change / previousClose) * 100 : 0;

  return {
    price: currentPrice,
    previousClose,
    change,
    changePercent,
    isUp: change >= 0
  };
}

export async function fetchStockPrices({ fetchImpl = fetch, tickers = STOCK_TICKERS, timeoutMs = 10_000 } = {}) {
  const results = {};
  
  // Fetch in batches to avoid rate limiting
  for (const ticker of tickers) {
    try {
      results[ticker] = await fetchYahooChart(ticker, { fetchImpl, timeoutMs });
    } catch (error) {
      console.error(`Stock price fetch failed for ${ticker}:`, error.message);
      results[ticker] = { error: true };
    }
  }
  
  return results;
}

export { STOCK_TICKERS };