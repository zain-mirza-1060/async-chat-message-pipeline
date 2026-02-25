# AILA Messaging Platform

> Durable, ordered, idempotent async chat messaging on Postgres with a retrying worker and a Next.js UI.

![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?logo=sqlalchemy&logoColor=white)
![Docker](https://img.shields.io/badge/Docker_Compose-2496ED?logo=docker&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-3-6E9F18?logo=vitest&logoColor=white)

## Overview

AILA Messaging Platform is an asynchronous chat messaging system. When a client sends a message, the API persists it to Postgres in a `RECEIVED` state and responds immediately. Background workers then process it out of band, simulating the slow and failure-prone behavior of AI-generated replies.

The design centers on reliability. Per-conversation ordering comes from a sequence allocated under a row lock. Sends are idempotent through client-supplied keys. Delivery is hardened with leases, exponential-backoff retries and a dead-letter table. A Next.js 16 / React 19 chat UI with a reducer-driven hook sits on top of the API.

## Features

- **Immediate acceptance:** `POST /messages` commits the message as `RECEIVED` and returns `201` right away. Processing is deferred to the worker.
- **Strict send ordering:** Each conversation keeps a `next_seq` counter allocated under a `SELECT ... FOR UPDATE` row lock. Messages are returned ordered by `seq`, not by completion time.
- **Idempotent submissions:** `client_message_id` works as an idempotency key. A duplicate returns the existing record, backed by a unique database constraint.
- **Postgres-backed job queue:** Workers claim batches with `FOR UPDATE SKIP LOCKED`. Concurrency is bounded by a semaphore, and each job gets a simulated random delay and failure rate.
- **Retries and dead letters:** Failed jobs are requeued with exponential backoff up to `MAX_ATTEMPTS`. After that they are marked `FAILED` and recorded in a `dead_letters` table.
- **Lease-based recovery:** Expired `PROCESSING` leases are reaped into `TIMEOUT` and requeued if attempts remain. This recovers jobs from crashed workers.
- **Query API:** `GET /conversations/{userId}` returns messages grouped by conversation. `GET /messages/{id}/status` returns per-message state.
- **Chat UI:** A Next.js interface with a message list, bubbles and a composer. It supports optimistic sends and retry handling through a reducer-based `useChat` hook.
- **Tests and tooling:** Vitest and Testing Library tests cover the composer and message bubble. ESLint and Prettier are configured.
- **Containerized backend:** Docker Compose runs Postgres, the API and the worker, with healthcheck-gated startup.

## Architecture

The system has a FastAPI service, a separate async worker process and a Postgres database that acts as both the source of truth and the job queue. The Next.js UI talks only to the API.

```mermaid
flowchart LR
    subgraph sg1["Client"]
        n_browser["Next.js Chat UI"]
    end
    subgraph sg2["Backend"]
        n_api["FastAPI API"]
        n_worker["Async Worker"]
    end
    subgraph sg3["Data"]
        n_db[("PostgreSQL (messages, conversations, dead_letter")]
    end
    n_browser -->|POST /messages, poll GET /conver| n_api
    n_api -->|Insert message with locked seq a| n_db
    n_worker -->|Claim jobs with SKIP LOCKED, upd| n_db
    n_db -->|Read state and replies| n_api
```

### How it works

1. The UI posts a message. The API allocates the next `seq` for the conversation under a row lock, inserts the message as `RECEIVED` and returns immediately.
2. Workers poll the table and claim jobs with `FOR UPDATE SKIP LOCKED`, setting a lease deadline. Several workers can run without claiming the same job.
3. Each job is processed concurrently after a simulated delay. On success it moves to `COMPLETED` with the reply attached to the right message.
4. On failure the job returns to `RECEIVED` with exponential backoff. Once attempts are exhausted it becomes `FAILED` and a dead-letter row is written.
5. A reaper requeues jobs whose lease has expired.
6. The UI polls conversation state and renders by `seq`, so display order matches send order.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend language | Python |
| API framework | FastAPI, Uvicorn, Pydantic |
| Data access | SQLAlchemy 2 (async), asyncpg |
| Database / queue | PostgreSQL 16 |
| Infrastructure | Docker Compose |
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Testing | Vitest, Testing Library |
| Tooling | ESLint, Prettier |

## Project Structure

```
.
├── backend/
│   ├── app/            # FastAPI app: main, models, crud, schemas, settings, db
│   ├── worker/         # Queue worker (worker.py)
│   ├── Dockerfile.api
│   ├── Dockerfile.worker
│   └── requirements.txt
├── frontend/
│   ├── src/app/        # Next.js app router (layout, page)
│   ├── src/components/ # ChatShell, MessageList, MessageBubble, Composer (+ tests)
│   ├── src/lib/        # useChat hook, api client, types
│   └── vitest.config.ts
├── docker-compose.yml
├── flowchart.png
└── .env.example
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ and npm (for the frontend)

### Installation

```bash
git clone https://github.com/zain-mirza-1060/async-chat-message-pipeline.git
cd async-chat-message-pipeline
cd frontend && npm install
```

### Environment Variables

See `.env.example`. The backend variables are set for the containers in `docker-compose.yml`.

| Variable | Description | Required |
| --- | --- | --- |
| `DATABASE_URL` | Async Postgres connection string | Yes |
| `MIN_DELAY_SECONDS` | Minimum simulated processing delay | No |
| `MAX_DELAY_SECONDS` | Maximum simulated processing delay | No |
| `FAIL_RATE` | Probability of simulated failure | No |
| `POLL_INTERVAL_SECONDS` | Worker poll interval when idle | No |
| `CLAIM_BATCH` | Jobs claimed per poll | No |
| `CONCURRENCY` | Max concurrent jobs per worker | No |
| `MAX_ATTEMPTS` | Max processing attempts before `FAILED` | No |
| `PROCESSING_TIMEOUT_SECONDS` | Lease duration per attempt | No |
| `BACKOFF_BASE_SECONDS` | Base for exponential retry backoff | No |
| `BACKOFF_MAX_SECONDS` | Cap on retry backoff | No |
| `NEXT_PUBLIC_API_BASE_URL` | Backend base URL for the frontend (default `http://localhost:8000`) | No |

### Running locally

Start Postgres, the API and the worker:

```bash
docker compose up --build
```

The API is at http://localhost:8000, with OpenAPI docs at `/docs`. Then start the UI:

```bash
cd frontend
npm run dev
```

Open http://localhost:3000. CORS allows only `localhost:3000` origins. Tables are created on startup, and there are no migrations.

### Running tests

```bash
cd frontend && npm run test
```

### Building

```bash
cd frontend && npm run build
```

## Usage

Send a message:

```bash
curl -s -X POST http://localhost:8000/messages \
  -H 'Content-Type: application/json' \
  -d '{"user_id":"u1","conversation_id":"c1","text":"Hi","client_message_id":"11111111-1111-1111-1111-111111111111"}'
```

Repeating the same `client_message_id` returns the existing record instead of creating a duplicate.

Fetch a conversation, ordered by `seq`:

```bash
curl -s "http://localhost:8000/conversations/u1?conversation_id=c1"
```

Poll a single message:

```bash
curl -s "http://localhost:8000/messages/<message_id>/status"
```

Message states: `RECEIVED` → `PROCESSING` → `COMPLETED` | `FAILED` | `TIMEOUT`, with retries and backoff.

## Roadmap

- [ ] Real LLM integration in place of the placeholder AI reply
- [ ] SSE/WebSocket push updates to reduce polling
- [ ] Alembic database migrations
- [ ] Per-user rate limiting and quotas

## License

Released under the MIT License, see [LICENSE](LICENSE).
