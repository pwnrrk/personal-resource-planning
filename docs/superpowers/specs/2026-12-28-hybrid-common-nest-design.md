# Hybrid NestJS common infrastructure design

## Intent

Prepare the NestJS monorepo for common cross-cutting concerns and a hybrid PostgreSQL/MongoDB data layer. MongoDB is intended for flexible global and home-asset data; PostgreSQL is intended for financial and other strongly relational data.

## Goals

- Add shared Nest infrastructure for structured Pino JSON logging and class-based request validation.
- Add `date-fns` as the shared date-processing library.
- Configure PostgreSQL for the `ledger` app and MongoDB for the `assets` app, without connecting unrelated apps to either database.
- Read connection settings from environment configuration and fail startup clearly when a required connection string is missing.
- Keep domain entities and schemas owned by their respective apps.

## Non-goals

- Define financial, asset, or global-data schemas, repositories, or CRUD endpoints.
- Add database migrations, seed data, containers, or deployment configuration.
- Connect all apps to both databases or select a database for apps without an established domain need.

## Constraints and calls

- The repo is a Nest CLI monorepo with independently bootstrapped apps and no shared library yet. Introduce a Nest library under `libs/common` and register it in `nest-cli.json`.
- Add `@nestjs/config` for environment-backed configuration.
- Use TypeORM with `@nestjs/typeorm` and `pg` for PostgreSQL; set `synchronize: false` so schema changes are not applied implicitly.
- Use `@nestjs/mongoose` and `mongoose` for MongoDB.
- Select Nest 11-compatible integration package majors to match the existing NestJS 11 and CommonJS Jest setup.
- Use `nestjs-pino` for structured JSON logging, `class-validator` and `class-transformer` with a global transforming/whitelisting `ValidationPipe`, and `date-fns` for date operations.
- Keep Pino JSON output as the default; no pretty-print transport is added.
- Use `DATABASE_URL` for PostgreSQL, `MONGODB_URI` for MongoDB, and optional `LOG_LEVEL` for logging.
- `assets` is the initial MongoDB owner; `ledger` is the initial PostgreSQL owner. Other apps, including `prp-core`, remain unconnected until their data ownership is defined.
- Existing app routes, global prefixes, and port configuration remain unchanged.
- Common logging/validation setup is applied consistently in all app bootstraps; database modules are imported only by their owning apps.

## Approaches considered

1. **Shared utilities plus per-app database ownership (recommended):** centralize cross-cutting Nest setup in `libs/common`, while the assets and ledger apps own their respective database integrations. This avoids repeated setup while keeping service connectivity isolated.
2. **Connect both databases in a shared module used by every app:** provides one uniform import but couples every service to both databases and requires both connection settings everywhere.
3. **Install dependencies only:** minimizes initial wiring but leaves duplicated setup and no common logging, validation, or database configuration.

The selected approach is the first: it matches the planned data responsibilities and existing independently runnable app structure without introducing unused database connections.

## Builder decisions

- Put cross-cutting logging, configuration, and app-wide validation setup in `libs/common`; keep TypeORM/Mongoose connection configuration in `ledger` and `assets` respectively.
- Isolate each app's connection registration in a persistence submodule so its existing e2e suite can replace that module without requiring a live database.
- Use strict required connection strings for the two owning apps; do not silently skip unavailable database configuration.
- Do not add date utility wrappers until a concrete shared date policy or operation requires one.
