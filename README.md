# Friction Hunter — local MVP

A Next.js / React application for evidence-first customer experience investigations. It includes a clearly labeled sample workspace, real bounded public HTML scans, comparison across sites and device request profiles, findings, history, report/CSV/JSON exports, provider settings, and a local aggregate CSV preview.

## Run locally

Requirements: Node.js 20.9+ (Node 22 recommended), npm, working internet for dependency installation and real website/API access.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://127.0.0.1:3000. The app only binds to localhost. On this workspace the React/Next dependencies were recovered from the npm cache, so npm run dev can also work without reinstalling. If another process occupies 3000, use npm run dev -- --port 3001.

## AI providers

Choose Rules only, OpenAI (ChatGPT API), Anthropic (Claude) or Google Gemini when starting an audit. Place a real API key and a currently available model ID in `.env.local`; restart the server. The model credential is never returned to the frontend. You do not need all three keys.

- OPENAI_API_KEY / OPENAI_MODEL — https://platform.openai.com/api-keys
- ANTHROPIC_API_KEY / ANTHROPIC_MODEL — https://console.anthropic.com/settings/keys
- GEMINI_API_KEY / GEMINI_MODEL — https://aistudio.google.com/apikey

The app sends bounded public HTML metadata to the selected provider only when selected and configured; it accepts suggestions tied to valid evidence IDs. Provider responses were not tested live because no API keys were supplied. Review model availability in the provider console. A missing or invalid key, network issue or API error preserves rules-only findings and displays the status.

## What is functional

- A responsive dashboard with explicit sample labeling.
- Real task-guided read-only public HTML requests, DNS-pinned IPv4, same-domain URL and redirect validation, blocked private ranges, time and byte limits. Scan at most 3 pages per site/device.
- Detect missing titles/viewport/heading/alt attributes and slow HTML responses; store evidence source, URL, headings and timestamp. The mobile request profile is a user agent, not a visual mobile browser.
- Comparison of observed source-level metrics, asynchronous local job state, cancellation between requests, history, editable finding statuses, Markdown/CSV/JSON exports.
- Three server-side AI adapters; rules-only works with no API credentials. CSV preview in the browser, not analytics correlation.
- Real website scans require outbound network access. A failed request is marked blocked, not filled with sample findings.

## Not implemented yet

Full interactive browser-agent navigation, screenshots/replays, verified customer task completion, robust multi-user authentication/tenant separation, production job queue, live GA4/GSC/Clarity/PostHog/Shopify OAuth connectors and behavioral-data correlation. The planned providers are displayed as planned; placeholder Google client credentials are not used yet. Do not publicly deploy this local single-user build. For browser support, a secure isolated Playwright worker and egress controls are the next milestone.

Local audit history is stored in `data/audits/`. Job execution is in-process; avoid serverless deployment. Server restart while running can leave unfinished jobs; cancel them before re-running. The source scanner is conservative and may not inspect sites that require JavaScript or authentication. It must not be interpreted as a complete UX audit.

## Checks

```bash
npm test
npm run build
```

No keys are included. Keep .env.local out of version control and never paste secrets into frontend files.

## Code structure

- `app/dashboard.js` — interactive React screens
- `app/globals.css` — responsive visual design
- `app/api/audits` — audit endpoints
- `app/api/providers` — server-safe provider status
- `lib/audit-engine.mjs` — safe public HTML scanner
- `lib/providers.mjs` — OpenAI, Anthropic and Gemini adapters
- `lib/store.mjs` — local audit persistence and orchestration
- `tests/audit.test.mjs` — safety, fixture and provider tests

## Live Apple and Gemini smoke test

After setting up .env.local, run the following from the project directory in a network-enabled terminal:

```bash
npm run test:live -- https://www.apple.com
```

This runs the actual source audit on desktop and mobile request profiles, attempts Gemini recommendations if live website evidence is obtained, and independently checks the configured Gemini API with a short text prompt. No credential is printed. The audit is saved to local history. The website or model may be inaccessible in a restricted sandbox or reject access; a failure is reported rather than replaced with demo data. The independent API call may use a small amount of your Gemini API quota.
