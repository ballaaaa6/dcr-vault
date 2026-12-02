# Deployment and Authentication Setup

## Current production target

- Site: https://dcrcards.pages.dev
- Pages project: `dcrcards`. The Oracle image service uses its `/api/media/authorize` endpoint.
- The project uses Direct Upload. `.github/workflows/pages-deployment.yml` builds the site and deploys with Wrangler; Functions are included from the root `functions/` directory.
- The workflow applies pending D1 migrations, deploys the intake worker, and then deploys Pages. It fails without publishing Pages if required production or intake settings are missing.

## One-time Google sign-in setup

1. In Google Cloud Console, configure an External OAuth app for DCR Card Vault and select a support email. The current app is in Testing status.
2. Create a Web application OAuth client with authorized JavaScript origins `https://dcrcards.pages.dev` and `http://localhost:5173`.
3. Add the client ID as the GitHub Actions repository variable `GOOGLE_CLIENT_ID`. It is a public identifier, not a client secret. The app requests only the basic sign-in scopes `openid`, `email`, and `profile`; it does not request Gmail API access.
Google's current OAuth app-state documentation says external apps in Testing are generally limited to test users, but apps that request only `openid`, `email`, and `profile` are an exception and can be accessed by any Google account. Users may still see a testing notice. This setup is intended to allow self-registration with those basic scopes.

The `pages.dev` origin is the production site and is used directly for sign-in. Publishing the app and verifying its branding requires completing the Branding page and verifying the domains in Google Search Console. The shared `pages.dev` domain does not prove ownership; use a custom domain you control if you later need published, verified branding. The current basic-identity sign-in does not require publishing or a custom domain.

Google's ID token is verified by the server before account creation. Do not replace this with browser-only checks or store the token in local storage.

## One-time D1 setup

1. Create a Cloudflare D1 database named `dcr-vault` in the account used by Pages. This deployment uses Cloudflare's automatic nearest-region placement.
2. Add the returned database UUID as the GitHub Actions repository variable `CLOUDFLARE_D1_DATABASE_ID`.
3. Create a separate Cloudflare API token with only Account `D1: Edit` permission and add it as the GitHub Actions secret `CLOUDFLARE_D1_API_TOKEN`. This token expires on 2027-11-19. Keep the existing `CLOUDFLARE_API_TOKEN` Pages deployment token limited to Pages Edit.
4. Keep `CLOUDFLARE_ACCOUNT_ID` configured as a GitHub Actions secret.
5. Once all values are present, the next push applies pending migrations and deploys the worker and Pages. Add `GEMINI_API_KEYS` as a Cloudflare Pages secret before using interactive card identification; it must never be a repository variable or browser setting.

## Batch intake infrastructure

- Deploy the compatible Oracle image service before the Pages release. Draft images use private, one-use grants and are stored on Oracle. Create a Cloudflare Queue and set its name as repository variable `INTAKE_QUEUE_NAME`.
- The queue dispatcher starts jobs in card order. Initial and missing-field recovery requests share a random 1–2 second admission interval; provider scheduling and image loading can add delay. Each job runs in its own Cloudflare Workflow instance; up to 100 jobs can be active. Quota errors pause the affected key for five minutes, and failed jobs retry later.
- Add `INTAKE_GEMINI_API_KEYS` as a GitHub Actions secret for the worker, with each key representing a separate Gemini quota project. The per-key intake cooldown assumes this one-key-per-project mapping; it does not coordinate other clients using those projects. Never commit keys or emit them in logs.
- Add a separate least-privilege `CLOUDFLARE_INTAKE_API_TOKEN` with Worker deployment, queue, and Workflow permissions. The existing Pages token need not gain unrelated permissions. Confirm resources and token access before release.
- The worker consumes the queue, dispatches pending outbox messages, and runs draft cleanup every minute. Draft images are private; active drafts expire after seven days of inactivity. Object deletion is retried, and cleanup tracking survives deletion of database owners or batches.
- Paired readings are enabled (`INTAKE_PAIR_READINGS = "true"`): each request targets a randomly chosen two to four front images; fewer may be sent when images exceed the combined size limit or cards remain, and ambiguous responses are split into single-image jobs. Verify representative card accuracy and cross-card contamination when monitoring production.

## Gemini card-reading secret

The interactive Add Card identification Function calls `gemini-3.5-flash-lite` directly from Cloudflare Pages, using high thinking. Set `GEMINI_API_KEYS` as a Pages secret for the `dcrcards` project, with one key per line. Every Gemini attempt atomically selects the next key through D1, wrapping to the first key after the last, including retries and failovers. It advances on key rejection, configuration errors, timeouts, network errors, or upstream failures. For this interactive Function, a quota/rate-limit response is returned immediately without trying another key. The legacy single-key `GEMINI_API_KEY` secret remains supported and is appended as a final fallback when both secrets exist. Use a newly issued key if a prior key was pasted into a chat or committed by mistake. Do not put keys in source, `wrangler.template.toml`, GitHub Actions logs, or browser code. Wrangler can add the pool with `npx wrangler pages secret put GEMINI_API_KEYS --project-name dcrcards`, reading the value from secure input; never append key values as command arguments.

For queued batch intake, configure the worker's `GEMINI_API_KEYS` with keys from separate quota projects. On a quota response, the worker cools down the affected key for five minutes and tries another available key in the same job, subject to the shared request spacing. If no key is available, the job waits before retrying. Keys belonging to the same Google project share quota and do not provide independent capacity.

After a signed-in user clicks Identify card, the Add Card request sends the front image to Google's Gemini API. Gemini returns a direct card identification and structured card details. The identification endpoint does not save the image or reading. The user reviews the filled form and clicks Add to Vault to save card details and photos.

## Oracle origin hostname

Cloudflare Workers cannot make outbound subrequests to IP-literal URLs. The production Oracle origin is `https://217-142-238-24.sslip.io`, which `sslip.io` resolves to the VM at `217.142.238.24`. The site's shared `dcr-vault.pages.dev` hostname is not a DNS zone we control, so it cannot be pointed at the Oracle VM. `sslip.io` is an external DNS dependency for saved-card image storage.

The Oracle VM has a Let's Encrypt certificate for `217-142-238-24.sslip.io`, and Nginx serves the hostname over HTTPS while keeping both services bound to loopback. GitHub Actions uses the repository variable `ORCL_SERVICE_ORIGIN=https://217-142-238-24.sslip.io` for saved-card media requests. The workflow rejects IP literals and invalid HTTPS origins, and skips production deployment if this variable or other required configuration is missing. The Add Card identification endpoint no longer calls `/ocr/v1/identify`.

The hostname configuration was deployed successfully on 2026-11-20 in [GitHub Actions run 44743693723](https://github.com/ballaaaa6/dcr-vault/actions/runs/44743693723). To migrate image storage to a domain you own later, issue a certificate for its hostname, update `ORCL_SERVICE_ORIGIN`, and deploy again.

## Gemini card reading

- Add Card sends an authenticated, 10 MB-bounded front image from `/api/cards/identify` to Google's `gemini-3.5-flash-lite` API for every reading. The Pages Function supplies a structured JSON schema and an `x-goog-api-key` header sourced from the `GEMINI_API_KEYS` Pages secret (or the legacy `GEMINI_API_KEY` secret). Gemini returns the direct identification and structured card details. If a required field is missing or invalid after normalization, the server sends the image and first reading to Gemini once more for the missing fields; valid first-pass values are preserved and the partial reading survives a failed second request. The browser fills its values directly without a catalog lookup. API keys are never returned to the browser.
- The reading keeps collector number separate from Pokédex number and level, uses release year rather than copyright year, and separates finish from rarity. The user reviews and can edit the filled details before saving. Identification logs retain structured card details and application status for seven days. Label printing requires the recorded year, card type, supported source language, rarity and other required fields.
- The photo and reading are transient in the identification path. Google handles the image for model inference; the identification API does not call the OCR service. No card is saved until Add to Vault is clicked.
- A 429 response means the model/project quota was reached; the server does not try another key for this response. Invalid-key responses may advance to the next configured key. Other missing/invalid settings and upstream failures are logged with privacy-safe request references. Network and upstream failures can advance to another configured key under the existing failover policy.
- For local Pages Function development, place newline-separated `GEMINI_API_KEYS` (or the legacy `GEMINI_API_KEY`) in the ignored `.dev.vars` file and run Wrangler Pages with the configured D1 binding, for example `npx wrangler pages dev dist --d1 DB=<database-id>`. `npm run dev` alone serves only the Vite front end and does not provide the analysis API.

The workflow generates a temporary `wrangler.toml` from `wrangler.template.toml`. The generated file is ignored by Git; do not commit account-specific IDs or credentials.

## Automatic deployments

- Pushes to `main` trigger build, D1 migration, intake worker deployment, then Cloudflare Pages deployment.
- Workflow dispatch remains available in GitHub Actions.
- If required OAuth, D1, Oracle, or intake settings are missing, CI fails and does not deploy Pages.
- The Pages deployment token expires on 2027-11-19. Rotate it before that date and update `CLOUDFLARE_API_TOKEN`.

## Data and local development

- Pages Functions and D1 are required for Google sign-in and private card storage; `npm run dev` alone serves only the Vite front end.
- Once D1 is configured, use Wrangler Pages local development with the D1 binding, for example `npx wrangler pages dev dist --d1 DB=<database-id>`.
- `ORCL_MEDIA_ORIGIN` points to the hostname-backed HTTPS reverse proxy on the Oracle VM for saved card photos. Keep the Oracle services loopback-only; Add Card identification uses Gemini directly.
- The legacy `dcr-cards-v1` browser data is offered for an explicit import after sign-in. Import does not delete the local copy, and images are excluded.
- Do not commit `.env`, `.dev.vars`, credentials, `node_modules`, `dist`, card scans, or private collection exports.

## References

- D1 schema and ownership rules: [DATA-MODEL.md](DATA-MODEL.md)
- Project runtime and auth flow: [ARCHITECTURE.md](ARCHITECTURE.md)

## Global certificate migration

Before applying migration 0007, check for conflicts with `SELECT cert_number, COUNT(*) AS count FROM cards GROUP BY cert_number HAVING COUNT(*) > 1;`. Resolve conflicting records with their owners before deployment. The migration refuses to apply while duplicates remain; it does not renumber or delete records.

## Gemini usage administration

Gemini usage and vault code administration are restricted to the verified owner account in the Pages Functions. Usage starts when this version is deployed; attempt logs contain a one-way key identifier and token counts, never key values or card images. Dates are UTC. The D1 rotation counter selects the next key atomically for every attempt; retry and failover attempts are logged separately. Each request makes at most one attempt per configured key count, although concurrent requests can interleave. Quota errors remain terminal. Changing key order changes slot labels, while the key identifier keeps historical identities distinct. Keep D1 available for rotation; requests fail closed if the counter cannot be updated.
