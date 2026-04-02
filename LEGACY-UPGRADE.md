# Upgrade Path

## Framework Recommendation

Given the specific characteristics of this codebase, **Laravel is likely a better fit than Symfony**.

### Why Laravel over Symfony

**The ORM question is the biggest factor.** Symfony pairs with Doctrine, which uses the Data Mapper pattern — entities are plain objects, separate from persistence logic. That's powerful but it's a significant conceptual leap from this codebase's `DBQueryToArray()` style. Laravel's Eloquent uses Active Record, which is much closer to how this code already thinks about data. You can introduce an Eloquent model and immediately call `Game::find($id)` while the rest of the code is still procedural — the migration can be genuinely incremental.

Laravel's query builder is also a closer conceptual match to the existing raw SQL approach:

```php
// Existing style
DBQueryToArray("SELECT * FROM uo_game WHERE season_id = " . (int)$seasonId);

// Laravel query builder — almost identical thinking
DB::table('uo_game')->where('season_id', $seasonId)->get();
```

**Auth and API token management are built-in.** Laravel Sanctum handles token-based API auth, rate limiting, and scoped tokens — all things that are custom-built in `api/v1/router.php` today. That's roughly 200 lines of custom auth plumbing that disappears.

**Blade vs Twig.** Blade templates allow raw PHP inside them (`@php ... @endphp`), which makes it easier to migrate page-by-page without fully decoupling controller logic from view logic upfront. Twig enforces a stricter separation, which is better long-term but raises the cost of each incremental step.

**Rate limiting, localization, and file uploads** are all first-class built-in features in Laravel with minimal configuration, covering most of what this app needs without extra packages.

### Where Symfony + API Platform Would Be the Better Choice

If the **primary goal is the API** — making this app a headless backend with a separate frontend consuming API Platform endpoints — then Symfony makes more sense. API Platform's auto-generated CRUD, JSON-LD, Hydra, and OpenAPI generation are genuinely excellent and hard to replicate elsewhere. But the API here is a secondary concern layered on top of a server-rendered web app. The existing API endpoints are also quite custom (gameplay tracking, filtered game lists, spirit scoring) — they don't map cleanly to simple CRUD, which is where API Platform shines most.

### The Third Option: Slim

If the goal is a **lower-risk strangler fig migration** — keep the existing code running while gradually replacing pieces — Slim is worth considering as a first step. It's a thin routing + middleware layer that can wrap the existing `?view=` dispatch logic almost unchanged, then let you replace individual routes with proper controllers over time, without committing to either Laravel or Symfony's full conventions upfront.

### Summary

| Framework     | Best if...                                                                                                                          |
| :------------ | :---------------------------------------------------------------------------------------------------------------------------------- |
| **Laravel**   | You want a pragmatic, full-stack migration with the gentlest learning curve and the most built-in coverage of this app's needs      |
| **Symfony**   | The API layer is the primary goal and you plan to invest in API Platform's full capabilities                                        |
| **Slim**      | You want to de-risk the migration by wrapping existing code first before committing to a full framework                             |

For this specific app — server-rendered tournament management with a secondary API layer, complex domain queries, and no existing framework expertise in the codebase — **Laravel** is the pragmatic choice.

---

## Migration Plan (Laravel)

### Phase 1: Foundation

- **Introduce Composer** and autoloading (PSR-4). No code changes yet — just add the infrastructure.
- **Add Laravel** as the application framework. The existing `?view=` router gets replaced by Laravel's routing component and controllers.
- **Replace globals** with Laravel's service container. The database connection becomes a Laravel DB service; config constants become `config/*.php` values.
- **Replace `DBQuery()` family** with Laravel's query builder or Eloquent. This is the largest mechanical effort — every query in every lib/ file needs touching.
- **Replace `include $viewPath`** with Blade templates. Every `$html .=` string in every page file becomes a Blade template.

### Phase 2: Domain Layer

- Convert `lib/*.functions.php` into **Laravel services** (e.g., `GameService`, `SeasonService`) with proper dependency injection.
- Map the database schema to **Eloquent models** (`Game`, `Team`, `Player`, `Season`, `Pool`, etc. — roughly 15–20 models based on the table structure).
- The `upgrade_db.php` migration history gets replaced with **Laravel Migrations**.

### Phase 3: API

- Replace the existing custom API in `api/v1/router.php` with Laravel API controllers and resource classes.
- Token auth and rate limiting are replaced with **Laravel Sanctum** and Laravel's built-in rate limiting — roughly 200 lines of custom plumbing that disappears.
- API responses are standardised via Laravel API Resources, generating OpenAPI-compatible output.

### Phase 4: UI & Localization

- Laravel's Translation component replaces PHP gettext. `.po` files can be converted to Laravel's JSON/PHP format, or kept as-is via a community gettext package.
- The `cust/` skin system maps to Blade's component and layout inheritance.
- The mobile/scorekeeper pages become Laravel controllers with separate Blade templates.

### What Makes This Hard

- **The query layer is huge** — `lib/game.functions.php` alone is ~1000 lines of raw SQL. There are 20+ lib files. Rewriting these as Eloquent models or query builder calls is the most labor-intensive part.
- **HTML-in-PHP is pervasive** — every page file mixes controller logic and view output. Extracting these into Blade templates is tedious but mechanical.
- **No tests** — there is nothing to validate the migration against. Integration tests should be written *before* migrating to catch regressions.
- **Schema is well-evolved** — 81 upgrade steps means Laravel Migrations needs to start from the current schema, not replay history. The baseline migration needs careful construction.
- **The `?view=` URL scheme** — existing links and bookmarks all use `?view=admin/editgame` style URLs. You would need to decide whether to maintain URL compatibility via route aliases or accept a URL change.

### Realistic Scope

A full migration for a codebase this size (50+ lib files, 80+ page files, an API layer) is a **6–12 month project** for a small team, depending on how much of the existing SQL is rewritten vs. wrapped in query builder calls. A pragmatic approach:

1. Start with Composer + Laravel routing as a shell around the existing code (strangler fig pattern)
2. Migrate the API layer first — it is already isolated in `api/`
3. Gradually move page controllers into Laravel controllers one section at a time (`admin/`, then `user/`, then public pages)
4. Replace raw SQL with Eloquent/query builder as you touch each area, rather than all at once
