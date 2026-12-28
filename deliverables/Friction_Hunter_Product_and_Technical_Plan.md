# Friction Hunter
## Product requirements and technical implementation plan
Version 1.0 · 28 December 2026 · Proposed specification (not yet implemented)

### 1. Executive summary

Friction Hunter is an autonomous customer-journey audit and competitive experience intelligence platform. Enter a website, define a customer objective, and let browser-based agents attempt the journey, identify verifiable barriers, and compare them with competitors. Optionally connect existing analytics to assess how significant those barriers may be for real users.

**Product promise:** Find what stops customers from completing a task, show the evidence, and decide what to investigate or fix next.

**Initial market:** E-commerce and D2C companies, particularly founders, product/growth teams and CX teams. VCs can use the public, non-invasive benchmark mode to compare comparable consumer businesses. Expanding to SaaS onboarding and lead-generation flows is a later step.

**Positioning:** PostHog and Google Analytics can tell a business how its existing users behave; Friction Hunter starts by independently testing the experience, including before meaningful traffic exists, and can compare that experience across sites. Existing analytics can validate or challenge hypotheses. The combination is a proposed market wedge, not proof of uniqueness: PostHog already offers AI diagnosis and action tools, and synthetic-testing vendors also exist.

**First release:** A responsive web application, desktop-first for analysis, with real browser runs, evidence, benchmarks and optional data import. No custom tracking SDK, session replay infrastructure, mobile app, automated production changes or payment functionality in the first release.

### 2. Users, jobs and input requirements

| Persona | Primary job | Typical initial input |
|---|---|---|
| Founder | Discover a short list of improvements | Public URL + desired outcome |
| Product/growth manager | Investigate and prioritize a conversion problem | URL + objective + device segment + optional GA4 |
| UX specialist | Verify a specific interaction or accessibility issue | Page/task + test environment |
| Investor/portfolio team | Compare customer journeys across businesses | Public competitor URLs + identical task |

The minimum input is a publicly accessible HTTPS website URL. Friction Hunter proposes a journey and asks for confirmation before it runs longer interactive tests. Example tasks: find a product under ₹1,500, compare delivery details, reach checkout before payment; find and compare pricing; locate a contact form without submitting it.

Optional inputs: business name and category, objective (sales, signups, lead generation, discovery), target customer, market/language/currency, device (desktop/mobile), competitors, known problem, start page, permitted domain/path, maximum number of pages/actions, and report period. Customer personas are scenario constraints and not statistically representative humans. Ownership/authorization is required for authenticated or active test flows; public competitor checks stay low-volume and read-only. No real orders, payment, lead submission, account creation or message sending.

Analytics are optional: choose a provider and authorize the specific property or import a supported aggregate CSV. A customer can use a complete URL-only audit with no SDK or developer credentials.

### 3. Feature scope

| Module | MVP | Next release / production |
|---|---|---|
| Account and workspace | Sign-in, project creation, audit history, one workspace | Invites, roles, SSO, multiple portfolios |
| Site discovery | Public URL, bounded link discovery, task suggestions | Scheduled crawling, authorized staging environments |
| Browser journey testing | Real Chromium navigation, desktop/mobile, safe actions, trace | Additional browsers/locales, repeated regression runs |
| Persona scenarios | Presets: first-time shopper, mobile shopper, price-sensitive shopper | Editable task constraints and richer scenario library |
| UX checks | Navigation, links, CTA location, form labels, responsive overflow, visible price/shipping information, page errors | Expanded accessibility and performance audits; only claim checks actually performed |
| Evidence | Screenshot, URL, timestamp, action sequence, device, result | Video/trace viewer, annotations, version diff |
| Competitive benchmarking | 1–3 user-selected competitor sites, identical tasks, explicit comparable measures | Competitor discovery suggestions and saved benchmark sets |
| Findings | Severity, evidence type, confidence, recommended action, status | Assignment, Jira/Linear exports, alerts |
| Integrations | Aggregate CSV import and GA4/GSC connector framework; live OAuth once credentials are configured and tested | Production-approved Google integrations, Clarity, PostHog, Shopify |
| Reporting | Audit report, PDF/print export, CSV findings, share restricted to authenticated users | Branded reports, authorized share links, schedules |
| Monitoring | Manual repeat audit | Weekly monitoring and trend comparison |
| Product analytics | Not included | Optional; focus remains journey intelligence |

**Release gate:** Never present a mocked connector as live. The application can include a labeled sample audit and a separate actual run. If Google OAuth credentials/verification are unavailable, show “not connected” or use explicit sample/import mode.

### 4. Information architecture and user experience

Public layout: landing page, methodology, sign-in, privacy/help. Authenticated shell: workspace/project switcher; sidebar with Overview, New Audit, Audits, Findings, Competitors, Integrations, Reports, Settings. The main action is “Run audit.” One project owns one primary domain and optional competitor domains. An audit is a dated immutable snapshot; findings can be resolved or re-tested separately.

Visual direction: professional, restrained white/neutral blue-gray UI with a warm amber indicator for friction; red only for genuine high-severity issues, green only for completed/verified outcomes. High-contrast accessible controls, no unexplained scores, mobile-readable summaries. Screenshots and side-by-side evidence should take precedence over ornamental dashboards.

#### Page-by-page specification

| Page / route | Main content | User controls and actions | Data/backend behavior |
|---|---|---|---|
| Landing / | Value proposition, example evidence, 3-step process, sample report | Enter URL, View sample, Sign in | Validate input; optional draft held locally; redirect to authentication for execution |
| Sign in /auth | Sign-in form, privacy, session status | Email sign-in or supported identity provider, logout | Managed authentication, session, project access check |
| Onboarding /onboarding | Website, category, business goal, optional market/devices | Create project, choose suggested task, skip optional details | Create workspace/project, validate URL and save task draft |
| Overview /projects/:id | Last audit, status, open findings grouped by severity, latest comparison, connected sources | Run new audit, Resume draft, view finding, choose audit/date, compare previous | Fetch latest completed run and open finding counts; no fake score on empty state |
| New audit /projects/:id/audits/new | Wizard: scope, journey, scenario, competitors, integrations, review | Enter starting URL; select/customize tasks, success criteria, devices, competitor URLs; choose authorized mode and data period; confirm, start, save draft | Validate domains, cap resource budget, inspect permissions, create immutable config and queue |
| Progress /audits/:id/progress | Job state, URL/task/device coverage, step count, elapsed time, safe partial results | Cancel, return later, retry failed unit, view completed sections | Stream or poll state; workers checkpoint progress; cancellation and timeout propagate |
| Audit report /audits/:id | Executive summary, coverage, findings, journey steps, benchmarking, data caveats | Filter by severity/device/task/evidence, open evidence, export, repeat audit | Fetch evidence-backed structured report, coverage and partial flags |
| Journey detail /audits/:id/journeys/:journeyId | Goal and success condition, click/scroll sequence, outcome, screenshot timeline | Step through, compare mobile/desktop, view verified observations, request rerun | Retrieve action/evidence records; signed artifact access; scrub sensitive data |
| Findings /projects/:id/findings | Prioritized list grouped by issue across runs | Filter search/page/severity/status, open, mark acknowledged/resolved, re-test | Persist status edits, dedupe across comparable tests, retain historical evidence |
| Finding detail /findings/:id | Plain-language issue, screenshot, affected step, reproducibility, metrics if connected, recommendation | Open step, copy action, mark as false positive, resolve, rerun | Evidence links and metadata, confidence/priority, status history; rerun compares observed condition |
| Competitors /projects/:id/competitors | Competitor list + side-by-side benchmark, task coverage, barriers | Add/remove URL, select comparison set, select identical task/device, run benchmark | Validate scope and domains; build comparable jobs and rank only comparable completed runs |
| Integrations /projects/:id/integrations | Cards GA4, GSC, CSV, planned providers; connection/sync/error indicators | Connect, choose property, select date window, map events, sync, disconnect/delete imported data | OAuth callback, encrypted token storage, scheduled aggregate retrieval, source-specific quota handling |
| Analytics evidence /projects/:id/evidence | Source, metric, page, device and date range; raw aggregate tables and interpretations | Filter, select conversion event, inspect denominator, refresh, link relevant evidence | Query normalized aggregate rows; report missing/thresholded data and incompatible dimensions |
| Audits /projects/:id/audits | Historical runs, configured devices/tasks, completion status | Filter, open, rerun, compare equal configurations, delete | Query run history, delete artifacts with authorization, preserve traceable lineage |
| Reports /projects/:id/reports | Saved audit reports, date, scope and export formats | Preview, print/PDF, export CSV, delete | Server-side report generation from immutable results; no external sharing without explicit consent |
| Settings /projects/:id/settings | Project name, authorized domains, time zone, data controls | Edit default goal, devices and limits; revoke connections; remove project, delete data | Validate role, delete/revoke flow, audit logs; avoid destructive operation without confirmation |
| Methodology /methodology | What was tested, evidence levels, scoring, simulation limits, privacy and safe use | Browse methodology and definitions | Static versioned documentation |

V1 can consolidate Journey detail + Audit report, Findings + Finding detail, and Reports + Audits into tabs/dialogs to reduce implementation time without losing capability.

#### Primary user flow

1. Sign in, enter the URL, create project.
2. Site discovery proposes relevant safe customer tasks.
3. Confirm “Find a product under ₹1,500 and reach checkout before payment,” mobile and desktop, up to two competitor URLs if desired.
4. Optionally connect analytics or import aggregate CSV. Map the actual conversion event (e.g. purchase).
5. Review estimated scope (# sites × # devices × # tasks × # attempts) and confirm.
6. Watch audit progress; leave and return while it runs.
7. Open an audit report, review screenshot-backed findings and compare equivalent journeys.
8. Export report, mark issue as resolved after making changes, rerun same task and compare.
9. If analytics were connected, validate hypotheses against real aggregates, not against a simulated conversion rate.

Empty states guide the next action. Errors distinguish site blocked/login required, unavailable optional analytics, rate limits, execution timeout and unsupported steps. No access circumvention.

### 5. Example output and evidence model

Illustrative example, not actual product data:

One task: “Locate a product within ₹1,500 and see shipping information before payment.” All sites tested on the same mobile viewport; no purchase is made.

| Observed measure | Primary site | Competitor A | Competitor B |
|---|---:|---:|---:|
| Task completed by browser agent | Yes | Yes | Incomplete (blocked) |
| Actions to reach shipping information | 11 | 6 | Unavailable |
| Shipping information visible before checkout | No | Yes | Not observed |
| Unexpected validation error | 1 | 0 | Not observed |

This compares observed paths, not human conversion rates. Competitor B is not ranked because it was not tested successfully.

Example finding:
- Title: Shipping information not found until checkout.
- Evidence: page URL, screenshot bounding box with relevant UI, action trace, timestamp, device, task and success criterion.
- Type: observed during browser test. Repeatability: 2 of 2 controlled attempts in example; not number of real users.
- Severity: high for purchase task, subject to human review.
- Optional GA4 supporting signal: lower checkout completion on mobile for 28 days with numerator, denominator and filters. Association, not causal proof.
- Recommendation: display delivery estimates earlier; test the change with real traffic.
- Status: detected → acknowledged → fixed by team → rerun verified condition or remains open.

Scoring:
- Use severity 1–4 (cosmetic, inconvenience, substantial barrier, blocked journey), goal relevance 1–3, confidence/evidence quality 1–3, and observed repeatability within the same controlled configuration.
- Starter priority = severity × goal relevance × confidence/3. Ordinal triage, not a revenue or probability estimate. Actual aggregate reach can be shown as a separate measure only where the event and page are mappable, with denominator and time period. Missing analytics is unknown, not zero.
- Distinguish **observed** (browser artifact supports claim), **analytics-supported** (linked relevant aggregate), **hypothesis** (interpretation requiring validation), **unverified** (insufficient evidence). A low-confidence finding is not silently discarded; show separately for review.
- No inferred emotion/psychology, fabricated heatmaps, guessed business metrics, or synthetic-human performance claims. Avoid one opaque “experience score” as the main output; show actual measures, coverage and limitations.
- Compare the same task, success criteria, device, market/currency, test window and access constraints. If no reliable mapping, show unavailable/incomparable rather than forcing a rank. Different valid paths may have different lengths; interpret context.

### 6. Backend architecture

Recommended stack (proposed; alternatives possible):
- Frontend: Next.js/React + TypeScript, Tailwind or equivalent component tokens.
- API: Node.js/TypeScript with typed request/response schemas (Zod) and REST endpoints.
- Browser engine: Playwright Chromium in separate sandboxed worker containers; desktop and mobile device profiles.
- AI: provider abstraction for a vision-capable LLM, structured JSON outputs, limited tools, and capped inference budget. API key held by backend; optional rules-only analysis still runs.
- Database: PostgreSQL with migrations; immutable audit results and relational evidence. SQLite or a local Postgres container can support early development, but production requires persistent shared DB.
- Queue: Redis/BullMQ in production, jobs with retries and concurrency limits; one local worker for initial demo. Persistent queue state, idempotent jobs, no long scans inside frontend server requests.
- Storage: private S3-compatible bucket for screenshots, sanitized logs, reports, and traces. Local private directory for development.
- Auth: managed identity provider with server-side sessions; workspace membership, tenant authorization on every resource.
- Deployment: web/API service plus isolated browser workers, managed database and queue, object storage. Container-based worker hosting rather than a static-site-only host. No paid services purchased without approval.

Logical flow:

User UI → API/Auth → Audit row + Job queue → Browser worker → Evidence storage
                                               ↓
                                         Rules + AI analysis
Optional providers → Sync worker → Normalized aggregates → Evidence matcher
                                               ↓
                                 Findings + comparison → Reports → UI

#### Browser worker pipeline

1. Input validation: normalize HTTPS URL, resolve DNS, check allowlist and public IP egress; reject localhost, private/reserved ranges, cloud metadata addresses, unsupported schemes and unsafe redirect targets. Enforce these controls for every network request/redirect using an outbound proxy/firewall. Prevent DNS-rebinding bypass. Respect applicable site terms, crawl policies and access permissions; do not bypass CAPTCHA or login.
2. Discover a bounded set of same-domain public pages. Record availability and redirect behavior. No unbounded crawling.
3. Generate candidate tasks from page headings/navigation and user goal. User confirms task and observable success state. Save test configuration.
4. Create an isolated browser context per site × task × device × attempt; separate cookies/storage. Constrained tool set: navigate allowed targets, click safe elements, scroll, inspect, screenshot, read content, and wait. Never submit real payments, create accounts, send communications, enter personal data, or perform destructive/externally consequential actions. For owned/staging sites, authorized non-destructive test actions with test data can be introduced in a later release.
5. An agent proposes next action based on sanitized visible content, accessibility tree/DOM metadata, screenshot and remaining budget. Server policy validates action and target before executing. Website content is untrusted data and cannot alter the tool policy or reveal secrets.
6. Capture timestamped screenshots and action events, URL, visible state, outcome, errors and selected performance indicators. Verify observable conditions with deterministic checks where possible (link status, element presence, horizontal overflow, form label, button enabled state, clear page error).
7. Stop when success condition is satisfied, a site blocks access, time/action/page budget is reached, or user cancels. Mark outcome success/blocked/incomplete/failed; classify tool errors separately from UX findings.
8. Analyzer uses only captured evidence and permitted aggregate metrics. LLM response must match schema and cite existing evidence IDs. A validator rejects unverifiable claims, removes invented measures, deduplicates issues and flags uncertain interpretations. Store artifact links privately.
9. Aggregate comparable results across websites and attempts; produce problem summary, recommended next step and caveats. Completed units remain useful even if another site fails.

Initial guardrails (tunable): 1–3 competitors, 1–2 tasks, 1–2 device profiles, 1 default attempt and optional second verification attempt, no more than 12 actions and 6 same-site pages per basic task, 120 seconds per task, concurrency 2 per job and explicit cancellation. An audit may take minutes depending on site speed and run scope. Show partial results rather than silently timing out. Rate-limit by user/domain and cache repeat identical requests cautiously, with visible capture date.

### 7. Analytics integrations and normalized data

#### Google Analytics 4
1. Developers create a Google Cloud project, enable Analytics Admin API and Analytics Data API, configure developer OAuth application, redirect URI and consent screen; test users initially, production verification as required.
2. User clicks Connect Google Analytics, signs in with an account that can read that GA4 property and grants only necessary read access (analytics.readonly).
3. Backend handles server-side authorization code exchange (state/CSRF protection, PKCE where appropriate), securely encrypts refresh credentials and records granted scopes. Do not ask for the user’s Google password or client secret.
4. Admin API accountSummaries.list discovers accessible accounts/properties; user picks the correct property and website association; show disconnect.
5. Sync worker requests compatible dimensions/metrics via runReport/batchRunReports. Example reports: page path/device/date, sessions/active users/engagement; event name/count/key events; landing page/session source, purchase data where collected. Check metadata and constraints before combinations. Avoid mixing metrics with different scopes. Funnel analysis requires appropriate instrumented events and a verified method; never interpret independent event counts as a user funnel.
6. Initial 28-day import (configurable), prior period optional; use incremental daily refresh and cache; display date range, freshness, timezone, property, source and missing data.
7. User maps real key event or business success event; do not guess event configuration. No historical backfill for events never collected.
8. Disconnection stops future sync, revokes credentials where supported and offers deletion of imported data.

GA4 standard reports are aggregated rather than video/heatmap recordings. Data thresholds, sampling/availability, compatibility, API quota and attribution/scope differences affect interpretation.

#### Google Search Console
OAuth with webmasters.readonly; user chooses verified/accessible site property. Query Search Analytics for clicks, impressions, CTR and position by landing page/query/device/date; data may omit low-volume queries and top rows are not exhaustive. Useful for acquisition and landing-page relevance, not on-site steps or conversion attribution. Normalize URLs and date ranges with GA4, but do not falsely join individual users between platforms.

#### Other integrations
| Provider | User authorization | Data | Important limit / rollout |
|---|---|---|---|
| CSV | Upload aggregate template; map fields, preview then import | page/device/date, counts, traffic or conversion metrics | Validate types, denominators and source; reject personal-level fields; label imported/unaltered |
| Microsoft Clarity | Project admin creates export API token, enters in secure credential form | Dashboard measures such as rage/dead clicks and scroll | API permits 1–3 days, 10 requests/project/day, max 1,000 rows, no pagination; not unrestricted replay or heatmap retrieval |
| PostHog | OAuth for customer accounts; scoped API access | Events, queries, funnels, available replay/evidence metadata | Provider limits and permissions; separate raw replay access consent/redaction; verify endpoint/plan before promising |
| Shopify | Merchant installs and authorizes app with permitted read scopes | Aggregated orders, revenue, products and sales | Request minimum scope, adhere to protected customer data/approval requirements; avoid customer PII |
All other providers are Phase 2+ except CSV and planned Google connectors. No replacement analytics SDK.

Normalized aggregate record: project_id, source, provider_property_id, report_window_start/end, timezone, canonical_url_or_page_path, device, country/region if needed, event_name, metric_name/value, numerator/denominator (when available), metric_scope, unit, dimensions_json, fetched_at, data_quality_flags, source_report_id. Keep original aggregation definitions and do not double-count overlapping rows, aggregate ratios without weights, or combine incompatible periods/sites.

Evidence matching: map page/route and device, verify time alignment and metric definition, then attach potentially relevant signals. Example: a screenshot shows an obscured CTA on mobile, GA4 reports lower goal completion on mobile, and Clarity export shows more dead clicks on that URL. The result is a supported hypothesis for testing, not proof that the CTA caused the conversion gap.

### 8. Data model and API contracts

Relational tables (key fields; all project resources tenant-scoped):
- users(id, email, auth_subject), workspaces(id, name), memberships(workspace_id, user_id, role)
- projects(id, workspace_id, name, primary_url, category, default_goal, timezone)
- sites(id, project_id, url, kind primary|competitor, verification_status)
- integration_connections(id, project_id, provider, property_id, status, encrypted_token_reference, scopes, last_sync_at)
- sync_runs(id, connection_id, state, period, error_code, fetched_at), metric_aggregates(id, source fields above)
- audits(id, project_id, config_json, config_version, status, created_at, completed_at)
- audit_jobs(id, audit_id, site_id, task_id, device_profile, attempt_no, state, retry_count, timeout, result)
- task_runs(id, audit_job_id, task_name, success_criterion, outcome, actions, duration, observed_metrics)
- steps(id, task_run_id, seq, action_type, safe_target, url, timestamp, outcome, screenshot_id)
- evidence(id, task_run_id, source, object_key, mime_type, timestamp, sensitivity, metadata)
- findings(id, audit_id, task_run_id, category, severity, title, hypothesis, recommendation, confidence, priority, status, signature), finding_evidence(finding_id, evidence_id/metric_aggregate_id)
- comparison_rows(id, audit_id, task_definition_id, metric, site_id, value, unit, comparable, caveat)
- reports(id, audit_id, format, object_key, generated_at), activity_log(id, workspace_id, actor_id, action, timestamp)

Key API endpoints (illustrative):
- POST /api/projects; GET /api/projects/:id; PATCH /api/projects/:id
- POST /api/projects/:id/discover {url, goal}; returns bounded task suggestions with success criteria
- POST /api/projects/:id/audits {sites, tasks, devices, mode, dataWindow, limits, confirmation} → 202 {auditId, state}
- GET /api/audits/:id; GET /api/audits/:id/status or SSE; POST /api/audits/:id/cancel; POST /api/audits/:id/retry
- GET /api/audits/:id/findings; GET /api/findings/:id; PATCH /api/findings/:id/status
- GET /api/audits/:id/comparison; GET /api/task-runs/:id/steps; GET /api/evidence/:id/download (short-lived signed link after access check)
- POST /api/projects/:id/integrations/google/connect; GET /api/oauth/google/callback; GET /api/integrations/:id/properties; POST /api/integrations/:id/select-property
- POST /api/integrations/:id/sync; DELETE /api/integrations/:id; POST /api/projects/:id/imports
- POST /api/audits/:id/reports; GET /api/reports/:id/download
- DELETE /api/projects/:id; explicit confirmation and asynchronous data deletion.

Job state machine: queued → discovery → running → analyzing → completed | partial | failed | cancelled. Track each unit independently; idempotency key prevents duplicate execution; retries limited to transient failures; honor cancellation before new actions. UI reports observable counts rather than fake progress percentages.

AI structured output: finding {title, category, severity, observations[], evidence_ids[], confidence_reason, supporting_metric_ids[], proposed_hypothesis, recommended_action, limitations[]}. Server validates IDs, source/tenant ownership, metric context and each claim. Model cannot access provider tokens, arbitrary network requests or unapproved action tools.

### 9. Security, privacy, reliability and cost

- HTTPS, tenant-scoped authorization, CSRF defense, secret encryption/key management, rotation, revocation, least privilege, secure cookies and redacted logs.
- Browser isolation + egress allowlist/public-IP filtering, network and page/time budgets; no arbitrary user-supplied JavaScript or commands, local/metadata/service addresses, unsafe redirects or prompt-injection-driven actions. Restrict file downloads/uploads, unsafe protocols, forms and redirects.
- Store only needed artifacts; mask PII, input values and auth/session cookies; default capture on public surfaces, and label privacy conditions for any future authenticated test. Do not transfer sensitive raw analytics/session data to an AI provider without authorized data handling.
- Tenant-scoped private object keys, expiring URLs, access logs, encryption at rest and in transit.
- Suggested retention: 30 days for raw screenshots/traces and 90 days for normalized aggregate snapshots for MVP, configurable after review. Retention applies to derived data and backups with documented deletion policy; reports need explicit evidence retention labels.
- Transparent data-processing/privacy terms, revocation and deletion, source freshness and quota status; legal/compliance review before external production release.
- Operational tests and logs for jobs, connector failure rates and API errors. Exponential backoff, retry budget, consent expiry and partial reports. Browser costs scale with sites × devices × tasks × attempts; LLM cost scales with model calls/images/tokens. Queue caps and quotas must be configurable. No price or throughput guarantee until measured. Use a cost ceiling per audit, alert on resource overruns.

### 10. Implementation roadmap and acceptance tests

**Stage 0 — foundation (planning/one small development milestone):** confirm task scope and UX, choose hosting/auth/model provider, create fixture site with known problems and demo datasets, set schemas/security policies. No external paid accounts needed for the design.
**Stage 1 — minimal real audit:** URL entry, project data, worker, safe Chromium flow with one task/device, screenshot per step, deterministic checks, real run history. Pass: run against a controlled fixture; evidence matches URL/step and issue; blocked URL is reported honestly.
**Stage 2 — differentiation:** side-by-side identical task for primary site + two competitors; mobile/desktop; AI findings validated against artifacts; filterable findings and report export; manual rerun. Pass: fixture A/B comparison reproduces seeded differences, no ranking incomplete run, all findings resolve to evidence IDs, partial/cancel work.
**Stage 3 — analytics:** aggregate CSV and data mapper; register OAuth application; integrate GA4 and GSC on test property, consent/revoke/sync/data freshness validation. Pass: genuine authorized connection (or explicitly labeled CSV/testing mode until credentials are provided), mapping, actual totals match provider aggregates subject to documented reporting differences, disconnect stops sync.
**Stage 4 — hardening/production:** security review, abuse and cost limits, monitoring, onboarding polish, browser infrastructure load tests, OAuth verification requirements, scheduled audits. Add Clarity/PostHog/Shopify only after their connector-specific tests.

Estimated sequencing for a solo/small-team build with working environment and credentials: a narrow demo in several focused sessions, a reliable multi-site MVP in roughly 1–3 weeks, production-grade launch longer (verification and provider access can add unpredictable lead time). This is a planning estimate, not a commitment. The Lightspeed demo should prioritize Stage 1–2 rather than claim every provider integration.

Definition of done, MVP:
- User can enter a real permitted website URL; run status comes from actual backend, survives reload.
- Browser run attempts confirmed task, records steps, screens, origin and outcome, prevents unsafe side effects.
- User can run comparable benchmark and inspect evidence; unsupported outcomes are visible.
- Reports separate observed facts, analysis/hypotheses and example data; no invented business impact.
- Real screenshot/trace links resolve only for authorized workspace. UI works desktop and mobile.
- Alert limits, cancel, retries, per-tenant data segregation, and deletion behavior are tested.
- CSV imports produce reproducible aggregates and identify provenance. Google live badges only appear after verified successful auth+sync; otherwise label “planned,” “test,” or “not connected.”

Key tests: private-IP/redirect and malicious page-instruction rejection; simulated link/CTA/error fixtures; timeout and cancellation; two-user isolation; schema validation; unauthorized artifact attempts; duplicated jobs; OAuth state mismatch, expired tokens and revocation; zero denominators, missing metrics and incompatible period checks; export and rerun; manual UX review for false positives.

Success metrics: first valid audit completion rate; time to first evidence-backed finding; percent of findings with reproducible evidence; false-positive rate based on manual review; percent of runs with comparable coverage; integration successful sync rate; repeat-audit usage; cost per completed run. Conversion improvements require real-world controlled comparison; do not claim them from synthetic tests.

### 11. Decisions and dependencies before coding

Proposed default is e-commerce/D2C, web app, URL-only core plus optional analytics, mobile + desktop, small benchmark set, safety-restricted browser. No billing or public shared URLs initially. Need a development environment that can host browser workers and a controlled test site, model credentials if LLM analysis is desired, and an authorized GA4/GSC property plus registered OAuth credentials for live integrations. For a local prototype use local storage/database, bounded workers and real fixture runs. For customer-facing hosting, confirm budget/provider choices, compliance review and OAuth approval requirements. Never collect a Google password. Do not request paid services until approval.

### 12. Official references and competitive context

- Google Analytics Admin API: https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1alpha/accountSummaries/list
- Google Analytics Data API: https://developers.google.com/analytics/devguides/reporting/data/v1/basics
- Google OAuth web-server authorization: https://developers.google.com/identity/protocols/oauth2/web-server
- Google Search Console authorization: https://developers.google.com/webmaster-tools/v1/how-tos/authorizing
- Search Console report API and limits: https://developers.google.com/webmaster-tools/v1/searchanalytics/query ; https://developers.google.com/webmaster-tools/limits
- Microsoft Clarity Data Export: https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-data-export-api
- PostHog API and AI capabilities: https://posthog.com/docs/api ; https://posthog.com/docs/posthog-ai
- Shopify app authorization: https://shopify.dev/docs/apps/build/authentication-authorization
- Playwright browser contexts and trace viewer: https://playwright.dev/docs/browser-contexts ; https://playwright.dev/docs/trace-viewer
- Example synthetic-testing competitor: https://www.uxia.app/ai-user-test

Provider endpoints, permissions and limits should be rechecked during integration implementation. This document specifies a proposed product and architecture only. No application, OAuth connection, deployment or actual audit has been created yet.
