# Hybrid NestJS Common Infrastructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add shared NestJS configuration, JSON logging, and DTO validation, plus app-scoped PostgreSQL and MongoDB connections and shared date processing dependency.

**Architecture:** Add a Nest library at `libs/common` and apply its module and bootstrap helper to all six apps. Configure `assets` with MongoDB and `ledger` with PostgreSQL; leave the other apps without database connections.

**Tech Stack:** NestJS 11, TypeScript, `@nestjs/config`, `nestjs-pino`, `class-validator`, `class-transformer`, `date-fns`, `@nestjs/typeorm`, TypeORM, `pg`, `@nestjs/mongoose`, and Mongoose.

**Spec:** `docs/superpowers/specs/2026-12-28-hybrid-common-nest-design.md`

## Global Constraints

- MongoDB is intended for flexible global and home-asset data; PostgreSQL is intended for financial and other strongly relational data.
- `assets` is the initial MongoDB owner; `ledger` is the initial PostgreSQL owner.
- Use `DATABASE_URL` for PostgreSQL, `MONGODB_URI` for MongoDB, and optional `LOG_LEVEL` for logging.
- Set TypeORM `synchronize: false`.
- Keep database domain entities and schemas in their owning apps.
- Do not add database connections to apps without established data ownership.
- Keep existing routes, global prefixes, and port configuration unchanged.

## Review Focus

- A missing or blank `DATABASE_URL` or `MONGODB_URI` must fail configuration before attempting to connect; test both option factories with absent and blank values in Task 3.
- A DTO with a valid numeric string must be transformed to its declared numeric type; test in Task 2.
- Unknown DTO properties must be stripped by the global whitelist pipe; test in Task 2.
- Invalid DTO values must be rejected rather than reaching a controller; test in Task 2.
- PostgreSQL options must never enable automatic schema synchronization; test in Task 3.

---

### Task 1: Install Dependencies and Register the Common Library

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `nest-cli.json`
- Modify: `tsconfig.json`
- Create: `libs/common/tsconfig.lib.json`
- Create: `libs/common/src/common.module.ts`
- Create: `libs/common/src/configure-common-app.ts`
- Create: `libs/common/src/index.ts`
- Test: `libs/common/src/configure-common-app.spec.ts`
- Remove generated placeholders: `libs/common/src/common.service.ts`, `libs/common/src/common.service.spec.ts`

**Interfaces:**
- Produces: `CommonModule`, exported from `@app/common`.
- Produces: `configureCommonApp(app: Pick<INestApplication, 'get' | 'useLogger' | 'useGlobalPipes'>): void`, exported from `@app/common`.

- [ ] **Step 1: Add the shared and persistence packages**

Run:

```bash
npm install @nestjs/config@^4.0.4 nestjs-pino class-validator class-transformer date-fns @nestjs/typeorm@^11.0.3 typeorm@^0.3.31 pg @nestjs/mongoose@^11.0.4 mongoose@^9
```

- [ ] **Step 2: Generate the Nest library scaffold**

Run:

```bash
./node_modules/.bin/schematics @nestjs/schematics:library --name=common --prefix=@app --source-root=apps/prp-core/src --dry-run=false
```

Configure the library alias as `@app/common` in the root TypeScript configuration and confirm the generated library project is registered in `nest-cli.json`. The schematic creates a placeholder service and spec; remove those after the focused helper test is red. Add `libs/` to the Jest `roots` array alongside `apps/` so common-library tests are discoverable.

- [ ] **Step 3: Write common bootstrap and validation tests**

In `libs/common/src/configure-common-app.spec.ts`, verify `configureCommonApp` installs a Pino `Logger` from the app's DI container. Capture its `ValidationPipe` and assert that a decorated DTO's numeric string transforms to a number, an unknown property is stripped, and an invalid value is rejected.

- [ ] **Step 4: Run the focused tests to verify they fail**

Run: `npx jest libs/common/src/configure-common-app.spec.ts --runInBand`

Expected: FAIL because the common module and bootstrap helper are not implemented.

- [ ] **Step 5: Implement and export shared setup**

Implement `CommonModule` with globally available `ConfigModule` and `LoggerModule`. Configure Pino with JSON output and `LOG_LEVEL` defaulting to `info`. Implement `configureCommonApp(app: Pick<INestApplication, 'get' | 'useLogger' | 'useGlobalPipes'>): void` to install the injected Pino logger and `new ValidationPipe({ transform: true, whitelist: true })`. Export `CommonModule` and the helper from `libs/common/src/index.ts`.

- [ ] **Step 6: Run the focused tests and library build**

Run: `npx jest libs/common/src/configure-common-app.spec.ts --runInBand`

Expected: PASS.

Run: `npx nest build common`

Expected: The common library builds successfully.

### Task 2: Apply Common Setup to Every Application

**Files:**
- Modify: `apps/assets/src/assets.module.ts`
- Modify: `apps/assets/src/main.ts`
- Modify: `apps/auth/src/auth.module.ts`
- Modify: `apps/auth/src/main.ts`
- Modify: `apps/calendar/src/calendar.module.ts`
- Modify: `apps/calendar/src/main.ts`
- Modify: `apps/ledger/src/ledger.module.ts`
- Modify: `apps/ledger/src/main.ts`
- Modify: `apps/prp-core/src/app.module.ts`
- Modify: `apps/prp-core/src/main.ts`
- Modify: `apps/task/src/task.module.ts`
- Modify: `apps/task/src/main.ts`

**Interfaces:**
- Consumes: `CommonModule` and `configureCommonApp(app: Pick<INestApplication, 'get' | 'useLogger' | 'useGlobalPipes'>): void` from `@app/common`.

- [ ] **Step 1: Wire common setup into every app**

Import `CommonModule` from `@app/common` in each app module. In each `main.ts`, create the Nest app with `{ bufferLogs: true }`, call `configureCommonApp(app)`, then preserve its existing prefix and port/listen behavior.

- [ ] **Step 2: Run common and existing app tests**

Run: `npx jest --runInBand`

Expected: All unit tests pass, including validation transformation, whitelisting, and rejection cases.

### Task 3: Add App-Scoped Database Connections

**Files:**
- Modify: `.github/copilot-instructions.md`
- Create: `apps/assets/src/mongo.options.ts`
- Create: `apps/assets/src/mongo.options.spec.ts`
- Create: `apps/assets/src/assets-persistence.module.ts`
- Modify: `apps/assets/src/assets.module.ts`
- Modify: `apps/assets/test/app.e2e-spec.ts`
- Modify: `apps/assets/test/jest-e2e.json`
- Modify: `apps/auth/test/app.e2e-spec.ts`
- Modify: `apps/auth/test/jest-e2e.json`
- Modify: `apps/calendar/test/app.e2e-spec.ts`
- Modify: `apps/calendar/test/jest-e2e.json`
- Create: `apps/ledger/src/postgres.options.ts`
- Create: `apps/ledger/src/postgres.options.spec.ts`
- Create: `apps/ledger/src/ledger-persistence.module.ts`
- Modify: `apps/ledger/src/ledger.module.ts`
- Modify: `apps/ledger/test/app.e2e-spec.ts`
- Modify: `apps/ledger/test/jest-e2e.json`
- Modify: `apps/task/test/app.e2e-spec.ts`
- Modify: `apps/prp-core/test/jest-e2e.json`
- Modify: `apps/task/test/jest-e2e.json`

**Interfaces:**
- Produces: `getMongoOptions(config: ConfigService): MongooseModuleOptions` in `apps/assets/src/mongo.options.ts`.
- Produces: `getPostgresOptions(config: ConfigService): TypeOrmModuleOptions` in `apps/ledger/src/postgres.options.ts`.
- Both option factories use `ConfigService.getOrThrow` for their required URI.

- [ ] **Step 1: Write database configuration tests**

In the Mongo options spec, assert `MONGODB_URI` becomes the Mongoose `uri` and missing or blank configuration throws. In the PostgreSQL options spec, assert `DATABASE_URL` becomes the TypeORM `url`, `synchronize` is `false`, and missing or blank configuration throws.

- [ ] **Step 2: Run the configuration tests to verify they fail**

Run: `npx jest apps/assets/src/mongo.options.spec.ts apps/ledger/src/postgres.options.spec.ts --runInBand`

Expected: FAIL because the option factories do not exist.

- [ ] **Step 3: Implement and register database options**

Implement the two option factories, rejecting blank URIs with an explicit configuration error. Register each connection in its app-specific `AssetsPersistenceModule` or `LedgerPersistenceModule`; import those modules in `AssetsModule` and `LedgerModule`. Use `MongooseModule.forRootAsync` with `getMongoOptions`, and `TypeOrmModule.forRootAsync` with `getPostgresOptions` and `autoLoadEntities: true`. Do not register either database module in other apps or add entities/schemas.

- [ ] **Step 4: Keep app e2e tests independent of live databases**

In the assets and ledger e2e specs, replace the respective persistence submodule with an empty test module through `overrideModule(...).useModule(...)`, preserving the HTTP route assertions without a database server.
In the auth, calendar, task, assets, and ledger e2e specs, use the callable default Supertest import (`import request from 'supertest'`) to match the working `prp-core` e2e spec.
Add `moduleNameMapper` for `@app/common` to all six per-app Jest e2e configs, resolving to `<rootDir>/../../../libs/common/src/$1`.

- [ ] **Step 5: Run focused configuration and owning-app e2e tests**

Run: `npx jest apps/assets/src/mongo.options.spec.ts apps/ledger/src/postgres.options.spec.ts --runInBand`

Expected: PASS for URI mapping, missing-variable errors, and disabled TypeORM synchronization.

Run the e2e tests with each of the six `apps/<name>/test/jest-e2e.json` configs.

Expected: All six existing route e2e tests pass; assets and ledger run without live databases.

- [ ] **Step 6: Verify all monorepo projects**

Run: `npm run build`

Expected: The default `prp-core` application compiles with its common library dependency.

Run: `npx nest build common && npx nest build assets && npx nest build auth && npx nest build calendar && npx nest build ledger && npx nest build prp-core && npx nest build task`

Expected: All six Nest applications and the common library compile.

Run: `npx jest --runInBand`

Expected: All unit tests pass.

Update `.github/copilot-instructions.md` to describe `libs/common`, the assets/Mongo and ledger/PostgreSQL ownership, and that `npm run build` targets only the default app while project builds are invoked separately.
