<div align="center">

# 🏦 Digital Banking Application

**A digital bank with its own web client — where every kopiyka is accounted for, under any load.**

⚠️ **An emulator, not a real bank:** a portfolio project, as close to a real internet bank as possible. The money, cards and accounts are not real; please do not enter real card numbers or a password you use elsewhere.

[![CI](https://github.com/VitaliyProgrammer/digital-banking-application/actions/workflows/ci.yml/badge.svg)](https://github.com/VitaliyProgrammer/digital-banking-application/actions/workflows/ci.yml)
![Java](https://img.shields.io/badge/Java-25-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-4.1-FF6600?logo=rabbitmq&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-8-DC382D?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)

![Tests](https://img.shields.io/badge/tests-560%20passing-success)
![Testcontainers](https://img.shields.io/badge/integration%20tests-Testcontainers-291A3D)
![ArchUnit](https://img.shields.io/badge/architecture%20rules-29%20ArchUnit-blueviolet)
![k6](https://img.shields.io/badge/load%20tested-k6-7D64FF?logo=k6&logoColor=white)
![Prometheus](https://img.shields.io/badge/metrics-Prometheus%20%2B%20Grafana-E6522C?logo=prometheus&logoColor=white)

</div>

---

## 📖 What it is

A digital bank in the spirit of Monobank, built as a **single Spring Boot application** with clear internal domains and a **React web client** that it serves itself. Clients open accounts in UAH, USD and EUR, get cards, top up, send money to each other by IBAN or card number, pay utilities and mobile, exchange currency, save in interest-bearing jars, earn cashback, and take a credit line with a 62-day interest-free period. Bank employees review credit applications, set exchange rates and answer support tickets, and every one of their actions is audited.

What makes it more than CRUD is **what happens when things go wrong**: two requests at the same instant, a client pressing "Pay" twice, a provider that never answers, a message broker that is down, 30 clients emptying the same account at once. Each of these has a mechanism, a test that proves it, and a page below explaining it.

## ✨ Features

| | Area | What a client or employee can do |
|---|---|---|
| 👤 | **Identity** | Register, log in, refresh and log out; roles CLIENT, SUPPORT, ADMIN |
| 💰 | **Accounts & ledger** | Accounts in 3 currencies, statements with the balance after every operation |
| 🔁 | **Payments** | Top-ups, transfers by IBAN, card-to-card transfers, all idempotent |
| 🧾 | **Bills** | Utilities, internet and mobile through external providers, asynchronous and safe against timeouts. Several services in one payment; the next one starts from the address and the personal account of the last |
| 💳 | **Cards** | Universal, virtual, payroll, student and sole proprietor's cards; PIN with a lock after 3 wrong attempts; a click on the card copies its number |
| 💱 | **Exchange** | Daily NBU rates, the bank's buy/sell rates, quotes that hold a price for 30 s |
| 📄 | **Receipts** | PDF receipts (downloaded or emailed) with a numbered stamp |
| 🫙 | **Savings** | Jars with daily interest accrual and a monthly payout. In the web client the jar is animated: its lid opens and notes and coins fly in on a deposit and out on a withdrawal, their number depending on the amount |
| 🎁 | **Cashback** | By bill category, with a monthly cap, paid monthly |
| 🏛️ | **Credit** | Automatic scoring with manual review of the grey zone; credit line, statements, minimum payment, interest and late fees |
| 🔔 | **Notifications** | In-app notifications for every event, email for the important ones |
| 🎧 | **Support** | Tickets as a chat: replies with a quote, "sent" and "seen" marks, a staff queue, "is it resolved?" with a yes/no answer, an archive; employees see a client's accounts only for their own ticket ([how it works](docs/support.md)) |
| 🕵️ | **Audit** | Append-only log of every staff action, searchable by admins |
| 🖥️ | **Web client** | Every section above on a phone and a computer, six colour themes, balances that count to the new amount after a payment |
| 🌐 | **Languages** | Ukrainian and English: the web client switches at once, the API answers errors in the language of `Accept-Language` |

**83 REST endpoints** (plus 2 of the built-in fake providers for the demo), documented with OpenAPI: <http://localhost:8080/swagger-ui.html>.

Every error is an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem with a stable `code` for programs and a
`detail` for people, in the client's language (English when the header is missing or names another language):

```http
POST /payments/transfers
Accept-Language: uk

HTTP/1.1 422
{"status": 422, "title": "Unprocessable Content", "code": "insufficient-funds", "detail": "Недостатньо коштів"}
```

## 🏗️ Architecture

```mermaid
flowchart LR
    client([📱 Client / 🧑‍💼 Staff]) -->|REST + JWT| api

    subgraph bank [🏦 Spring Boot application]
        direction TB
        api[REST controllers] --> services[Domain services]
        services --> ledger[[💰 Ledger<br/>double entry]]
        services --> outbox[(📤 Outbox)]
        relay[Outbox relay] --> outbox
        consumer[Notification consumer]
    end

    services --> pg[(🐘 PostgreSQL)]
    ledger --> pg
    services --> redis[(⚡ Redis<br/>attempt counters)]
    relay -->|confirmed publish| mq{{🐇 RabbitMQ}}
    mq --> consumer
    consumer --> pg
    consumer -.->|email| smtp[📧 SMTP]
    services -.->|HTTP| providers[🏢 Bill providers]
    services -.->|daily rates| nbu[🏛️ NBU API]

    prom[📈 Prometheus] -->|scrape :8081| bank
    grafana[📊 Grafana] --> prom
```

### 📁 Package by feature

The code is organised **by domain first**: everything about credit lives in `credit/`, everything about payments in `payment/`. Inside, every domain has the same layers, so finding a class is the same in every one of them:

```
io.github.vitaliyprogrammer.banking
├── account/          accounts, the double-entry ledger, IBANs
├── identity/         users, login, JWT and refresh tokens, roles
├── payment/          top-ups, transfers, card transfers, bill payments
│   └── service/impl/fee/      one fee policy per payment type
├── card/             cards, encrypted numbers, PINs
├── exchange/         NBU rates, the bank's rates, quotes
├── business/ · tax/  sole proprietors and their single tax
├── receipt/ · savings/ · cashback/
├── credit/           applications and scoring, the credit line, statements
├── notification/     the event consumer, in-app and email notifications
├── outbox/           the transactional outbox and its relay to RabbitMQ
├── support/ · audit/
└── common/           what every domain shares: configuration, error handling, security, retries, metrics

credit/                         (every domain looks like this; a layer it does not need is simply absent)
├── configuration/              @Configuration and @ConfigurationProperties
├── controller/                 REST endpoints
├── dto/request/  dto/response/ what goes over HTTP
├── entity/  entity/status/     JPA entities and their enums
├── event/                      messages this domain publishes
├── exception/                  its business errors
├── repository/                 Spring Data repositories: its own tables only
└── service/  service/impl/     interfaces, and their implementations
```

| Rule | Enforced by |
|---|---|
| Inside a domain: controller → service → repository, never backwards | [ArchUnit](src/test/java/io/github/vitaliyprogrammer/banking/ArchitectureTests.java) `layersDependOnlyDownwards` |
| A domain's tables are used only by that domain's services | one ownership rule per repository |
| Domains meet only at service interfaces and DTOs, never at each other's `service/impl` | `domainsDoNotReachIntoEachOthersImplementation` |
| Dependencies between domains go one way, with no cycles | `domainsDependOnEachOtherWithoutCycles` |

Every domain uses only domains on a **lower** level, never one on its own level or above:

| Level | Domains | Uses |
|---|---|---|
| 6 | 🔔 `notification` | the events of everyone below; nobody depends on it |
| 5 | 🏛️ `credit` · 🫙 `savings` · 🎁 `cashback` · 📄 `receipt` · 🏢 `tax` | payments, and what payments use |
| 4 | 🔁 `payment` | the ledger, cards, exchange quotes, the outbox |
| 3 | 💱 `exchange` · 🎧 `support` · 💼 `business` | the ledger, cards, identity, the audit log |
| 2 | 💳 `card` · 🕵️ `audit` | the ledger / identity |
| 1 | 💰 `account` · 👤 `identity` · 📤 `outbox` | only `common` |
| 0 | 🧰 `common` | no domain at all |

## 🚀 Quick start

> Requirements: **Docker**. For development from the IDE also **JDK 25**.

```bash
# 🐳 The whole bank in containers: app, PostgreSQL, Redis, RabbitMQ, Mailpit, Prometheus, Grafana
docker compose --profile app up -d --build
```

| What | Where |
|---|---|
| 🖥️ The web client | <http://localhost:8080> |
| 📚 API (Swagger UI) | <http://localhost:8080/swagger-ui.html> |
| 📊 Grafana dashboard | <http://localhost:3000> (no login) |
| 📈 Prometheus | <http://localhost:9090> |
| 📧 Emails the bank sent | <http://localhost:8025> (Mailpit) |
| 🐇 RabbitMQ | <http://localhost:15672> (guest / guest) |

```bash
# 💻 Development: run DigitalBankingApplication from the IDE (or the line below). It starts the infrastructure
# from docker-compose.yml by itself (Spring Boot Docker Compose support); stop it with: docker compose stop
./mvnw spring-boot:run

# 🖥️ The web client with hot reload: see "Front end" below

# 🧪 Tests: unit + integration on real PostgreSQL, Redis and RabbitMQ (Testcontainers)
./mvnw verify

# 🔥 Load tests with k6 (the bank must be running with --profile app)
docker compose --profile load run --rm k6 run /scripts/load.js
```

The first admin is created at startup from `ADMIN_EMAIL` and `ADMIN_PASSWORD` (for example in a local `.env` file); there is no default admin.

## 📚 Documentation

| | Document | What you will find |
|---|---|---|
| 💰 | [**Ledger**](docs/ledger.md) | Double-entry bookkeeping, an append-only journal, balances as a projection, reconciliation, sharded hot accounts |
| 🔁 | [**Payments**](docs/payments.md) | Idempotency keys, row locks and deadlock-free ordering, bill payments through a hold, fees, currency exchange |
| 🏛️ | [**Credit**](docs/credit.md) | Scoring rules, manual review, the credit line, the 62-day grace period, statements, interest and late fees |
| 💼 | [**Sole proprietors**](docs/business.md) | ФОП accounts, single tax groups, the tax jar filled in the same transaction as the income |
| 📨 | [**Events & notifications**](docs/events.md) | Transactional outbox, RabbitMQ with publisher confirms, idempotent consumer, dead-letter queue |
| 🛡️ | [**Security**](docs/security.md) | JWT with refresh-token rotation, roles, four-eyes rule, least privilege, audit log, card data protection |
| 🎧 | [**Support chat**](docs/support.md) | The life of a ticket, quotes, "seen" marks, closing by itself, why polling and not WebSocket |
| 🧪 | [**Testing**](docs/testing.md) | Testcontainers, one shared context, ArchUnit rules, what each test proves |
| 📈 | [**Operations**](docs/operations.md) | Docker image, configuration, metrics, the Grafana dashboard |
| 🔥 | [**Load tests**](load-tests/README.md) | k6 scenarios, results, and the bottleneck they found |
| 🖥️ | [**Front end**](docs/frontend.md) | React and TypeScript ([in short](#%EF%B8%8F-front-end)): a safe retry of a payment, one token refresh for many requests, themes, what the tests prove, known limits |

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Language & framework | Java 25 (virtual threads), Spring Boot 4.1, Spring Security (OAuth2 resource server), Spring Data JPA, Hibernate 7 |
| Web client | React 19, TypeScript, Vite, React Router, TanStack Query, React Hook Form + Zod, i18next |
| Data | PostgreSQL 17, Flyway (40 migrations), Redis 8 |
| Messaging | RabbitMQ 4.1, Spring AMQP |
| Documents & mail | PDFBox, Jakarta Mail (Mailpit locally) |
| Observability | Micrometer, Prometheus, Grafana |
| Testing | JUnit 5, AssertJ, Testcontainers, WireMock, ArchUnit, k6; Vitest and Testing Library for the web client |
| Build & delivery | Maven, multi-stage Docker image, Docker Compose, GitHub Actions |

## 🐳 Try it on your computer

[![Docker image](https://img.shields.io/badge/ghcr.io-digital--banking--application-2496ED?logo=docker&logoColor=white)](https://github.com/VitaliyProgrammer/digital-banking-application/pkgs/container/digital-banking-application)
![platforms](https://img.shields.io/badge/runs%20on-Windows%20·%20Linux%20·%20macOS%20(Intel%20%26%20Apple%20silicon)-lightgrey)

All it needs is [**Docker**](https://www.docker.com/products/docker-desktop/).

The bank comes as a ready image, [`ghcr.io/vitaliyprogrammer/digital-banking-application`](https://github.com/VitaliyProgrammer/digital-banking-application/pkgs/container/digital-banking-application). Nothing to build, no Java to install:

```bash
# 📥 Cloned the repository? From its folder:
docker compose -f docker-compose.demo.yml up -d

# 🍎 macOS / 🐧 Linux / Git Bash, without cloning:
curl -O https://raw.githubusercontent.com/VitaliyProgrammer/digital-banking-application/main/docker-compose.demo.yml
docker compose -f docker-compose.demo.yml up -d

# 🪟 Windows PowerShell, without cloning (plain "curl" there is another command):
curl.exe -O https://raw.githubusercontent.com/VitaliyProgrammer/digital-banking-application/main/docker-compose.demo.yml
docker compose -f docker-compose.demo.yml up -d
```

In one to three minutes, depending on the computer (the first time Docker also downloads the images):

| | |
|---|---|
| 🖥️ The web client | <http://localhost:8080> |
| 📚 API, try every endpoint in the browser | <http://localhost:8080/swagger-ui.html> |
| 📧 Every email the bank sends (confirmation, password reset, receipts, notifications); nothing leaves your computer | <http://localhost:8025> |
| 🧑‍💼 Demo admin (support desk in the web client; credit queue, rates and audit in the API) | `admin@bank.local` / `demo-admin-password` |
| 🛑 Stop | `docker compose -f docker-compose.demo.yml down` |

**The web client** ([`frontend/`](frontend)) is React + TypeScript, served by the bank itself under `/app`, in Ukrainian and English. Every section a client needs is there: accounts, cards, transfers, payments, receipts, exchange, savings, cashback, the credit line, a sole proprietor's taxes and support. For employees there is the support desk.

### 🔑 Forgot the password?

Register a client, log out and press **Forgot password?** The email with the link is waiting at <http://localhost:8025>: open it and set a new password. Then open the same link again: the bank refuses, because it works only once. The rules behind it: [**Security**](docs/security.md).

### 🎧 The support chat, from both sides

Two windows next to each other, two minutes:

- 👤 **The client**: a normal window. Register and log in.
- 🧑‍💼 **The employee**: a private (incognito) window. Log in as `admin@bank.local` / `demo-admin-password`.

**Step by step**

1. 👤 **Ask.** Open <kbd>Support</kbd>, describe a problem and send it. A ✓ means the bank has it.
2. 🧑‍💼 **Take it.** The ticket is in the <kbd>Queue</kbd>: press <kbd>Take the ticket</kbd>. The client's ✓ gets an 👁, *seen*.
3. 🧑‍💼 **Answer.** Just write, or press ↩ next to a message to quote it. The client sees a specialist's name.
4. 🧑‍💼 **Check.** Press <kbd>Ask if it is resolved</kbd>.
5. 👤 **Close.** Press <kbd>Yes, resolved</kbd>: the ticket moves to the <kbd>Archive</kbd> on both sides.

New messages and marks appear by themselves within about ten seconds.

> 🔐 **Why is a password written here?** It opens only this demo, on your own computer, with an empty database of its own. A real installation has no default administrator: the password comes from `ADMIN_PASSWORD` and never gets into Git.

**The rules behind it**

| Rule | How it is kept |
|---|---|
| 🔒 **Nobody handles their own ticket** | The server and the database both refuse |
| 👥 **One ticket, one employee** | A row lock: of two who press "take" at once, one wins |
| 📜 **Messages are never edited or deleted** | A database trigger; a correction is a new message |
| ⏳ **No answer for 3 days** | The ticket closes by itself, and the client is notified |
| 🕵️ **A look at the client's accounts** | Only for one's own ticket, and written to the audit log |

The decisions behind them, the endpoints and the tests: [**Support chat**](docs/support.md).

**Or a first tour in Swagger:** `POST /authentication/register` → `POST /authentication/login` → press **Authorize** and paste the `accessToken` → `POST /accounts` (`{"currency": "UAH"}`) → `POST /payments/top-up` → `GET /accounts/{id}/transactions`. To send money out, first open the link from the confirmation email: it is waiting at <http://localhost:8025>.

## 🖥️ Front end

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-235%20passing-success)

The web client lives in [`frontend/`](frontend) and is served by the bank itself, so there is one image to deploy and no CORS. To change it, start the bank and then, in a second terminal (needs **Node.js 24**):

```bash
cd frontend
npm install     # once: downloads the libraries
npm run dev     # hot reload: http://localhost:5173/app/

npm test        # all tests; need neither Docker nor a running bank
npm run build   # a production build into the bank: http://localhost:8080/app/
```

| Decision | Why |
|---|---|
| 💸 **A retried payment carries the same `Idempotency-Key`** | the connection dropped and the client pressed "Pay" again: the bank pays once |
| 📚 **After a payment the balance is asked again**, never calculated in the browser | the ledger is the only truth about money |
| 🔐 **Several expired requests wait for one token refresh** | refresh tokens rotate: a second refresh would look like theft and end the session |
| 🧠 **TanStack Query, no global store** | almost all state belongs to the bank; the rest is a form or an open panel |
| 🎨 **Design tokens** | six themes are six sets of values, not six stylesheets |
| 🌐 **Typed translations** | a text missing in English fails the build |

Diagrams, the session, the tests and the known limits: [**Front end in detail**](docs/frontend.md).

## 🧭 How it was built

Every feature went through its own branch and pull request with a green CI: **more than 130 pull requests**, Conventional Commits, small commits that each compile. Design decisions are explained in the code where they are made, and in the documents above.

<div align="center">

**Made by [Vitaliy](https://github.com/VitaliyProgrammer)** · Java back-end developer

</div>
