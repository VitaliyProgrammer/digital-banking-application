# 🎧 Support chat

![append only](https://img.shields.io/badge/messages-append--only-success)
![one employee](https://img.shields.io/badge/one%20ticket-one%20employee-blue)
![audited](https://img.shields.io/badge/staff%20actions-audited-blueviolet)

> **In one sentence:** a client asks, exactly one employee answers, both see what has been read, and nothing that was said can be changed later.

← [Back to README](../README.md) · try it: [the chat from both sides](../README.md#-the-support-chat-from-both-sides)

---

## 🔄 The life of a ticket

```mermaid
stateDiagram-v2
    [*] --> OPEN: the client writes
    OPEN --> IN_PROGRESS: an employee takes it
    IN_PROGRESS --> IN_PROGRESS: messages · "is it resolved?" · "no"
    IN_PROGRESS --> RESOLVED: the client says "yes"
    IN_PROGRESS --> RESOLVED: no answer for 3 days
    IN_PROGRESS --> RESOLVED: the employee closes it
    RESOLVED --> [*]
```

`OPEN` is the queue, oldest first. `RESOLVED` is the archive, newest first. A resolved ticket takes no more messages: a new question is a new ticket.

## 🔌 Endpoints

| | Client: `/support/tickets` | Employee: `/admin/support/tickets` |
|---|---|---|
| 📋 **List** | `GET /` my tickets | `GET /?status=OPEN` one status, by pages |
| 💬 **Conversation** | `GET /{id}` | `GET /{id}` |
| ✍️ **Write** | `POST /` a new ticket · `POST /{id}/messages` | `POST /{id}/messages` |
| 👁 **Seen** | `POST /{id}/read` | `POST /{id}/read` |
| ✅ **Resolve** | `POST /{id}/resolve` only when asked | `POST /{id}/ask-resolved` · `POST /{id}/resolve` |
| 🙋 **Take** | | `POST /{id}/take` |
| 👤 **The client's accounts** | | `GET /{id}/client` only for one's own ticket |

The employee's side needs the role **SUPPORT** or **ADMIN**. An administrator is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD`; there is no endpoint that gives the role SUPPORT yet, so for now an administrator answers.

## 🧠 Decisions

| Decision | Why |
|---|---|
| 🔹 **Messages are never edited or deleted** (a database trigger) | a conversation with a bank is evidence for both sides; a correction is a new message |
| 🔹 **Taking a ticket locks its row** | of two employees who press "take" at once, one wins and the other gets `409` |
| 🔹 **Nobody handles their own ticket** | an employee can also be a client; the service refuses, and a database `CHECK` does too |
| 🔹 **A quote is a link to a message**, with a foreign key over the ticket and the message | a message of someone else's ticket can never be quoted |
| 🔹 **"Seen" is one time per side**, not a flag per message | messages are append-only, so there is nothing in them to update |
| 🔹 **Only the assigned employee's reading counts** | a colleague who glances at the queue has not answered for the bank |
| 🔹 **"Is it resolved?" is an ordinary message** plus a time when the ticket closes | "yes" closes it at once; "no" is simply the next message, and it cancels the closing |
| 🔹 **No answer for 3 days closes the ticket** (`banking.support.answer-time`) | otherwise the tickets of clients who never reply stay in progress forever |
| 🔹 **Every look at the client's accounts is audited** | support has no "show me anyone's money" screen |

Through the [outbox](events.md) a support answer becomes a notification and an email, and a closed ticket a notification only. When the client closes the ticket, none is sent: they have just done it themselves.

## 🖥️ In the web client

| What | How |
|---|---|
| 💬 **Two sides of one chat** | the bank is always on the left and the client on the right, in both windows |
| 🧑‍💼 **The specialist's name** | one of ten service names, the same through the whole ticket; the employee's real name is not shown to the client |
| ↩ **A quote** | a flat block with a coloured stripe; a click on it shows the original message |
| ✓ 👁 **Marks** | ✓ the bank has the message, 👁 the other side has seen it. A tab in the background reports nothing: nobody has read it there |
| 🔄 **New messages** | the client asks for them: an open conversation every 10 s, the staff queue every 15 s, the list of tickets every 30 s |
| 🧭 **Separate menus** | an employee sees only the support desk; a client who opens its address is sent home. The server checks the role again on every request |

💡 **Why polling and not WebSocket?** Support answers in minutes, so ten seconds change nothing for the client. Polling needs no open connections, works through any proxy and with several instances of the bank as they are. A WebSocket would be worth its price when people type to each other in real time.

## 🧪 What the tests prove

| Danger | Test |
|---|---|
| Two employees take one ticket | `ofSeveralEmployeesTakingTheSameTicketAtOnceExactlyOneWins` |
| A stranger answers, or looks at the client's money | `onlyTheEmployeeWhoTookTheTicketAnswersItAndSeesTheClientsAccounts` |
| An employee handles their own ticket | `anEmployeeNeverHandlesTheirOwnTicketAndClientsSeeOnlyTheirOwn` |
| A quote reaches into another ticket | `aMessageAnswersACertainEarlierOneOfTheSameTicketOnly` |
| "Seen" is shown too early, or goes back | `eachSideSeesHowFarTheOtherHasRead` |
| A ticket is closed without being asked | `theClientClosesTheTicketOnlyWhenAskedAndAnyOtherAnswerKeepsItOpen` |
| A ticket closes although the client has answered | `aTicketClosesByItselfOnlyWhenTheClientDidNotAnswerInTime` |
| A client opens the staff queue | `onlySupportAndAdminSeeTheQueue` |

## 🗂️ Where in the code

| What | File |
|---|---|
| Rules of a ticket | [`SupportTicket`](../src/main/java/io/github/vitaliyprogrammer/banking/support/entity/SupportTicket.java) |
| Both sides of the conversation | [`SupportTicketServiceImpl`](../src/main/java/io/github/vitaliyprogrammer/banking/support/service/impl/SupportTicketServiceImpl.java) |
| Closing by itself | [`SupportScheduler`](../src/main/java/io/github/vitaliyprogrammer/banking/support/service/impl/SupportScheduler.java) |
| The web client | [`features/support/`](../frontend/src/features/support) |
| Tests | [`support/`](../src/test/java/io/github/vitaliyprogrammer/banking/support) |
