# Daily Brief

A standalone Node.js module that generates and delivers a daily email brief containing:
- **Health Tip** — AI-generated practical health advice
- **AI News** — Latest AI developments from the past 24 hours
- **Stock News** — Market headlines for configurable tickers

## Features

- **Clean, modular architecture** — Each component (news fetching, email rendering, delivery) is independent and testable
- **Dependency injection** — All external calls (OpenAI, fetch, nodemailer) are injectable for testing
- **Offline test suite** — No API keys or network required to run tests
- **Secure by default** — Credentials via environment variables only; `.env` is gitignored
- **HTML + plain-text emails** — Responsive HTML with safe link handling and XSS protection

## Installation

```bash
git clone https://github.com/JetPilot26/daily-brief.git
cd daily-brief
npm install
cp .env.example .env
# Edit .env with your credentials
```

## Configuration

Create a `.env` file with:

```env
# OpenAI (required for health tip)
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4.1-mini

# Gmail SMTP (required for email)
SMTP_EMAIL=your_email@gmail.com
SMTP_SENDER_NAME=Daily Brief
SMTP_APP_PASSWORD=your_16_char_app_password
DAILY_EMAIL_TO=recipient@example.com
```

**Gmail App Password**: Enable 2FA on your Google account, then generate an [App Password](https://myaccount.google.com/apppasswords) for "Mail".

## Usage

### CLI

```bash
# Generate and print health tip only
npm start

# Generate full brief and send via email
npm run email
```

### Programmatic

```javascript
import { runDaily } from 'daily-brief';

// Default: prints tip to console
const tip = await runDaily();

// With email delivery
await runDaily({ emailDelivery: true });

// Custom dependencies (for testing or alternative providers)
await runDaily({
  emailDelivery: true,
  generate: myCustomGenerator,
  deliver: myCustomSender,
  logger: myLogger,
  loadNews: myNewsFetcher
});
```

### Scheduling (Windows Task Scheduler)

1. Open Task Scheduler → Create Basic Task
2. Trigger: Daily at 8:00 AM
3. Action: Start a Program
   - Program: `cmd.exe`
   - Arguments: `/c "cd /d C:\path\to\daily-brief && npm run email"`
4. Check "Run whether user is logged on or not"
5. Check "Run with highest privileges"
6. In Conditions tab: Check "Wake the computer to run this task"

## Project Structure

```
daily-brief/
├── src/
│   ├── daily.js       # Main entry point, orchestrates the workflow
│   ├── news.js        # Google News RSS fetching + parsing
│   ├── render.js      # HTML + plain-text email rendering
│   └── sender.js      # Gmail SMTP delivery via nodemailer
├── tests/
│   ├── daily.test.js      # Workflow integration tests
│   ├── email.test.js      # Email rendering + delivery tests
│   └── news.test.js       # News fetching + parsing tests
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## API

### `runDaily(options)`

```typescript
interface RunDailyOptions {
  emailDelivery?: boolean;           // default: false
  generate?: () => Promise<string>;  // default: OpenAI health tip
  deliver?: (content) => Promise;    // default: Gmail SMTP
  logger?: Console;                  // default: console
  loadNews?: (opts) => Promise;      // default: Google News RSS
}

interface NewsResult {
  ai: NewsItem[];
  aiError: boolean;
  stocks: Record<string, NewsItem[]>;
  stockErrors: Record<string, boolean>;
}
```

### `renderDailyEmail(data)`

Returns `{ subject, text, html }` for custom delivery.

### `fetchDailyNews(options)`

Returns `{ ai, aiError, stocks, stockErrors }`.

### `sendDailyTip(content, options)`

Sends email via nodemailer. Accepts string (simple tip) or `{ subject, text, html }` (full brief).

### `getEmailConfig(env)`

Extracts and sanitizes SMTP config from environment.

## Stock Tickers (Default)

ADM, AMCR, ARCC, CLX, ET, GIS, HRL, MO, O, PCF, PFE, SCL, SDIV, UPS, VZ

Override by setting `STOCK_TICKERS` environment variable (comma-separated).

## Testing

```bash
npm test
```

Tests run completely offline using:
- Stubbed OpenAI responses
- Mocked fetch for RSS feeds
- In-memory nodemailer transport
- Temporary environment variables

## Security

- No credentials in code or git history
- `.env` excluded via `.gitignore`
- HTML output escapes all user-controlled content
- Links validated as HTTPS only
- RSS feed size limited to 1MB
- Request timeouts (10s for news, 30s for OpenAI)

## License

ISC