# Friction Hunter

Friction Hunter is an evidence-first workspace for investigating potential friction in public web experiences. It takes a task-guided look at public pages, surfaces observable signals, and keeps the source evidence with each finding. The aim is to turn an initial product exploration into concrete questions worth investigating.

## Why it matters

For founders, product teams, and investors, Friction Hunter makes product exploration more repeatable: compare public sites and device request profiles, review evidence-backed findings, and export them for follow-up. It helps frame focused questions for product discovery and diligence.

## From scan to follow-up

Start with the clearly labelled sample workspace or run a bounded scan of a public site. Review the findings and their evidence, compare scans, and export a report or CSV/JSON. Rules-only mode works without API credentials; optional AI providers can suggest findings tied to evidence.

For example, a scan can flag missing page titles, viewport, heading or alt attributes, and slow HTML responses. Each signal is a prompt to look closer, with source details such as the URL, headings and timestamp.

The scanner examines public HTML using desktop and mobile user-agent profiles. Findings provide a starting point for hands-on product testing, user research, and further diligence.

## Implementation

A Next.js / React application for evidence-first customer experience investigations. It includes a clearly labeled sample workspace, real bounded public HTML scans, comparison across sites and device request profiles, findings, history, report/CSV/JSON exports, provider settings, and a local aggregate CSV preview.

## Run locally

Requirements: Node.js 20.9+ (Node 22 recommended), npm, working internet for dependency installation and real website/API access.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://127.0.0.1:3000. The app binds to localhost. If port 3000 is in use, run npm run dev -- --port 3001.

## AI providers

Choose Rules only, OpenAI (ChatGPT API), Anthropic (Claude) or Google Gemini when starting an audit. Place a real API key and a currently available model ID in `.env.local`; restart the server. The model credential is never returned to the frontend. You do not need all three keys.

- OPENAI_API_KEY / OPENAI_MODEL — https://platform.openai.com/api-keys
- ANTHROPIC_API_KEY / ANTHROPIC_MODEL — https://console.anthropic.com/settings/keys
- GEMINI_API_KEY / GEMINI_MODEL — https://aistudio.google.com/apikey

When selected and configured, the app sends bounded public HTML metadata to the chosen provider and accepts suggestions tied to valid evidence IDs. Review model availability in the provider console. If a key, network or API request fails, the app preserves rules-only findings and displays the status.

## Key capabilities

- A responsive dashboard with explicit sample labeling.
- Real task-guided read-only public HTML requests, DNS-pinned IPv4, same-domain URL and redirect validation, blocked private ranges, time and byte limits. Scan at most 3 pages per site/device.
- Detect missing titles, viewport, heading and alt attributes and slow HTML responses; store evidence source, URL, headings and timestamp. Mobile requests use a dedicated user-agent profile.
- Comparison of observed source-level metrics, asynchronous local job state, cancellation between requests, history, editable finding statuses, Markdown/CSV/JSON exports.
- Three server-side AI adapters, a rules-only mode without API credentials, and a local aggregate CSV preview in the browser.
- Public website scans use outbound network access and mark failed requests as blocked.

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
