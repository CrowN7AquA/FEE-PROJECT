# Verification report

## Actually executed in packaging environment
- Node v22.16.0; `npm test`: 21 passed, 0 failed (including five new Cashfree API/database mock tests and a payment-matching test).
- `node --check`: server and script files passed. TypeScript transpilation: 15 frontend JS/JSX files passed.
- The supplied dependencies were Windows-specific (esbuild/Rollup); no full Linux Vite build was performed. Reinstall dependencies on your PC and run `npm run build`. Live MySQL, actual Cashfree credentials, hosted checkout and QR remain unverified in this environment. No claim of production readiness.

## On your PC — manual evaluation checklist
1. MySQL schema runs; `/api/health` returns connected; ensure Java CLI schema unchanged.
2. `npm install`, `npm run build`, `npm test`, `npm run test:ui`.
3. Register user A, invalid input and duplicate email; login wrong/right password; logout/restart; protected routes.
4. Open homepage, latest news, all categories and search; check sorting/pagination, empty results and source links. Turn off API after first retrieval (restart server to clear memory); confirm cached label and no invented data.
5. Bookmark/favourite same article independently; remove and refresh; user B must not see A's saves.
6. Live coverage: load USGS/NASA map; check source timestamps, filtering, marker selection, source click, related-news search, and coverage activity. Also test news filter, article details, source, audio, priority choice, reload, save and relief click; inspect coverage activity and DB rows. Check desktop/mobile viewport and keyboard focus.
7. Test checkout with Cashfree test credentials, verify correct donation status and totals; wrong order/status/amount must not become paid. Close checkout and check pending status from account. Repeat check must not create another paid record. Use UPI QR inside hosted checkout if available; test status and failure handling.
8. Check all footer pages and unknown URL. Scan donation page QR from phone only if site reachable.
9. Inspect SQL results with queries below (do not expose password hashes in demos).

```sql
USE nowline_web;
SHOW TABLES;
SELECT user_id,name,email,created_at FROM users;
SELECT article_id,title,source,published_at FROM articles ORDER BY article_id DESC LIMIT 10;
SELECT * FROM bookmarks;
SELECT * FROM favorites;
SELECT donation_id,user_id,amount_paise,mode,method,status FROM donations;
SELECT * FROM coverage_actions ORDER BY action_id DESC LIMIT 20;
```

Test-mode payments are not real donations. Public deployment requires further work (see README).

Final additions to manual checks: click Donate from each header; open profile/settings and change name; open both saved-news shortcuts; use Read source and Watch; configure optional YouTube API key and verify returned videos; use coverage pagination. Confirm the original login form and original logo animation in browser. Payment QR needs eligible merchant and credentials, no live capture was performed.
