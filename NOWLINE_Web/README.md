# NOWLINE — Original-theme MySQL edition

React/Vite frontend + a minimal Node.js/Express REST API + MySQL 8. Separate from the NOWLINE Java CLI. Restores the original FEE login, logo, header/footer, animated home hero, About page layout, CSS and photographic assets (illustrative, not evidence of live events). No Firebase, fake crisis events, hardcoded donation counters, or invented field-reporting claims.

## Already installed the previous MySQL edition?

This is the full final archive, not a patch. Stop the old server. Extract to a new folder (retain your old folder as backup). Open the extracted NOWLINE_Web, run `npm install`, copy `.env.example` to `.env` (or copy your existing `.env` locally, without sharing it), then `npm run dev`. The existing nowline_web database has the identical schema, so do not rerun SQL unless setting up a fresh database. No migration is needed. The Java CLI is separate. The dependency ranges include the previous security updates; run `npm audit` and `npm run build` to verify the actual installed versions.

## Windows / VS Code setup (fresh installation)

1. Install Node.js 22.9+ (22 LTS or later), npm, and MySQL Server 8 / Workbench. Keep the MySQL service running.
2. In Workbench open `sql/nowline_web.sql` and execute the whole script once. It creates **nowline_web**; it never alters **nowline_db** used by the Java CLI.
3. Extract the ZIP, open `NOWLINE_Web` in VS Code, and open PowerShell in that folder.

```powershell
node -v
npm -v
npm install
Copy-Item .env.example .env
```

4. Open `.env`. Fill `DB_PASSWORD` and `NEWS_API_KEY` (same existing NewsAPI key as CLI). If left blank/omitted, `NOWLINE_DB_PASSWORD` and `NEWS_API_KEY` inherited from Windows environment are supported; note that Node's env-file handling preserves existing process environment variables. `DB_USER` defaults to root for local coursework. For deployment use a dedicated least-privilege account. Never commit `.env`.
5. Run:

```powershell
npm run dev
```

Both servers launch; open http://localhost:5173. API is at http://localhost:3001/api/health. Ctrl+C stops both. If needed, use two terminals: `npm run server` and `npm run client`. If changing API port, change the Vite proxy too.

For an actual production bundle: `npm run build`, then `npm start` serves `dist` and API together on port 3001. A NewsAPI developer key is not licensed for production. See go-live limitations below.

## Cashfree (sandbox only)

Get your own sandbox App ID and Secret Key from https://merchant.cashfree.com/ (test environment) and put them into `.env` as `CASHFREE_APP_ID` and `CASHFREE_SECRET_KEY`. Never share the secret. Cashfree DevStudio offers sample credentials for trying its own API examples: https://www.cashfree.com/devstudio/preview/pg/web/popupCheckout. Access to your own sandbox credentials and account features is subject to Cashfree onboarding. No PAN or phone is collected by NOWLINE; the backend uses the documented sandbox example customer phone. If Cashfree requires domain whitelisting, follow its sandbox requirements. Restart the server after configuring keys.

Register/login, open Donate, select an amount, then Continue with Cashfree. The backend creates an order with a unique merchant order ID and INR amount, returns the payment session ID and opens Cashfree's hosted popup checkout. Use only Cashfree's official sandbox payment methods. The server verifies the order is PAID and a matching SUCCESS payment has the same INR amount and order ID before marking the donation paid. No client callback is trusted as proof. Use Donation History > Check to reconcile pending orders after a closed checkout or network interruption. Old pending payments from the previous provider cannot be verified through Cashfree; completed old records remain intact. No data migration is required.

**QR types:** The homepage/donation page share QR opens the website; it never transfers money. For a phone demo, set `PUBLIC_SITE_URL` to a reachable HTTPS or LAN URL, not localhost. Cashfree's hosted checkout may offer UPI QR depending on the sandbox account and enabled payment methods. A separate direct payment QR API is not enabled because it requires merchant-side S2S approval. No fake QR or fake payment result is generated.

**Live payments are disabled in code.** This project is a coursework sandbox only. Actual public fundraising would require approved merchant onboarding, verified relief partners, compliant settlement, signed webhooks, refund reconciliation, HTTPS and a security review. No automatic transfer to a charity is implemented. Test payment totals represent simulated funds, not beneficiary distribution.

Official references: https://www.cashfree.com/docs/payments/online/web/redirect and https://www.cashfree.com/docs/api-reference/payments/latest/payments/get-payments-for-an-order.

## Application map

- `/` and `/login` — restored original login page (signed-in visitors to `/` go to `/home`).
- `/home` — original interactive NOWLINE hero, actual NewsAPI ticker, category carousels, latest headlines, saved news links and donation QR.
- `/news` — eleven news categories, debounced search, sorting, client pagination of fetched articles, bookmark/favourite toggles.
- `/news/:id` — source-linked briefing and related video search/results.
- `/live` — real NewsAPI-derived conflict/disaster/climate feed, USGS/NASA natural-event map, per-topic source status, counts, reload, browser audio briefing, topic choice, article actions. Signed-in actions persist in MySQL; anonymous clicks are not tracked.
- `/about` — project purpose and transparent limits.
- `/login` — controlled registration/login form, confirmation/password visibility, session cookie.
- `/donate` — test checkout, conditional UPI QR inside checkout, contribution history link, DB-derived totals.
- `/account/saved`, `/account/donations`, `/account/activity`, `/account/settings` — protected nested routes; per-user data.
- `/privacy`, `/terms`, `/cookies`, `/support` — consistent themed footer destinations.
- Unknown paths — 404.

## Database and architecture

Browser React → relative `/api` fetch → Express route → parameterized mysql2 SQL → MySQL. NewsAPI and Cashfree calls happen on server; keys stay server-side. Passwords are salted scrypt hashes; opaque session tokens stored as SHA-256 hashes, cookie HTTP-only/SameSite=Lax. In HTTPS mode cookie Secure is enabled. No Firebase OAuth migration: register new web users; CLI accounts and Firebase credentials are not copied. The original Google/Apple buttons and password-reset links retain their appearance but explain that these services are not configured. Email/password login and registration use MySQL. Remember me controls whether the browser cookie persists after closing the browser.

Eight tables in one separate web schema:

| Table | Role |
|---|---|
| users | Registration, unique email, hashed password |
| sessions | Login sessions and expiry |
| articles | API news cache, unique URL |
| article_topics | Many-to-many article/topic mapping |
| bookmarks | User's read-later stories |
| favorites | User's liked stories |
| donations | Amount, payment method/mode/status, unique provider IDs, optional article context |
| coverage_actions | Signed-in live coverage interactions and timestamps |

Foreign keys link users/articles to dependent records. Composite keys stop duplicate bookmarks/favourites and topic mappings. News save uses a transaction (rollback if a related insert fails). SQL includes DDL, DML, DQL, joins, aggregates, constraints and indexing. No trigger or stored procedure required. The schema comments include read-only report examples for viva.

## News behavior

NewsAPI `/everything`, English, sorted by publication time. Searches use the requested keyword. Live Coverage is a source-linked feed, not a sensor feed or emergency dispatch. The same API may delay content up to 24h on developer plan; displayed publication dates and cached state make that explicit. A 15-minute server memory cache reduces repeated requests; MySQL fallback retains previously fetched content on failure. Reload uses recent cache within the TTL, so it is not guaranteed to call the provider each click. No invented live content is used if API is unavailable. External images and links may be unavailable; local illustrative assets are used for image fallback. Source reporting may itself be wrong or incomplete.

## Disaster map

The map uses USGS M2.5+ earthquakes in the past seven days and the latest valid point geometry of open NASA EONET natural events. NASA polygon-only events are not plotted. The map shows coordinates, observation dates and source links; category filters, marker selection, map refresh, source clicks and related-news search are logged to the existing `coverage_actions` table for signed-in users. NewsAPI reporting and hazard locations are independent; the map does not fabricate links between individual reports and events. Related-news search uses the selected event title. The map uses a local public-domain Natural Earth low-resolution world outline, without a map token. Feed failures show explicit unavailable status; no sample incidents are displayed. Successful feed responses are cached for five minutes. It is not an emergency-alert system.

Sources: https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php and https://eonet.gsfc.nasa.gov/docs/v3.

## Original-theme notes

The original archive referenced `/city-skyline.jpg` but did not include that asset. The original login form and original CSS files are retained. The final edition supplies a darkened background from your original crowd photograph behind login and a world image behind the animated home hero, with additions confined to Feature.css. The About page keeps its sections, photos and layout; unsupported claims about verified feeds and direct aid routing are adjusted. The old fake newsletter success message is not included because no subscription service was configured. Footer layout, logo and links are retained; footer destination pages use the same dark red theme.

## Verification

`npm test` runs Node's built-in unit tests; see TESTING.md for the current results. `npm run test:ui` runs three React Testing Library/Vitest tests once dependencies install. `npm run build` checks Vite bundling. See TESTING.md for exact limitations and manual checks.

## Final changes: video, profile and coverage

Each NewsAPI article includes Read source and Watch links. The latter opens its story page at the video section. The headline and publisher are used for a real YouTube search link, even without additional credentials. For direct video result cards, enable YouTube Data API v3 in Google Cloud, create a restricted API key, set `YOUTUBE_API_KEY` in `.env`, and restart the server. Search results are related, not guaranteed exact video matches. NewsAPI itself does not provide video URLs. Video requests are on demand and cached for one hour per article; quotas and API errors fall back to the search link. No videos are invented.

The shared navigation adds Donate and a circular profile menu with Sign Out inside the profile menu. Settings updates the user's display name in the existing users table. Bookmarks and Favourites link to their corresponding saved-news tabs. The coverage feed collapses near-identical headlines and shows six distinct stories per page; it retains source labels and the independent natural event map. Footer legal and support pages open within the application; original social icons lead to public social-platform sites, not verified NOWLINE social accounts.

External reference: https://developers.google.com/youtube/data/reference/rest/v3/search/list
