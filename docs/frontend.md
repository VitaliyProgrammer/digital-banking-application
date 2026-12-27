# 🖥️ Front end

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![tests](https://img.shields.io/badge/tests-235%20passing-success)

> **In one sentence:** the bank decides and the browser shows; the client can safely repeat a payment after a lost connection, sees only their own data, and is told what happened.

← [Back to README](../README.md) · to run it: [`frontend/README.md`](../frontend/README.md)

---

## 🚀 Run it

> Requirements: **Node.js 24** and the bank running on port 8080 ([how to start it](../README.md#-quick-start)).

```bash
cd frontend
npm install     # once: downloads the libraries
npm run dev     # the client with hot reload: http://localhost:5173/app/
```

Vite forwards every API call to the bank on `http://localhost:8080`, so nothing has to be configured.

| Command | What it does |
|---|---|
| `npm run build` | type check and a production build into the bank itself, which then serves it at <http://localhost:8080/app/> |
| `npm test` | all tests; need neither Docker nor a running bank |
| `npm run lint` · `npm run typecheck` · `npm run format:check` | the other checks of CI |

Only want to look at it? [The demo in Docker](../README.md#-try-it-on-your-computer) needs no Node.js at all.

## 🧭 The way of a request

```mermaid
flowchart LR
    P[Page] --> Q[TanStack Query<br/>cache · 30 s fresh]
    P --> F[Form<br/>React Hook Form + Zod]
    F --> M[Payment mutation<br/>Idempotency-Key]
    Q --> H[http.ts<br/>token · language · errors]
    M --> H
    H --> B[(The bank)]
    M -. after a payment .-> Q
```

| Folder | What is in it |
|---|---|
| `app/` | the shell, the menu, the routes |
| `features/<name>/` | one part of the bank: `api` → `model` → `ui` → `pages`, like the domains of the back end |
| `shared/` | the HTTP client, money, dates, translations, design tokens, basic components; knows nothing about the features |

## 🧠 Decisions

| Decision | Why |
|---|---|
| 🔹 **Served by the bank itself**, under `/app` | one origin: no CORS, one image to deploy, the client and the API always have the same version |
| 🔹 **No global store** (Redux and the like) | almost all state belongs to the bank. TanStack Query caches it; what is left is a form or an open panel, and `useState` is enough |
| 🔹 **After a payment the data is asked again**, not corrected by hand | a balance guessed in the browser may differ from the ledger; in a bank a slower true number beats a quick wrong one |
| 🔹 **A refused request (4xx) is not repeated by itself** | it will be refused again; only network and server failures of reading are retried |
| 🔹 **Two checks of every form** | Zod answers at once, the bank decides; its errors come translated and stand under the fields they belong to |
| 🔹 **Translations are typed** | a key missing in English fails the build instead of showing up on the screen |

## 💸 Money

| Danger | What stops it |
|---|---|
| "Pay" pressed again after the connection dropped | [`useIdempotencyKey`](../frontend/src/shared/lib/useIdempotencyKey.ts): the same request carries the same key, so the bank pays once. A changed sum or recipient gets a new key |
| `0.1 + 0.2 = 0.30000000000000004` | the browser never calculates a balance; the few sums it shows are added in whole kopiykas |
| "1 500,50" copied from a statement | [`parseAmountInput`](../frontend/src/shared/lib/amountInput.ts) accepts spaces, a comma or a dot, and at most two digits after it |
| The fee is a surprise | it is asked from the bank and shown before the payment is confirmed |

### Balances that count to the new amount

[`AnimatedMoney`](../frontend/src/shared/ui/AnimatedMoney/AnimatedMoney.tsx) shows a changed balance by counting to it for 0.6 seconds.

- **It never invents a result:** it ends exactly at the amount from the bank and shows whole kopiykas on the way.
- **It remembers what was seen:** after a transfer the balance is on another screen, so it counts when the client comes back.
- **It knows when to stay still:** receipts, fees and history never move, and with reduced motion in the system the amount changes at once.

## 🔐 The session

```mermaid
sequenceDiagram
    participant A as Three requests
    participant H as http.ts
    participant B as Bank
    A->>H: accounts · cards · notifications
    H->>B: with an expired token
    B-->>H: 401, three times
    H->>B: one refresh, all three wait for it
    B-->>H: a new pair of tokens
    H->>B: the three requests again
    B-->>A: the data; the client noticed nothing
```

| Decision | Why |
|---|---|
| 🔹 **Only one refresh at a time** | the bank rotates refresh tokens: a second refresh with the same token looks like theft and ends every session |
| 🔹 **The access token lives only in memory** | a script injected into the page does not find it in the storage |
| 🔹 **The refresh token is in `sessionStorage`** | the page can be reloaded, and closing the tab logs out, as banks do |
| 🔹 **Logout empties the cache** | the next person at this computer sees nothing of the previous one |
| 🔹 **`RequireRole` separates clients and employees** | only for convenience: the bank checks the role of every request |

## 🎨 The look

| Decision | Why |
|---|---|
| 🔹 **Design tokens** in [`tokens.css`](../frontend/src/shared/styles/tokens.css): colours, sizes, radii, shadows | a theme only gives the same tokens other values: six themes, not six stylesheets |
| 🔹 **CSS modules**, no component library | the design is the bank's own; a library would be fought against on every screen |
| 🔹 **The theme is set before the first paint** | no white flash for a client with the dark theme |
| 🔹 **Labels, roles, live messages, reduced motion** | a screen reader hears the result of a payment; the tests find elements the same way |

## 🧪 What the tests prove

235 tests open whole pages against a fake bank and look for things by their label or role, as a client does.

| Danger | Test |
|---|---|
| The answer is lost and the client pays again | [`AccountsPage`](../frontend/src/features/accounts/pages/AccountsPage.test.tsx): *tops up once even when the answer is lost and the client presses the button again* |
| Several requests expire together | [`http`](../frontend/src/shared/api/http.test.ts): *refreshes only once when several calls expire at the same moment* |
| Money is exchanged at a price nobody agreed to | [`ExchangePage`](../frontend/src/features/exchange/pages/ExchangePage.test.tsx): *shows the bank's price first and exchanges only after the client agrees* |
| A client opens the support desk | [`StaffSupportPage`](../frontend/src/features/support/pages/StaffSupportPage.test.tsx): *cannot open the support desk* |

CI also runs the type check, ESLint and Prettier on every pull request.

## ⚖️ Known limits

| Limit | What would change it |
|---|---|
| The refresh token can be read by a script on the page | an `HttpOnly` cookie, together with protection against CSRF |
| All pages arrive in one file (~250 KB compressed); only the PDF viewer is loaded on demand | loading each page when it is opened |
| Some features use each other in a circle (accounts, cards, payments); on the back end ArchUnit forbids that | moving what they share down, and a lint rule that keeps it so |
| No test goes through a real browser and a real bank together | Playwright against the demo in Docker |
