# Ultiorganizer — New

A rewrite of the Ultiorganizer tournament management system on a modern stack. See [../LEGACY-FUNCTIONALITY.md](../LEGACY-FUNCTIONALITY.md) for the full feature scope and [../LEGACY-REWRITE-PLAN.md](../LEGACY-REWRITE-PLAN.md) for the phased build plan.

## Stack

| Layer                | Technology                  |
| :------------------- | :-------------------------- |
| Full-stack framework | Nuxt 3 (Vue 3 + TypeScript) |
| Database ORM         | Prisma                      |
| Database             | PostgreSQL                  |
| Bracket diagram      | Vue Flow                    |
| Unit tests           | Vitest                      |

## Project Structure

```text
src/engine/           ← Pure TypeScript domain logic (no framework coupling)
  types.ts            ← All domain types
  round-robin.ts      ← Standings + 5-condition tiebreaker cascade
  playoff.ts          ← Bracket pairing, bye handling, advancement readiness
  swiss-draw.ts       ← Swiss standings + duplicate-avoidance pairing
  cross-match.ts      ← Cross-match pool (delegates to playoff logic)
  advancement.ts      ← Advancement rule resolution and tie blocking
  index.ts            ← Barrel export

tests/engine/         ← Unit tests for domain logic (no DB or HTTP)
  helpers/
    fixtures.ts       ← Shared test data builders
  round-robin/
    standings.test.ts
    tiebreakers/      ← One file per tiebreaker condition (conditions 1–5)
  playoff/
    pairing.test.ts
    bye-handling.test.ts
    advancement.test.ts
  swiss-draw/
    comparison-round-1.test.ts
    comparison-round-2-plus.test.ts
    duplicate-avoidance.test.ts
  advancement/
    trigger-conditions.test.ts
    tie-blocking.test.ts

server/
  db/client.ts        ← Prisma singleton (safe for hot-reload)
  api/
    seasons/          ← GET (list public seasons), POST (create season)
    games/[id]/
      score.patch.ts  ← Record a game score + recalculate pool standings

prisma/
  schema.prisma       ← Full schema: Season → Division → Pool → Team → Game

pages/                ← Nuxt file-based routing
components/           ← Vue components
composables/          ← Shared Vue composables
```

## Prerequisites

- Node.js 20+
- PostgreSQL 15+

## Initial Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure the database

Create a `.env` file in this directory:

```env
DATABASE_URL="postgresql://ultiorganizer:ultiorganizer@localhost:5432/ultiorganizer_new"
```

If using the Docker Compose database from the parent project, it is already running on port 5432 with those credentials. You only need to create the database:

```bash
docker exec ultiorganizer-db mysql --user=root --password=root \
  --execute="CREATE DATABASE IF NOT EXISTS ultiorganizer_new"
```

Or for a standalone PostgreSQL instance:

```bash
createdb ultiorganizer_new
```

### 3. Run database migrations

```bash
npm run db:migrate
```

This applies the Prisma schema to the database and generates the Prisma client.

### 4. Start the development server

```bash
npm run dev
```

The app is available at <http://localhost:3000>.

## Available Scripts

| Script                  | Description                                                    |
| :---------------------- | :------------------------------------------------------------- |
| `npm run dev`           | Start development server at <http://localhost:3000>            |
| `npm test`              | Run the unit test suite (no database required)                 |
| `npm run test:watch`    | Run tests in watch mode                                        |
| `npm run test:coverage` | Run tests with coverage report                                 |
| `npm run build`         | Build for production                                           |
| `npm run preview`       | Preview the production build locally                           |
| `npm run db:migrate`    | Apply schema migrations and generate Prisma client             |
| `npm run db:push`       | Push schema changes without creating a migration               |
| `npm run db:studio`     | Open Prisma Studio (visual database browser)                   |
| `npm run db:generate`   | Regenerate Prisma client after schema changes                  |

## Running Tests

The unit test suite covers the tournament engine domain logic and requires no database or running server:

```bash
npm test
```

Tests are organised by domain area under `tests/engine/`. Each pool type (round-robin, playoff, Swiss draw, cross-match) and the advancement system has its own subdirectory. The round-robin tiebreaker conditions each have a dedicated file.

To run a specific test file:

```bash
npx vitest run tests/engine/round-robin/standings.test.ts
```

## Domain Engine

The tournament engine lives entirely in `src/engine/` as pure TypeScript functions with no framework or database dependencies. This means:

- It can be unit tested in milliseconds with no setup
- It can be reused server-side (Nuxt server routes) and client-side (Vue components) from the same import
- It can be replaced or upgraded without touching the UI or API layers

### Pool Types

| Type          | File             | Description                                                     |
| :------------ | :--------------- | :-------------------------------------------------------------- |
| `round_robin` | `round-robin.ts` | Group play with 5-condition tiebreaker cascade                  |
| `playoff`     | `playoff.ts`     | Bracket elimination with bye handling and consecutive-bye check |
| `swiss_draw`  | `swiss-draw.ts`  | Opponent-strength rankings with duplicate-avoidance pairing     |
| `cross_match` | `cross-match.ts` | Cross-division ranking without elimination                      |

### Tiebreaker Cascade (Round-Robin)

When two or more teams share the same points total, the following conditions are applied in order until the tie is resolved:

1. Head-to-head win record (within the tied group only)
2. Head-to-head goal differential (within the tied group only)
3. Overall goal differential (all pool games)
4. Head-to-head goals scored (within the tied group only)
5. Overall goals scored (all pool games)

If the cascade is exhausted and teams remain tied, they share a rank and advancement is blocked until the tie is resolved.

## Adding a Schema Migration

1. Edit `prisma/schema.prisma`
2. Run `npm run db:migrate` and provide a name when prompted
3. Commit the generated migration file in `prisma/migrations/`
