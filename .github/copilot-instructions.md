# Personal Resource Planning

## Build and run

- Install dependencies with `npm install`.
- Build the default `prp-core` application: `npm run build`.
- Build one project: `npx nest build <project-name>`, for example `npx nest build task`.
- Build all projects: `npx nest build common && npx nest build assets && npx nest build auth && npx nest build calendar && npx nest build ledger && npx nest build prp-core && npx nest build task`.
- Run the default application: `npm run start` or `npm run start:dev`.
- Run one application: `npx nest start <app-name>` or `npx nest start <app-name> --watch`.
- Production entry points are emitted under `dist/apps/<app-name>/main.js`; the production script currently targets `dist/apps/prp-core/main`.

Registered applications are `prp-core`, `assets`, `auth`, `calendar`, `ledger`, and `task`. The `common` Nest library is also registered in `nest-cli.json`.

## Tests and lint

- Run all unit tests: `npm test -- --runInBand`.
- Run one unit test file: `npx jest apps/task/src/task.controller.spec.ts --runInBand`.
- Run unit tests in watch mode: `npm run test:watch`.
- Run coverage: `npm run test:cov`.
- Debug Jest: `npm run test:debug`.
- Run the configured root e2e suite: `npm run test:e2e`.
- Run an application's e2e suite directly: `npx jest --config apps/task/test/jest-e2e.json --runInBand`.
- Format source files: `npm run format`.
- Run ESLint: `npm run lint`. This script applies fixes with `--fix`.

Jest treats `*.spec.ts` under `apps/` and `libs/` as unit tests. Each application also has `test/app.e2e-spec.ts` and its own `test/jest-e2e.json`.

## Architecture

This is an npm-managed NestJS monorepo configured through `nest-cli.json`:

- `apps/prp-core/src` is the default/root Nest application; `assets`, `auth`, `calendar`, `ledger`, and `task` are independently runnable applications.
- Each application follows the Nest module layout: `main.ts` bootstraps it, `<name>.module.ts` declares controllers/providers, `*.controller.ts` owns HTTP routes, and `*.service.ts` contains application logic.
- `libs/common` is the shared Nest library. Its `CommonModule` provides global configuration and Pino JSON logging; `configureCommonApp` installs Pino as the Nest logger and applies the global transforming/whitelisting validation pipe in every application bootstrap.
- `date-fns` is the shared date utility dependency.
- `assets` owns MongoDB configuration through `AssetsPersistenceModule` and requires `MONGODB_URI`. `ledger` owns PostgreSQL configuration through `LedgerPersistenceModule` and requires `DATABASE_URL`; TypeORM `synchronize` stays disabled. Do not connect other apps to these databases without a domain requirement.
- Each application has a separate `tsconfig.app.json`; build output goes to `dist/apps/<app-name>`.
- The domain applications add `/v1/<domain>` as a global route prefix. `prp-core` currently has no global prefix.
- Application mains listen on `PORT` or `port` environment variables and otherwise default to port 3000, so running multiple applications needs distinct ports.

## Repository conventions

- Use the existing NestJS dependency-injection pattern: modules register controllers and providers, and controllers receive services through constructor injection.
- Use decorators for HTTP routes and keep route path composition aligned with the application's global prefix.
- Preserve application boundaries; put reusable Nest infrastructure in `libs/common`, and keep domain entities/schemas and persistence wiring in their owning apps.
- Unit specs use Nest's `Test.createTestingModule` and compile a module containing the controller and providers under test.
- E2E specs create a Nest application from the app module, initialize it, exercise it with Supertest, and close it in `afterEach`.
- TypeScript is strict about null checks but otherwise permissive in the root config (for example, `noImplicitAny` is disabled). Experimental decorators and decorator metadata are enabled.
- Prettier uses single quotes and trailing commas; ESLint combines TypeScript type-aware rules with Prettier and warns instead of failing for floating promises and unsafe arguments.
