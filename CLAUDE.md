# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Ultiorganizer is a PHP web application for Ultimate frisbee tournament score keeping. It manages tournaments, teams, players, games, standings, spirit scoring, reservations, and player accreditation.

## Development setup

Requires PHP 8.3+ with mysqli, mbstring (required), gettext, curl, gd (recommended) and MariaDB 10.11+.

**Docker-based local development:**
```bash
docker network create ultiorganizer-net

docker run --detach --name=ultiorganizer-db --network ultiorganizer-net \
  --env "MYSQL_ROOT_PASSWORD=<password>" mariadb:10.11

# Create user (see README for full commands)

docker run --network ultiorganizer-net --name=ultiorganizer \
  --publish 8080:80 --volume "$PWD":/var/www/html --detach php:8.3-apache

docker exec ultiorganizer sh -c 'apt-get update && apt-get install -y libpng-dev && \
  docker-php-ext-install mysqli gettext gd mbstring'
```

Then visit http://localhost:8080/install.php to complete setup.

There is no automated test suite — verify changes by running the app and exercising the relevant page(s). If making UI changes, verify on both desktop and mobile layouts.

## Architecture

**Request routing:** `index.php` is the sole entry point. Pages are selected via `?view=path/to/page` (e.g., `?view=admin/editgame`). The view parameter maps to a PHP file; `resolveViewPath()` prevents directory traversal.

**Directory structure:**
- `lib/` — All SQL queries and shared utilities. SQL must not appear elsewhere.
- `admin/` — Admin-only pages (series/event admins).
- `user/` — Logged-in user pages (teams, results, profiles).
- `mobile/` — Small-screen device pages.
- `scorekeeper/` — Touchscreen-optimized pages for live scoring.
- `api/` — RESTful HTTP API under `/api/v1/`, documented via OpenAPI in `api/openapi.json`.
- `cust/` — Skins. `slkl` is the actively maintained production skin (ultimate.fi).
- `locale/` — Gettext translations (`en_GB.utf8`, `fi_FI.utf8`).
- `sql/` — Base schema (`ultiorganizer.sql`) and versioned upgrade functions (`upgrade_db.php`).
- `plugins/` — Optional admin tools; normal operation does not depend on them.
- `conf/` — Server config. Avoid touching unless required; keep writable only during install.

**Database access pattern:** Use `DBQuery()`, `DBQueryToRow()`, `DBQueryToArray()`, `DBQueryToValue()` via the functions in `lib/*.functions.php`. All SQL belongs in `lib/`.

**Database upgrades:** Schema versioning is managed by `DB_VERSION` in `lib/database.php` (currently 81). Add a new `upgradeNN()` function in `sql/upgrade_db.php` and bump `DB_VERSION` when adding schema changes. `CheckDB()` runs upgrades automatically on startup.

**Authentication:** Session-based (`$_SESSION['uid']`). Passwords use bcrypt via `password_hash()` with automatic upgrade from legacy MD5 on login.

**Localization:** Gettext with `_()` and `U_()` wrappers. Keep edits ASCII unless the file already uses Unicode.

**Page rendering:** Pages call `pageTop()`, `contentStart()`, `leftMenu()`, `pageEnd()` (or `showPage()` / `showPrintablePage()`). Templates are customizable via `cust/{CUSTOMIZATIONS}/`.

**API design:** JSON only — no HTML responses. Use consistent `{ status, data, error }` payloads with appropriate HTTP status codes (200, 400, 401, 404, 429). Token auth with rate limiting keyed by token + IP (returns 429 + `Retry-After`). Data access goes through `lib/` functions; normalization/filtering lives in `api/`. OpenAPI documentation lives in `api/openapi.json`.

## Code conventions

- All SQL statements belong in `lib/`.
- New pages use the `?view=...` routing pattern.
- Prefer small, focused changes.
- Avoid large refactors unless explicitly requested.
