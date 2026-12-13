# Two evaluations — code map

## Front End Engineering-II
| Course topic | Actual implementation |
|---|---|
| HTML5, accessibility | Header/nav/main/footer, article, form labels, focus styles, alt text |
| CSS box model, Flexbox/Grid, responsive layouts | original `App.css`/`styles.css` plus scoped `Feature.css`, responsive article and map grids |
| JavaScript, arrays, objects, loops | Feed filtering/sorting, mapping articles, selected amount, server normalization |
| ES6 and modules | imports/exports, destructuring, spread, arrow functions, promises and async/await |
| Fetch, JSON, events | `src/api.js`, controlled fields, server JSON responses |
| JSX, components, props/state | `components.jsx`, `App.jsx`, feature pages |
| useState, useEffect, useRef | forms, lifecycle, clock, timers, audio, checkout |
| useMemo, useCallback | sorting, feed counts, auth context stable actions |
| Reusable components / custom hooks | ArticleCard, ArticleGrid, PageHead, useRemote, useDebounce |
| Routing | BrowserRouter, nested account routes, dynamic article ID, protected routes, 404 |
| Context API | AppProvider, authentication, saved items, notifications |
| Form validation | login/register, confirmation, amount client/server checks |
| Tabs, toast, dropdown/select | categories, account tabs, settings/sort, notification toast |
| API consumption, retry, loading, error | useRemote, debounce, API/cache badges, pagination |
| CRUD | users create/read, saved articles insert/delete, payment status update |
| Optimization | lazy loaded news, donation and account pages, lazy images, memoized sorting, API TTL |
| Testing | Node tests executed; RTL/Vitest tests included but not executed here |
| Build/deployment | Vite build scripts, server config, .env.example; deployment not performed |

Not included intentionally: Redux/Zustand (Context enough), infinite scroll (pagination used), Firebase/OAuth, fake realtime dispatches. Browser storage for auth replaced by safer server sessions. Modal is Cashfree hosted checkout, not a custom simulated payment modal. No claim that every lecture topic is implemented.

Additional feature: the natural-event map converts source coordinates into SVG positions, uses React state for selection/filtering, and persists signed-in map clicks through the existing coverage-actions REST endpoint. The original login UI is maintained, using a MySQL-backed session instead of Firebase. Google/Apple and password-reset services are not configured.

## DBMS
| Concept | Where / explanation |
|---|---|
| Schema, entities, relationships | sql/nowline_web.sql |
| Keys, domains, constraints | PK/FK, composite key, NOT NULL, UNIQUE, CHECK, ENUM |
| DDL | CREATE DATABASE / TABLE; no DROP required |
| DML | INSERT, UPDATE, DELETE in auth, saved items, payments, news |
| DQL | SELECT, WHERE, ORDER BY, JOIN |
| Aggregate, GROUP BY | donation totals grouped by test/live; SQL example GROUP BY/HAVING |
| Subquery | read-only viva query in SQL comments; not needed in application |
| Normalization | Separate users, articles, many-to-many linking tables to avoid repeated data; not a formal BCNF proof |
| Indexes | Unique URL/email, PK indexes, topic index |
| Transactions / ACID | news.js: articles and article_topics commit or rollback together |
| Concurrency | unique constraints, conditional update of pending donation; no explicit locking/deadlock simulator |

Not used: stored procedures, triggers, cursors, views, SQL functions authored by us, custom recovery engine. MySQL handles transaction isolation and durability, not implemented in JavaScript. Built-in aggregate functions are used. Avoid claiming all DBMS topics are covered.

## ER relationships

```mermaid
erDiagram
 USERS ||--o{ SESSIONS : owns
 USERS ||--o{ BOOKMARKS : saves
 USERS ||--o{ FAVORITES : likes
 USERS ||--o{ DONATIONS : creates
 USERS ||--o{ COVERAGE_ACTIONS : performs
 ARTICLES ||--o{ BOOKMARKS : saved_as
 ARTICLES ||--o{ FAVORITES : liked_as
 ARTICLES ||--o{ ARTICLE_TOPICS : classified_as
 ARTICLES o|--o{ DONATIONS : provides_context
 ARTICLES o|--o{ COVERAGE_ACTIONS : references
```

## Short viva answers
- Why Node? A browser cannot safely connect directly to MySQL. Express is the small REST bridge; React stays frontend only.
- Why Firebase removed? MySQL now stores account/session data and relational user interactions, allowing DBMS evaluation.
- Where do news come from? Server calls NewsAPI, normalizes JSON, and caches articles with unique URL. Failed requests use DB fallback with a label.
- Are the live updates exact real time? No. They are latest available published news, subject to API plan delays.
- Why two QR codes? One opens the donation page; the payment QR, if offered, is inside Cashfree hosted checkout.
- How do you know payment succeeded? Server queries Cashfree directly, checks PAID order and SUCCESS payment with exact amount/currency/order; browser callbacks are not trusted.
- What is a bookmark? Read later; favourite is a liked story. They have separate mapping tables.
- What is Context? Shared user, saved lists and notification state without prop drilling.
- What is a controlled component? Input value comes from state; onChange updates state.
- What is a protected route? An account page checks session before rendering; backend also checks ownership on each protected request.
- What is a transaction? A group of operations committed together, rolled back if one fails.
- How do we prevent duplicate article records? UNIQUE URL and parameterized upsert.
