# 🧪 Testing

![tests](https://img.shields.io/badge/tests-560%20passing-success)
![real infrastructure](https://img.shields.io/badge/integration-real%20PostgreSQL%20·%20Redis%20·%20RabbitMQ%20·%20SMTP-291A3D)
![ArchUnit](https://img.shields.io/badge/architecture-29%20rules-blueviolet)
![k6](https://img.shields.io/badge/load-k6-7D64FF?logo=k6&logoColor=white)

> **In one sentence:** the tests run against the same kinds of servers as production, they prove the dangerous cases (races, retries, outages), and the architecture itself is a test that fails the build.

← [Back to README](../README.md)

---

## 🔺 What runs where

| Level | Count | Speed | What it covers |
|---|---|---|---|
| 🧮 Unit | 26 classes | milliseconds | rules of money, cards and payments; scoring, credit terms, grace period, backoff, notification texts |
| 🏛️ Architecture | 29 rules | seconds | layers and table ownership ([ArchUnit](../src/test/java/io/github/vitaliyprogrammer/banking/ArchitectureTests.java)) |
| 🐘 Integration | 28 classes | ~3 minutes in all | services and HTTP on real PostgreSQL, Redis, RabbitMQ, an SMTP server and HTTP fakes |
| 🖥️ Web client | 235 tests in 44 files | ~20 seconds on CI | screens as a client uses them, against a fake bank ([Vitest + Testing Library](../frontend/src)) |
| 🔥 Load | 3 scenarios | minutes, on demand | [k6](../load-tests/README.md) against the running stack |

```bash
./mvnw verify                          # everything except load tests; needs Docker
./mvnw test -Dtest=CreditScoringTests  # one class

cd frontend && npm test                # the web client; needs no Docker and no running bank
```

## 🧮 Unit tests: the rules, in milliseconds

An integration test proves that the pieces work together on real servers, but it starts the whole bank and checks
one path at a time. The rules themselves (how far a balance may go below zero, which status change is allowed, what
a transfer costs) have many cases each, so they are checked without Spring and without a database:

| What | How | Example |
|---|---|---|
| Entities: balance, card, payment | plain objects, no mocks | [`AccountTests`](../src/test/java/io/github/vitaliyprogrammer/banking/account/AccountTests.java): a card payment may use the credit limit, a transfer by IBAN may not |
| Tariffs | one table row per case | [`FeeTests`](../src/test/java/io/github/vitaliyprogrammer/banking/payment/FeeTests.java): 1025.00 → 5.13 (half up), 100.00 → the 5.00 minimum |
| Services | Mockito for the other modules, real logic inside | [`TransferServiceTests`](../src/test/java/io/github/vitaliyprogrammer/banking/payment/TransferServiceTests.java): the exact three ledger lines of a transfer with its fee |
| Card secrets | the real cryptography with test keys | [`CardCryptographyTests`](../src/test/java/io/github/vitaliyprogrammer/banking/card/CardCryptographyTests.java): a changed byte of a stored number is refused |

Mockito runs as a Java agent from the start (`maven-surefire-plugin` in [`pom.xml`](../pom.xml)) instead of
attaching itself during the run, which the JDK already warns will stop working.

## 🐳 Real infrastructure, one shared context

| Decision | Why |
|---|---|
| 🔹 Testcontainers: PostgreSQL 17, Redis 8, RabbitMQ 4.1, Mailpit | an H2 database or a mocked broker would not have `FOR UPDATE SKIP LOCKED`, partial indexes, triggers or publisher confirms, which is exactly what we test |
| 🔹 WireMock for bill providers and the NBU | a real HTTP server that can be slow, refuse, or never answer |
| 🔹 **One** Spring context for all integration tests | Spring caches a context by its configuration; anything a class adds (its own properties, port, container) starts a whole second application. So MockMvc, WireMock and the mail server live in the base class [`IntegrationTest`](../src/test/java/io/github/vitaliyprogrammer/banking/IntegrationTest.java) |
| 🔹 Static singleton containers | one set for the whole run instead of one per context (it used to be ~20 containers, which overloaded Docker) |
| 🔹 A mail outage is a Mailpit "chaos" switch (451, try again later) | the same server serves "mail works" and "mail is down", so no second context is needed |
| 🔹 Every test creates its own users and accounts | tests share one database without stepping on each other |

## 🖥️ The web client: what a client sees and presses

| Decision | Why |
|---|---|
| 🔹 A test opens a **whole page** and finds things by their label or role | it breaks when a client could not use the page, and not when a CSS class is renamed |
| 🔹 Only `fetch` is replaced, by a fake bank | routes, forms, the cache and the translations are real; an unexpected request fails the test |
| 🔹 The request sent to the bank is checked too | the right sum on the screen is not enough: the card, the account and the `Idempotency-Key` matter |
| 🔹 Movement is tested with a fake clock | [`AnimatedMoney.test.tsx`](../frontend/src/shared/ui/AnimatedMoney/AnimatedMoney.test.tsx) looks at the balance in the middle of the count and at its end |

⚠️ There is no test yet that goes through a real browser and a real bank together: the two sides are tested separately.

## ⚖️ The ledger is checked after **every** test

The base class runs two invariants after each integration test, whatever it did:

1. every account's balance equals the sum of its ledger entries;
2. the sum of all balances in each currency is **zero**: money was neither created nor lost.

A bug that leaks one kopiyka anywhere fails the next test that runs.

## 🎯 What the tests prove

| Danger | Test |
|---|---|
| Parallel debits overdraw an account | `parallelDebitsNeverOverdrawAnAccount` |
| A → B and B → A deadlock | `oppositeTransfersDoNotDeadlock` |
| Somebody edits ledger history | `databaseRejectsAnyChangeToLedgerHistory` |
| "Pay" pressed twice | `parallelRequestsWithSameKeyCreateOnePayment` |
| A provider times out after taking the money | `timeoutBecomesUnknownAndReconciliationFinishesTheJob` |
| Five workers send the same bill | `acceptedPaymentIsSentOnceEvenWithFiveWorkers` |
| A quote spent twice | `aQuoteIsSpentOnceEvenByFiveParallelRequestsWithDifferentKeys` |
| A credit limit overspent in parallel | `parallelSpendingStopsAtTheLimit` |
| Interest charged twice by a repeated job | `theMinimumPaymentAvoidsTheLateFeeAndInterestIsChargedOnlyOnceOnTheRest` |
| An event about a payment that rolled back | `anEventIsWrittenOnlyTogetherWithItsPayment` |
| A duplicate message makes two notifications | `theSameEventDeliveredTwiceMakesOneNotification` |
| Mail down loses an email | `aMailServerThatIsDownDelaysTheEmailButNeverLosesTheNotification` |
| A slow mail server loses the "password changed" warning | `oneFailedTryIsRetried` |
| A third PIN guess on a locked card | `lockedCardRefusesEvenTheRightPin` |
| A provider answers "200" with a body that cannot be read | `unreadableAnswerIsUnclear` |
| A bill is filled in from a refused payment | `theNextPaymentStartsFromTheHomeOfTheLastOneThatWasNotRefused` |
| Two employees take one ticket | `ofSeveralEmployeesTakingTheSameTicketAtOnceExactlyOneWins` |
| A stolen refresh token is replayed | [`AuthenticationFlowIntegrationTests`](../src/test/java/io/github/vitaliyprogrammer/banking/identity/AuthenticationFlowIntegrationTests.java) |
| One computer asks to reset the passwords of many clients | `oneIpAddressCannotAskForManyClientsAndTheOthersAreNotAffected` |
| One computer registers clients without end | `oneIpAddressCannotRegisterWithoutEndAndTheOthersAreNotAffected` |
| Behind a proxy all clients look like one, or an address is made up | [`ClientAddressTests`](../src/test/java/io/github/vitaliyprogrammer/banking/identity/ClientAddressTests.java) |
| The audit log is rewritten | `theAuditLogCannotBeRewrittenEvenWithPlainSql` |

Races are tested for real: tasks wait at a start gate (`CountDownLatch`) and are released at the same instant on virtual threads, so they really compete for the same rows.

## 🏛️ Architecture as a test

[`ArchitectureTests`](../src/test/java/io/github/vitaliyprogrammer/banking/ArchitectureTests.java) runs 29 rules on every build. A broken rule fails with the exact class and line:

| Rule | Example |
|---|---|
| Layers only depend downwards, inside every domain | a controller never touches a repository |
| Domains meet only at service interfaces | `credit` never calls into `payment/service/impl`; shared code lives in `common/` |
| No cycles between domains | if `payment` uses `credit`, `credit` may never use `payment` back |
| Controllers never return entities | a password hash cannot leak into JSON |
| Only the ledger changes balances | `onlyTheLedgerChangesBalances` |
| Each domain owns its tables | only the payment domain uses `PaymentRepository`; others go through its service |
| Only the outbox relay talks to the broker | no `rabbitTemplate.send()` next to a database change |
| Only the HTTP clients make HTTP calls | the rest of the code sees business outcomes, not `RestClient` |
| Only the credit module opens credit lines | lent money exists only for an approved application |
