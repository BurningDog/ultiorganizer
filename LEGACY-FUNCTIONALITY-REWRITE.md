# Framework Recommendation for Rewrite

The following requirements should drive the framework choice more than general preference:

1. **Real-time live scoring** — game state, play-by-play events, and running scores need to push to multiple clients simultaneously. This is the most constraining requirement.
2. **Complex domain logic** — four pool types each with different standings algorithms, tiebreaker resolution, and team advancement. This logic needs to live close to the data.
3. **Multiple distinct interfaces** — a public-facing website (SEO/SSR matters), a form-heavy admin, and a touchscreen scorekeeper (real-time, minimal latency).
4. **REST API** — already consumed externally, needs to be maintained.

---

## Primary Recommendation: Laravel + Inertia.js + React + Laravel Echo

This is the strongest fit for this specific domain.

**Laravel** handles the backend:
- Eloquent ORM maps naturally to the data model (seasons → divisions → pools → games is a straightforward relationship tree)
- Laravel Sanctum replaces the custom token auth in `api/v1/` — scoped tokens, rate limiting, and Bearer auth are all built in
- Queued jobs handle PDF generation and bulk operations without blocking requests
- Laravel's policy/gate system implements the granular role model (season admin, series admin, pool admin, game admin, etc.) cleanly
- The standings and pool advancement logic lives as plain PHP service classes — no framework ceremony required

**Inertia.js** bridges backend and frontend without a separate API:
- You write Laravel controllers that return React components instead of JSON — no need to maintain a frontend API layer just for your own UI
- The existing `/api/v1/` endpoints remain as separate controllers for external consumers
- Server-side rendering is available via Inertia SSR for the public-facing pages where SEO matters (team cards, standings, schedules)

**React** for the three interface types:
- Public pages — server-rendered via Inertia SSR
- Admin interface — standard form-heavy React components
- Scorekeeper — a focused real-time React interface

**Laravel Echo + Soketi** (self-hosted WebSocket server, drop-in Pusher replacement) for real-time:
- Game state changes broadcast via Laravel Events
- Scorekeeper and any spectator viewing a live score page receive updates via WebSocket subscription
- Soketi runs in a Docker container alongside your app — no external service dependency

---

## What This Stack Replaces Directly

| Current                          | Replacement                                      |
| :------------------------------- | :----------------------------------------------- |
| Custom `?view=` router           | Laravel routes + controllers                     |
| `DBQuery()` / `DBQueryToArray()` | Eloquent ORM + query builder                     |
| Custom token auth in router.php  | Laravel Sanctum                                  |
| Custom rate limiting             | Laravel rate limiting middleware                 |
| `die()` error handling           | Laravel exception handler + HTTP responses       |
| Global `$mysqlconnectionref`     | Injected DB connection via service container     |
| `upgrade_db.php`                 | Laravel Migrations                               |
| gettext `.po` files              | Laravel's translation system (can import .po)    |
| `lib/*.functions.php`            | Laravel service classes with dependency injection |
| Direct `echo $html`              | React components via Inertia                     |
| FPDF for PDF export              | Laravel Snappy (wkhtmltopdf) or DomPDF           |

---

## Alternatives If the Team Has a Different Background

**Rails + Hotwire** — if the team is open to Ruby, this is genuinely competitive. Action Cable handles WebSockets natively, Turbo Streams push real-time DOM updates to the scorekeeper without writing much JavaScript, and Rails conventions reduce decision fatigue significantly. Development velocity is high. The Django-style built-in admin doesn't exist in Rails, but Hotwire means you rarely need a separate SPA.

**Django + Django REST Framework + React** — strongest choice if the team knows Python. Django's built-in admin panel could replace most of the admin section with almost no code, which is a significant time saving for a rewrite. Django Channels handles WebSockets. The tradeoff is you end up maintaining a DRF API layer that Inertia/Laravel avoids.

**Next.js full-stack** — viable if the team is JavaScript-first. Next.js API routes or a separate NestJS backend handle the server side, Prisma handles the ORM, and a library like PartyKit or Ably handles real-time. The downside is more moving parts and the complex standings logic feels less natural in JavaScript than in a server-side OO language.

---

## The One Thing to Design Carefully Regardless of Stack

The pool standings algorithms (round-robin, playoff, Swiss draw, cross-match) and the tiebreaker resolution logic are the most domain-specific part of the system. Before writing a line of framework code, those algorithms should be specified and tested in isolation as pure functions or service classes. They're what makes this an Ultimate tournament system rather than a generic event tool, and they're easy to get subtly wrong in a rewrite.
