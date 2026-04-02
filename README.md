# Ultiorganizer

A web application for online score keeping and management of Ultimate frisbee tournaments. Originally from [ktolonen/ultiorganizer](https://github.com/ktolonen/ultiorganizer). For more on the sport visit [wfdf.org](https://www.wfdf.org).

This repository contains two separate applications:

| Directory | Description                                                      |
| :-------- | :--------------------------------------------------------------- |
| `php/`    | The original PHP application — production-ready, fully featured  |
| `nuxt/`   | A modern rewrite in Nuxt 3 — in active development               |

---

## `nuxt/` — Modern Rewrite

A ground-up rewrite on a modern stack. See [LEGACY-REWRITE-PLAN.md](LEGACY-REWRITE-PLAN.md) for the phased build plan and [LEGACY-FUNCTIONALITY.md](LEGACY-FUNCTIONALITY.md) for the full feature scope being ported.

### Stack

| Layer                | Technology                  |
| :------------------- | :-------------------------- |
| Full-stack framework | Nuxt 3 (Vue 3 + TypeScript) |
| Database ORM         | Prisma                      |
| Database             | PostgreSQL 15+              |
| Bracket diagram      | Vue Flow                    |
| Unit tests           | Vitest                      |

### Key directories

| Path           | Purpose                                                                      |
| :------------- | :--------------------------------------------------------------------------- |
| `src/engine/`  | Pure TypeScript domain logic (standings, brackets, Swiss draw) — no framework coupling |
| `tests/engine/`| Unit tests for domain logic (no DB or HTTP required)                         |
| `server/api/`  | Nuxt server routes (REST API)                                                |
| `prisma/`      | Prisma schema and migrations                                                 |
| `pages/`       | Nuxt file-based routing                                                      |
| `components/`  | Vue components                                                               |
| `composables/` | Shared Vue composables                                                       |

### Local development

**Prerequisites:** Node.js 20+, PostgreSQL 15+

```bash
cd nuxt
npm install
```

Create a `.env` file:

```env
DATABASE_URL="postgresql://ultiorganizer:ultiorganizer@localhost:5432/ultiorganizer_new"
```

Then:

```bash
npm run db:migrate   # apply schema and generate Prisma client
npm run dev          # start dev server at http://localhost:3000
```

### Available scripts

| Script                  | Description                                       |
| :---------------------- | :------------------------------------------------ |
| `npm run dev`           | Start development server at http://localhost:3000 |
| `npm test`              | Run unit tests (no database required)             |
| `npm run test:watch`    | Run tests in watch mode                           |
| `npm run test:coverage` | Run tests with coverage report                    |
| `npm run build`         | Build for production                              |
| `npm run preview`       | Preview the production build locally              |
| `npm run db:migrate`    | Apply schema migrations and generate Prisma client|
| `npm run db:push`       | Push schema changes without creating a migration  |
| `npm run db:studio`     | Open Prisma Studio (visual database browser)      |
| `npm run db:generate`   | Regenerate Prisma client after schema changes     |

### Running tests

The unit test suite covers the tournament engine and requires no database:

```bash
npm test
```

To run a specific file:

```bash
npx vitest run tests/engine/round-robin/standings.test.ts
```

---

## `php/` — Legacy PHP Application

The original Ultiorganizer. It is a PHP 8.3 + MariaDB 10.11 web application with a full admin UI, HTTP API, localization, and support for multiple skins.

### Features

- Tournament and season management
- Division, pool, and game scheduling
- Live scoring (touchscreen scorekeeper UI)
- Team and player registration, player accreditation
- Spirit scoring
- Round-robin, playoff, Swiss draw, and cross-match pool formats
- RESTful JSON API (`api/v1/`) with token auth and rate limiting
- Finnish and English localization
- Mobile-friendly UI

### Key directories

| Path          | Purpose                                                                       |
| :------------ | :---------------------------------------------------------------------------- |
| `index.php`   | Sole entry point; pages are selected via `?view=path/to/page`                 |
| `lib/`        | All SQL queries and shared utilities — SQL must not appear elsewhere          |
| `admin/`      | Admin-only pages (series/event admins)                                        |
| `user/`       | Logged-in user pages (teams, results, profiles)                               |
| `mobile/`     | Small-screen device pages                                                     |
| `scorekeeper/`| Touchscreen-optimized pages for live scoring                                  |
| `api/`        | RESTful HTTP API under `/api/v1/`, documented in `api/openapi.json`           |
| `cust/`       | Skins; `slkl` is the actively maintained production skin (ultimate.fi)        |
| `locale/`     | Gettext translations (`en_GB.utf8`, `fi_FI.utf8`)                            |
| `sql/`        | Base schema (`ultiorganizer.sql`) and versioned upgrade functions             |

### Local development (Docker Compose)

```bash
cd php
docker compose up -d
```

This starts the MariaDB database and Apache/PHP web server. Visit [http://localhost:8080/install.php](http://localhost:8080/install.php) to complete setup.

### Manual Docker setup

```bash
docker network create ultiorganizer-net

docker run --detach --name=ultiorganizer-db --network ultiorganizer-net \
  --env "MYSQL_ROOT_PASSWORD=<password>" mariadb:10.11

docker exec ultiorganizer-db mysql --user=root --password="<password>" \
  --execute="CREATE USER ultiorganizer IDENTIFIED BY 'ultiorganizer'"

docker exec ultiorganizer-db mysql --user=root --password="<password>" \
  --execute="GRANT ALL PRIVILEGES ON ultiorganizer.* TO ultiorganizer"

docker run --network ultiorganizer-net --name=ultiorganizer \
  --publish 8080:80 --volume "$PWD/php":/var/www/html --detach php:8.3-apache

docker exec ultiorganizer sh -c \
  'apt-get -y update && apt-get -y install zlib1g-dev libpng-dev gettext locales && \
   locale-gen en_US.UTF-8 && \
   docker-php-ext-install mysqli gettext gd mbstring && apachectl restart'
```

### HTTP API

Tokens are managed via the admin UI at `?view=admin/apitokens`.

```bash
curl -H "Authorization: Bearer YOUR_TOKEN" "https://your-host/api/v1/seasons"
curl -H "Authorization: Bearer YOUR_TOKEN" "https://your-host/api/v1/teams?season=2025"
curl -H "Authorization: Bearer YOUR_TOKEN" "https://your-host/api/v1/divisions?season=2025"
curl -H "Authorization: Bearer YOUR_TOKEN" "https://your-host/api/v1/gameplay?game=123"
```

API documentation: `https://your-host/api/v1/openapi`

---

## Licence

See [COPYING.txt](COPYING.txt) and [LICENSE](LICENSE).
