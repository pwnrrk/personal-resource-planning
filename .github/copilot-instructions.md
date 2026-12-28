# Personal Resource Planning

## Build and run

- Install dependencies with `npm install`.
- Build the complete monorepo: `npm run build`.
- Build one application: `npx nest build <app-name>`, for example `npx nest build task`.
- Run the default application: `npm run start` or `npm run start:dev`.
- Run one application: `npx nest start <app-name>` or `npx nest start <app-name> --watch`.
- Production entry points are emitted under `dist/apps/<app-name>/main.js`; the production script currently targets `dist/apps/prp-core/main`.

Registered applications are `prp-core`, `auth`, `calendar`, `ledger`, and `task`. Their names and source roots come from `nest-cli.json`.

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

Jest treats `*.spec.ts` under `apps/` as unit tests. Each application also has `test/app.e2e-spec.ts` and its own `test/jest-e2e.json`.

## Architecture

This is an npm-managed NestJS monorepo configured through `nest-cli.json`:

- `apps/prp-core/src` is the default/root Nest application.
- `apps/auth`, `apps/calendar`, `apps/ledger`, and `apps/task` are independently runnable applications.
- Each application follows the Nest module layout: `main.ts` bootstraps it, `<name>.module.ts` declares controllers/providers, `*.controller.ts` owns HTTP routes, and `*.service.ts` contains application logic.
- Microservice boundaries are currently implicit in separate applications; there is no shared `libs/` package in the repository.
- Each application has a separate `tsconfig.app.json`; build output goes to `dist/apps/<app-name>`.
- The domain applications add `/v1/<domain>` as a global route prefix. `prp-core` currently has no global prefix.
- Application mains listen on `PORT` or `port` environment variables and otherwise default to port 3000, so running multiple applications needs distinct ports.

## Repository conventions

- Use the existing NestJS dependency-injection pattern: modules register controllers and providers, and controllers receive services through constructor injection.
- Use decorators for HTTP routes and keep route path composition aligned with the application's global prefix.
- Preserve each application's boundaries; place app-specific code under `apps/<app-name>/src` rather than introducing cross-app imports or shared code without an explicit shared package.
- Unit specs use Nest's `Test.createTestingModule` and compile a module containing the controller and providers under test.
- E2E specs create a Nest application from the app module, initialize it, exercise it with Supertest, and close it in `afterEach`.
- TypeScript is strict about null checks but otherwise permissive in the root config (for example, `noImplicitAny` is disabled). Experimental decorators and decorator metadata are enabled.
- Prettier uses single quotes and trailing commas; ESLint combines TypeScript type-aware rules with Prettier and warns instead of failing for floating promises and unsafe arguments.
