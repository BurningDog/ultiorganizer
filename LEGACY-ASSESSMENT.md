# Codebase Assessment

## Architecture & Patterns

This is **entirely procedural PHP** — no namespaces, no autoloading, no PSR standards, no dependency injection, no OOP outside two minor utility classes. The architecture follows a consistent but informal pattern:

- **Routing**: `index.php` + `?view=` query parameter dispatching to included PHP files
- **Data layer**: All SQL lives in `lib/*.functions.php`, called directly from page files
- **Rendering**: Pages build HTML strings into `$html` then pass to `showPage()` which echoes them
- **Config**: Global constants + a few `global` variables (`$mysqlconnectionref`, `$serverConf`, `$include_prefix`)

This is internally consistent code with a clear separation between SQL-in-lib and HTML-in-pages, and the conventions are followed reliably throughout.

---

## Security

| Area                | Status                                                                                                                      |
| :------------------ | :-------------------------------------------------------------------------------------------------------------------------- |
| Password hashing    | `password_hash()` with automatic MD5→bcrypt migration on login                                                              |
| SQL injection       | `DBEscapeString()` + `(int)` casting consistently applied — not prepared statements, but no obvious injection vectors found |
| Session security    | HttpOnly, SameSite=Lax, HTTPS-aware secure flag, session ID regeneration                                                    |
| Path traversal      | `resolveViewPath()` blocks `..` and validates with a regex allowlist                                                        |
| API rate limiting   | Per-token + per-IP, returns 429 + `Retry-After`                                                                             |
| Output encoding     | `utf8entities()` used in most places, but **not consistently applied everywhere**                                           |
| CSRF                | No explicit CSRF token validation visible in the router                                                                     |
| Prepared statements | Not used — string escaping only                                                                                             |

---

## Code Quality Issues

1. **Globals everywhere** — database connection, config, and session data passed via `global`, making functions hard to test or reuse
2. **`die()` for error handling** — `DBQuery()` calls `die('Failed...')` on query failure; no exceptions, no error propagation
3. **No prepared statements** — `sprintf()` + `DBEscapeString()` works, but PDO/prepared statements are safer by default
4. **Inconsistent output escaping** — not all paths through the HTML-building code escape user-controlled values
5. **Mixed concerns in lib/ functions** — some functions combine data fetching, formatting, and string assembly
6. **No test infrastructure** — nothing to catch regressions

---

## OpenAPI Accuracy: `/api/openapi.json`

The spec exists and covers the right endpoints, but has several significant inaccuracies:

| Issue                                                                                                                                          | Severity |
| :--------------------------------------------------------------------------------------------------------------------------------------------- | :------- |
| `/seasons` marked as requiring Bearer token, but implementation has no `api_require_token()` call — it is actually public                      | High     |
| `/teams` documented as returning a flat team list, but implementation actually returns divisions with teams nested inside                       | High     |
| `/games` response is missing `groupings`, `filter`, and `season_id` fields that are always returned                                           | Medium   |
| `/gameplay` response schema is a bare `"type": "object"` — the actual response has rich nested structure (goals, events, spirit, statistics, media) | Medium   |
| `division` and `series` are documented as separate parameters but are aliases in the implementation                                            | Low      |
| `/games` `filter` enum is documented, but `group` parameter has no documented allowed values                                                  | Low      |

The spec would mislead any client developer relying on it for the `/teams` endpoint or for understanding auth requirements on `/seasons`.

---

## Migrating to Symfony + API Platform

This is a substantial migration — the codebase has ~50 lib/ function files, ~80 page files, a custom rendering layer, gettext i18n, an existing API, and an 81-version schema history.

### Phase 1: Foundation

- **Introduce Composer** and autoloading (PSR-4). No code changes yet — just add the infrastructure.
- **Add Symfony** as the application framework. The existing `?view=` router gets replaced by Symfony's routing component and controllers.
- **Replace globals** with Symfony's service container. The database connection becomes a Doctrine DBAL service; config constants become `services.yaml` parameters.
- **Replace `DBQuery()` family** with Doctrine DBAL (or Doctrine ORM if you want full entity mapping). This is the largest mechanical effort — every query in every lib/ file needs touching.
- **Replace `include $viewPath`** with Twig templates. Every `$html .=` string in every page file becomes a Twig template.

### Phase 2: Domain Layer

- Convert `lib/*.functions.php` into **Symfony services** (e.g., `GameService`, `SeasonService`) with proper dependency injection.
- Map the database schema to **Doctrine entities** (`Game`, `Team`, `Player`, `Season`, `Pool`, etc. — roughly 15–20 entities based on the table structure).
- The `upgrade_db.php` migration history gets replaced with **Doctrine Migrations**.

### Phase 3: API Platform

- Install API Platform on top of Symfony. Each Doctrine entity gets `#[ApiResource]` attributes.
- API Platform auto-generates CRUD endpoints, OpenAPI docs, and JSON-LD/Hydra responses.
- The existing custom API in `api/v1/router.php` gets replaced by API Platform state providers and processors — custom read logic goes into DataProvider classes.
- Token auth becomes a Symfony Guard authenticator or Security component voter.
- Rate limiting moves to a Symfony event listener or a package like `nelmio/api-doc-bundle`.

### Phase 4: UI & Localization

- Symfony's Translation component replaces PHP gettext (`.po` files can be converted to Symfony's XLIFF/YAML format, or kept as-is via Symfony's built-in gettext loader).
- The `cust/` skin system maps to Twig's theme inheritance.
- The mobile/scorekeeper pages become Symfony controllers with separate Twig templates.

### What Makes This Hard

- **The query layer is huge** — `lib/game.functions.php` alone is ~1000 lines of raw SQL. There are 20+ lib files. Rewriting these as Doctrine repositories is the most labor-intensive part.
- **HTML-in-PHP is pervasive** — every page file mixes controller logic and view output. Extracting these into Twig templates is tedious but mechanical.
- **No tests** — there is nothing to validate the migration against. Integration tests should be written *before* migrating to catch regressions.
- **Schema is well-evolved** — 81 upgrade steps means Doctrine Migrations needs to start from the current schema, not replay history. The baseline migration needs careful construction.
- **The `?view=` URL scheme** — existing links and bookmarks all use `?view=admin/editgame` style URLs. You would need to decide whether to maintain URL compatibility via Symfony routing aliases or accept a URL change.

### Realistic Scope

A full migration for a codebase this size (50+ lib files, 80+ page files, an API layer) is a **6–12 month project** for a small team, depending on how much of the existing SQL is rewritten vs. wrapped in Doctrine DBAL raw queries. A pragmatic approach:

1. Start with Composer + Symfony routing as a shell around the existing code (strangler fig pattern)
2. Migrate the API layer to API Platform first — it is already isolated in `api/`
3. Gradually move page controllers into Symfony controllers one section at a time (`admin/`, then `user/`, then public pages)
4. Replace raw SQL with Doctrine as you touch each area, rather than all at once
