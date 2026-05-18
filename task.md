# Backend & Integrations Engineer
## Technical Take-Home — Employee Wallet & Payroll Integration

---

## Overview

Build a backend service that manages employee wallets and reflects activity from a simulated payroll provider and bank.

> No real third-party accounts are needed — mock the partners with simple stubs.

---

## Submission

- **Deadline:** 4 days. Aim for ~2 evenings of focused work.
- Deliver a GitHub repo with source, migrations/schema, README, and a Postman (or similar) collection.
- Ship what you can finish well; document anything skipped and why.
- AI coding assistants are allowed.

---

## Tech Stack

Use whichever you are strongest in — **PHP 8.x + Laravel**. MySQL or PostgreSQL for persistence. Add Redis, a message broker, or background jobs only where they earn their place.

---

## Business Context

Your service sits between:

- An **HR/Payroll provider** that owns employee records and salary runs.
- A **bank/payments partner** that moves real money in and out of wallets.
- Other **internal services** that read wallet data (e.g. savings, admin dashboard).

---

## What to Build

You choose URL shapes, payloads, naming, and schema. Document decisions in the README.

### 1. Employees & Wallets

- Create and read employees and their wallets. An employee can have more than one wallet (e.g. salary, savings).
- Each wallet has a currency and a balance. Balances must never go negative and must be safe under concurrent operations.
- Provide read endpoints suitable for an internal dashboard, with filtering and pagination.

### 2. Money Movement

Support these building blocks — you choose how to expose them:

- **Crediting** a wallet (payroll deposit, refund, bonus).
- **Debiting** a wallet (withdrawal, fee, allocation to savings).
- **Moving funds** between two wallets of the same employee or employer. Same-currency only; note how you'd approach FX if asked.

All movements must be safe to retry, fully consistent, and explainable from the database alone.

### 3. Payroll Integration (Inbound)

Simulate an external payroll provider that triggers activity in our system. At minimum, react to:

- Employee onboarding and status changes (e.g. left the company).
- Salary runs for a given period — who was paid, how much, in which currency.

Push, pull, or a mix is your call. Assume events can be **late, duplicated, or briefly fail**.

### 4. Bank Integration (Outbound)

Simulate a bank/payments partner used to move real money. Your service should:

- Initiate outbound payments when an employee requests a withdrawal.
- Handle **async confirmation** — the bank may accept now and confirm success or failure later.
- Keep wallet and in-flight payment states consistent. Money committed to a pending withdrawal must not be spendable.

### 5. Transaction History

- For each wallet, expose a chronological, filterable, paginated history of everything that affected its balance.
- Each entry should explain **what happened, when, and why**.
- Include a lightweight health endpoint.

---

## Deliverables

- **GitHub repo** with source, migrations or SQL schema, and tests for the parts you consider critical.
- **README** covering: how to run locally, main design decisions, how the partners are simulated, and what you would improve with more time.
- **Short architecture sketch** (diagram, ASCII, or a few paragraphs).
- **Postman/Insomnia/Bruno collection** that exercises the main flows, including at least one payroll event and one withdrawal.

---

## Ground Rules

- If a requirement is ambiguous, make a reasonable assumption, document it, and move on.
- Don't fork a full open-source wallet project as a starting point. Small libraries are fine.
- If something is genuinely blocking you, reach out.
