# NOWLINE — authentication and UI upgrade

This update is based on the exact uploaded `FEE project demo(2).zip`. The original project remains intact. Only the requested authentication, account deletion, sign-out confirmation and focus/locked-email styling have been changed. No deployment changes were made.

## 1. Apply the update to your existing project (recommended)

1. Back up your `NOWLINE_Web` folder and MySQL `nowline_web` database. Do not delete your existing `.env` or `.git`.
2. Extract the **changed-files ZIP** into the parent `FEE project demo` folder, allowing replacement of the listed files inside `NOWLINE_Web`. It includes new files and the complete replacement files, not snippets.
3. Stop the running server (Ctrl+C). Open MySQL Workbench, open `NOWLINE_Web/sql/auth_upgrade.sql`, and run the entire script against your local `nowline_web` database. This migration adds three authentication tables (11 tables total) and makes the donation user foreign key `ON DELETE SET NULL`. Existing users, sessions, articles, bookmarks, favourites, activities and donations are not removed. The migration is intended to be rerunnable; verify it completes before starting the server. For a fresh database run the original `sql/nowline_web.sql` first, then `sql/auth_upgrade.sql`.
4. Open your existing `.env` and append the new keys shown at the end of `.env.example`. Do not replace your real existing keys. No new npm dependencies or changes to package.json/package-lock.json are needed. Do not commit `.env`.
5. Run `npm test`, `npm run test:ui`, `npm run build`, then `npm run dev`. For production-mode local testing use `npm start` and `http://localhost:3001` instead.

The full-source ZIP is an alternative if you want a separate clean folder. It intentionally excludes private `.env`, Git metadata, installed `node_modules`, and stale generated `dist`. Copy your existing `.env` privately, run `npm ci` on your PC, and rebuild. Do not delete or overwrite your Git repository metadata. All other original source/assets and docs are included unchanged. The older README/VIVA documentation describes the previous authentication implementation; this guide supersedes its authentication sections only.

## 2. Google sign-in

Create a Google OAuth **Web application** client in Google Cloud Console (Google Auth Platform). Configure consent and test users if the app remains in testing mode. Add the exact Authorized redirect URI corresponding to the site you use:

- Development: `http://localhost:5173/api/auth/oauth/google/callback`
- Local production: `http://localhost:3001/api/auth/oauth/google/callback`
- Later Vercel deployment: `https://YOUR-APP.vercel.app/api/auth/oauth/google/callback`

Set these in your private `.env`:

```dotenv
PUBLIC_SITE_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your-web-client-id
GOOGLE_CLIENT_SECRET=your-web-client-secret
```

Use the correct `PUBLIC_SITE_URL` for the actual site. Restart Node after edits. The provider flow uses a server-side authorization-code exchange, state bound to the browser, PKCE for Google, nonce and signed ID-token validation. Accounts are identified by provider subject, not a client-supplied email. A verified provider email is required for a new account. **If a password account already exists with the same email, sign in with its original method; automatic account linking is deliberately not performed** to avoid unauthorized account merging. Test Google with a separate verified Google address initially.

Official guide: https://developers.google.com/identity/openid-connect/openid-connect

## 3. Apple sign-in

Requires an Apple Developer setup, an enabled App ID, a Services ID for the website, a registered/verified domain and HTTPS return URL. It will report not configured on localhost. Configure the Services ID's Return URL as:

`https://YOUR-APP.vercel.app/api/auth/oauth/apple/callback`

Set `PUBLIC_SITE_URL` to that HTTPS origin and add:

```dotenv
APPLE_CLIENT_ID=your-services-id
APPLE_CLIENT_SECRET=your-signed-ES256-client-secret-JWT
```

Generate the client-secret JWT using your Apple Sign in with Apple key (team ID as issuer, Services ID as subject, `https://appleid.apple.com` as audience, key ID in header, and Apple-allowed expiration). Renew it before expiry. Do not put the private key or client secret in Git. The callback accepts Apple's form POST, validates the one-time browser-bound state, signed identity token and nonce. Account deletion through Apple attempts token revocation before deleting the account. No Apple credentials or real Apple callback were available for verification here.

Official guides:
https://developer.apple.com/documentation/signinwithapple/configuring-your-webpage-for-sign-in-with-apple
https://developer.apple.com/documentation/signinwithapplerestapi
https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple

## 4. Real email verification and password reset

This implementation uses Resend's HTTPS email API, without a new npm dependency. Create a Resend API key and configure a verified sending domain and sender address. A test sender may only permit delivery to your own address; to send to arbitrary users, use a verified sending domain. Configure:

```dotenv
RESEND_API_KEY=your-server-side-resend-key
AUTH_EMAIL_FROM=NOWLINE <accounts@your-verified-domain.example>
PUBLIC_SITE_URL=http://localhost:5173
```

Use an HTTPS deployed origin if recipients need to open the link from another machine. For local testing, open the email link on the same laptop with the website running at the configured URL. Disable email link rewriting/tracking if it breaks the token fragment. Never post tokens or API keys in Git or chat.

Registration creates a pending account and sends an email link; password login is blocked until that new account verifies its address. If sending fails, use **Resend verification email**. The reset email link is one-time, expires after 30 minutes and revokes existing sessions after a successful password change. Verification links expire after 24 hours. Raw tokens are not stored in SQL; only SHA-256 digests are retained. The response for forgot-password/resend does not disclose whether a registered account exists.

Existing password accounts are preserved: they can still sign in using their existing passwords, including passwords created before the new strength requirements. They are not falsely marked as email-verified. A password reset via a successfully received link verifies that email. New registrations and reset passwords require 8–128 characters, uppercase, lowercase, a digit, and a special character. The rule is shared by the frontend and backend.

**Until the mail provider is configured, new password registrations and email actions report that the service is not configured. Existing account login continues after the migration.** Google/Apple account creation depends on its own configured provider. This is intentional: no fake verification or fake email delivery.

Official guide: https://resend.com/docs/api-reference/emails/send-email

## 5. Account settings and deletion

- Profile email is plain, selectable text with a lock, not a focusable/editable input. Name editing still uses the original endpoint.
- Login distinguishes unregistered email, incorrect password and pending verification. The existing per-IP in-memory limiter is applied to auth requests. For public multi-instance hosting, use a durable rate limiter and review the account-enumeration tradeoff of specific login errors.
- Sign out from settings or header now asks for confirmation; Cancel keeps the current session.
- The account deletion dialog requires typing exactly `DELETE` and the current password, verified server-side. Google/Apple accounts use a new provider authorization and matching identity instead of a local password. Provider authorization may reuse an existing provider session; it does not guarantee a fresh password prompt.
- Actual account deletion cascades sessions, saved articles, coverage actions, auth tokens and identity records. The donation user foreign key becomes NULL, retaining payment amounts/status/IDs and overall totals. These records are detached from the local user, not guaranteed anonymized at external payment providers. Pending donations cannot be reconciled by the deleted user's account; keep the account until pending payments have been checked. The payment gateway remains sandbox-only.
- Red focus indicators replace the previous orange outline; keyboard focus remains visible. All existing pages, news, hazards, videos and payments are retained.

## 6. Verification results and local checklist

Executed here on the edited source with the uploaded pure-JS dependencies:
- `npm test`: 27/27 passed (21 unchanged original tests + 6 auth tests).
- 32 JS/JSX files syntax-transpiled with TypeScript: zero errors.
- Independent React/jsdom smoke test: four new UI checks passed (checklist, sign-out buttons, local and social deletion confirmation gates).
- Vite build and Vitest command cannot execute here because the uploaded node_modules contains Windows-native Rollup/esbuild binaries; the Linux Rollup package is absent and npm registry DNS is unavailable. No claim that the updated Vite build or full Vitest suite has passed here.
- No running MySQL server or live auth provider credentials here. SQL migration, email delivery, OAuth callback, and real account deletion remain end-to-end checks for your PC.

On your PC after migration and provider configuration:
1. Sign in with an old account, confirm existing data, update display name, verify email cannot be edited.
2. Try unregistered email and incorrect password; verify different error messages. Try weak registration passwords.
3. Register a **new disposable test account** using an email you control. Verify sign-in is blocked before email confirmation. Confirm the email link, then sign in.
4. Request reset, open the email, set a strong password; old password fails, new password works. Attempt link reuse; it must fail.
5. Google/Apple with configured providers: test sign-in and cancellation, and existing-email collision. Apple requires HTTPS.
6. Sign out: Cancel must leave you signed in; Confirm ends session. Test both header and settings.
7. On a disposable account, test delete with wrong password, wrong confirmation text, Cancel, then valid confirmation. Confirm data for other users remains. If testing donation retention, make a sandbox donation, delete the disposable account, verify its donation's user_id is NULL and public totals remain.
8. Re-run the original news, map, video, payment and saved-article smoke checks and test/build commands before committing. Do not claim external provider tests passed until actually performed.
