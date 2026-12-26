# Taborovets Universal Bank — web client

React + TypeScript + Vite. Served by the bank itself under `/app`, so the client and the API share one origin.

## Run locally

```bash
# 1. The bank (from the repository root)
./mvnw spring-boot:run

# 2. The client, with hot reload: http://localhost:5173/app/
cd frontend
npm install
npm run dev
```

The dev server forwards every API call to `http://localhost:8080`.

## Scripts

| Command                | What it does                                                       |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run dev`          | Dev server with hot reload                                         |
| `npm run build`        | Type check + production build into `src/main/resources/static/app` |
| `npm test`             | Unit and component tests (Vitest + Testing Library)                |
| `npm run lint`         | ESLint                                                             |
| `npm run typecheck`    | TypeScript without emitting files                                  |
| `npm run format:check` | Prettier check (CI runs it)                                        |

## Layout

```
src/
├── app/            the application shell and routes
├── features/       one folder per part of the bank (accounts, payments, support, …): api, model, pages, ui
├── shared/
│   ├── api/        HTTP client, tokens, API errors
│   ├── i18n/       Ukrainian and English texts
│   ├── lib/        small helpers
│   ├── styles/     design tokens and global styles
│   └── ui/         reusable components
└── test/           test setup and the fake bank for tests
```

## How it works

| Question                                               | Answer                                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Where does the data live?                              | In the bank. TanStack Query keeps a copy and refreshes it after every payment              |
| Who counts the money?                                  | Only the bank. The client shows its amounts and never calculates a balance                 |
| What if "Pay" is pressed twice, or the answer is lost? | The retry carries the same `Idempotency-Key`, so the bank pays once                        |
| Who checks the forms?                                  | Zod in the browser for quick hints, and the bank again for real                            |
| Who may open the support desk?                         | `RequireRole` hides it from clients; the bank checks the role on every request             |
| Where are the texts?                                   | `shared/i18n/locales`: `uk.ts` is the source, and TypeScript fails if `en.ts` misses a key |

### Balances that count to the new amount

`AnimatedMoney` shows a balance that has changed by counting to it for 0.6 seconds:

- **It never invents a sum:** it ends exactly at the amount from the bank, and on the way shows whole kopiykas.
- **It remembers what was seen:** after a transfer the balance is on another screen, so it counts when the client comes back to it. Only in memory, until logout.
- **It knows when to stay still:** receipts, fees and history never move, and with reduced motion in the system the amount changes at once.

```tsx
<AnimatedMoney name={jar.id} amount={jar.balance} currency="UAH" />
```

## Themes and styles

All colours, sizes, radii and shadows come from `shared/styles/tokens.css`, which follows the approved mockup.
A theme (light, dark, sunrise, lavender, bronze, olive) only gives the same tokens other values.
Text that must sit exactly on a line uses the global `.text-trim` class.
