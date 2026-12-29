# Authentication Feature Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add PostgreSQL-backed JWT authentication and protect every backend route by default.

**Architecture:** The auth application owns TypeORM-backed users and refresh sessions, rotates hashed refresh sessions, and issues short-lived access tokens. Shared `@app/common` guard/decorator infrastructure validates access tokens and marks the auth application's public routes.

**Tech Stack:** NestJS 11, TypeORM 0.3, PostgreSQL, `@nestjs/jwt`, `@nestjs/passport`, `passport-jwt`, bcryptjs, Jest, Supertest.

**Spec:** `docs/superpowers/specs/2026-12-29-authentication-design.md`

## Global Constraints

- User passwords and refresh-token values must be stored only as cryptographic hashes.
- Access tokens default to 15 minutes; refresh tokens default to 7 days.
- Every backend application route is protected unless it is decorated `@Public()`.
- Authentication routes remain public; account lookup derives the identity from the access token.
- PostgreSQL synchronization stays disabled; the auth schema is created by a migration.
- Auth database and JWT secrets come from environment variables, never source files.
- Existing Nest module and route-prefix conventions remain unchanged.

## Review Focus

- Invalid or missing access tokens: reject protected routes with 401 and never fall through to application logic.
- Expired or reused refresh sessions: reject the request and revoke the user's remaining refresh sessions.
- Duplicate registration: reject a reused email with a stable 409 response.
- Logout with an unknown or already-revoked refresh session: return success only if it cannot disclose session existence; test it safely as idempotent.
- Public-route metadata: protected app modules must still publicize only login, register, and refresh; logout and account lookup remain protected.

---

### Task 1: Add authentication dependencies and shared guard infrastructure

**Files:**
- Create: `libs/common/src/auth/public.decorator.ts`
- Create: `libs/common/src/auth/jwt-auth.guard.ts`
- Create: `libs/common/src/auth/jwt-auth.guard.spec.ts`
- Modify: `libs/common/src/index.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Consumes: `ExecutionContext`, `Reflector`, `JwtService`
- Produces: `PUBLIC_KEY = 'public'`, `@Public()`, `JwtAuthGuard.canActivate(context: ExecutionContext): boolean | Promise<boolean>`, `AuthenticatedUser` shape `{ sub: string; email: string }`

- [ ] **Step 1: Install the auth packages**

Run: `cd personal-resource-planning && npm install @nestjs/jwt @nestjs/passport passport passport-jwt bcryptjs && npm install --save-dev @types/passport-jwt @types/bcryptjs`

Expected: package manifests include the installed runtime and type dependencies.

- [ ] **Step 2: Write the failing guard unit test**

Create `libs/common/src/auth/jwt-auth.guard.spec.ts` covering:
- public metadata bypasses JWT verification
- missing bearer token throws `UnauthorizedException`
- valid bearer token sets `request.user` to `{ sub, email }`
- invalid JWT throws `UnauthorizedException`

- [ ] **Step 3: Run the test and verify it fails**

Run: `cd personal-resource-planning && npx jest libs/common/src/auth/jwt-auth.guard.spec.ts --runInBand`

Expected: FAIL because `JwtAuthGuard` and `@Public()` do not exist.

- [ ] **Step 4: Implement shared auth infrastructure**

Add `PUBLIC_KEY`, `@Public()`, `AuthenticatedUser`, and `JwtAuthGuard`.

`JwtAuthGuard` must read `Authorization: Bearer <token>`, verify with `JWT_ACCESS_SECRET`, and set `request.user`. It must reject missing, malformed, expired, or invalid tokens with `UnauthorizedException`.

- [ ] **Step 5: Export the shared infrastructure**

Export `PUBLIC_KEY`, `Public`, `AuthenticatedUser`, and `JwtAuthGuard` from `libs/common/src/index.ts`.

- [ ] **Step 6: Run the guard test**

Run: `cd personal-resource-planning && npx jest libs/common/src/auth/jwt-auth.guard.spec.ts --runInBand`

Expected: PASS.

### Task 2: Register the guard as an application default

**Files:**
- Create: `libs/common/src/auth/jwt-auth.module.ts`
- Create: `libs/common/src/auth/jwt-auth.module.spec.ts`
- Modify: `libs/common/src/common.module.ts`
- Modify: `libs/common/src/index.ts`
- Modify: `apps/prp-core/src/app.module.ts`
- Modify: `apps/assets/src/assets.module.ts`
- Modify: `apps/auth/src/auth.module.ts`
- Modify: `apps/calendar/src/calendar.module.ts`
- Modify: `apps/ledger/src/ledger.module.ts`
- Modify: `apps/task/src/task.module.ts`
- Modify: `apps/secret-vault/src/secret-vault.module.ts`

**Interfaces:**
- Consumes: `JwtAuthGuard`, `JwtModule`, `JwtService`
- Produces: `JwtAuthModule` for global imports and `APP_GUARD` registration in every backend module

- [ ] **Step 1: Write the module test**

Test `JwtAuthModule` and each application module provider list, asserting `APP_GUARD` resolves to `JwtAuthGuard`.

- [ ] **Step 2: Run the test and verify it fails**

Run: `cd personal-resource-planning && npx jest libs/common/src/auth/jwt-auth.module.spec.ts --runInBand`

Expected: FAIL because `JwtAuthModule` and guard providers do not exist.

- [ ] **Step 3: Implement and export `JwtAuthModule`**

Create a global module that registers `JwtModule.register({ secret: process.env.JWT_ACCESS_SECRET })` and providers `{ provide: APP_GUARD, useClass: JwtAuthGuard }`.

- [ ] **Step 4: Import `JwtAuthModule` in every backend module**

Add `JwtAuthModule` beside `CommonModule` in `AppModule`, `AssetsModule`, `AuthModule`, `CalendarModule`, `LedgerModule`, `TaskModule`, and `SecretVaultModule`.

- [ ] **Step 5: Run the module test**

Run: `cd personal-resource-planning && npx jest libs/common/src/auth/jwt-auth.module.spec.ts --runInBand`

Expected: PASS.

### Task 3: Add PostgreSQL auth persistence

**Files:**
- Create: `apps/auth/src/auth-persistence.module.ts`
- Create: `apps/auth/src/user.entity.ts`
- Create: `apps/auth/src/refresh-session.entity.ts`
- Create: `apps/auth/src/migrations/20261229120000-create-auth-tables.ts`
- Create: `apps/auth/src/auth-persistence.module.spec.ts`
- Modify: `apps/auth/src/auth.module.ts`

**Interfaces:**
- Consumes: `AUTH_DATABASE_URL`
- Produces: TypeORM repositories `Repository<User>` and `Repository<RefreshSession>`
- Entities:
  - `User`: `id: string`, `email: string`, `passwordHash: string`, `createdAt: Date`, `updatedAt: Date`
  - `RefreshSession`: `id: string`, `userId: string`, `tokenHash: string`, `expiresAt: Date`, `revokedAt: Date | null`, `createdAt: Date`, `updatedAt: Date`

- [ ] **Step 1: Write persistence configuration tests**

Test that `AuthPersistenceModule` uses `AUTH_DATABASE_URL`, rejects missing configuration, disables `synchronize`, and registers `User` and `RefreshSession`.

- [ ] **Step 2: Run the test and verify it fails**

Run: `cd personal-resource-planning && npx jest apps/auth/src/auth-persistence.module.spec.ts --runInBand`

Expected: FAIL because the persistence module does not exist.

- [ ] **Step 3: Implement entities, migration, and persistence module**

Create unique normalized email, unique refresh-session token hash, foreign-key user relation, indexes for active sessions, and a migration that creates both tables. Configure `TypeOrmModule.forRootAsync` with `synchronize: false`, migrations, and `autoLoadEntities: true`.

- [ ] **Step 4: Import persistence into `AuthModule`**

Register `AuthPersistenceModule` and both feature repositories.

- [ ] **Step 5: Run the persistence test**

Run: `cd personal-resource-planning && npx jest apps/auth/src/auth-persistence.module.spec.ts --runInBand`

Expected: PASS.

### Task 4: Implement registration and login

**Files:**
- Create: `apps/auth/src/dto/register.dto.ts`
- Create: `apps/auth/src/dto/login.dto.ts`
- Create: `apps/auth/src/auth.service.spec.ts`
- Modify: `apps/auth/src/auth.service.ts`
- Modify: `apps/auth/src/auth.controller.ts`
- Modify: `apps/auth/src/auth.controller.spec.ts`

**Interfaces:**
- `register(input: RegisterDto): Promise<AuthTokens>`
- `login(input: LoginDto): Promise<AuthTokens>`
- `AuthTokens`: `{ accessToken: string; refreshToken: string }`
- `register`: email normalized lowercase/trimmed, password length at least 12
- `login`: generic `UnauthorizedException` for unknown email or invalid password

- [ ] **Step 1: Write failing service tests**

Cover registration creates a normalized user with bcrypt hash; duplicate email throws `ConflictException`; login succeeds with valid credentials; login fails without leaking whether email or password was wrong.

- [ ] **Step 2: Run tests and verify they fail**

Run: `cd personal-resource-planning && npx jest apps/auth/src/auth.service.spec.ts apps/auth/src/auth.controller.spec.ts --runInBand`

Expected: FAIL because placeholder methods replace the auth contracts.

- [ ] **Step 3: Implement DTO validation and service methods**

Use `@IsEmail`, `@MinLength(12)`, `@IsString`, and whitelist validation. Hash passwords with bcrypt cost 12. Issue access JWT payload `{ sub: user.id, email: user.email }` and a cryptographically random refresh token, storing only its SHA-256 hash.

- [ ] **Step 4: Replace placeholder controller routes**

Add `@Public()` `POST /register` and `POST /login`, using `@Body()` DTOs and returning `AuthTokens`.

- [ ] **Step 5: Run the auth tests**

Run: `cd personal-resource-planning && npx jest apps/auth/src/auth.service.spec.ts apps/auth/src/auth.controller.spec.ts --runInBand`

Expected: PASS.

### Task 5: Implement refresh, reuse detection, logout, and account lookup

**Files:**
- Create: `apps/auth/src/dto/refresh.dto.ts`
- Modify: `apps/auth/src/auth.service.ts`
- Modify: `apps/auth/src/auth.controller.ts`
- Modify: `apps/auth/src/auth.service.spec.ts`
- Modify: `apps/auth/src/auth.controller.spec.ts`

**Interfaces:**
- `refresh(refreshToken: string): Promise<AuthTokens>`
- `logout(refreshToken: string): Promise<{ loggedOut: true }>`
- `getAccount(user: AuthenticatedUser): Promise<{ id: string; email: string }>`
- `POST /refresh` is public
- `POST /logout` and `GET /me` are protected

- [ ] **Step 1: Write failing refresh and account tests**

Cover successful rotation, revoked-session rejection, reuse revokes all sessions for the user, logout is idempotent, unknown refresh token rejects, and `/me` comes from `request.user.sub`.

- [ ] **Step 2: Run tests and verify they fail**

Run: `cd personal-resource-planning && npx jest apps/auth/src/auth.service.spec.ts apps/auth/src/auth.controller.spec.ts --runInBand`

Expected: FAIL because refresh, logout, and account lookup are absent.

- [ ] **Step 3: Implement refresh-session logic**

Hash the presented refresh token for lookup. On an active unexpired session, atomically revoke it and create one replacement session. On reuse of an already revoked session, revoke every session for that user and throw `UnauthorizedException`. Logout revoke the matching session and return success.

- [ ] **Step 4: Add controller routes**

Add public `POST /refresh`, protected `POST /logout`, and protected `GET /me`. Pass `@Req() request` account identity to `getAccount`.

- [ ] **Step 5: Run auth tests**

Run: `cd personal-resource-planning && npx jest apps/auth/src/auth.service.spec.ts apps/auth/src/auth.controller.spec.ts --runInBand`

Expected: PASS.

### Task 6: Replace placeholder e2e coverage and verify builds

**Files:**
- Modify: `apps/auth/test/app.e2e-spec.ts`
- Modify: `apps/prp-core/test/app.e2e-spec.ts`
- Add focused guard assertions to each domain app e2e suite if the suite creates a full module
- Update: `personal-resource-planning/README.md`

**Interfaces:**
- Consumes: HTTP auth DTOs and configured test environment
- Produces: verified public/protected route behavior

- [ ] **Step 1: Write auth e2e tests**

Test registration, login, `/me` with access token, refresh rotation, logout, and missing/invalid access token behavior.

- [ ] **Step 2: Write default-protection e2e assertions**

For each app module, assert an otherwise public route is rejected without a bearer token and accepted with a valid access token. Confirm only auth login/register/refresh bypass the guard.

- [ ] **Step 3: Run focused e2e suites**

Run: `cd personal-resource-planning && npx jest --config apps/auth/test/jest-e2e.json --runInBand`

Expected: PASS.

Run the configured root e2e suite:

`cd personal-resource-planning && npm run test:e2e`

Expected: PASS or report the exact required test database environment only if absent.

- [ ] **Step 4: Run unit tests and builds**

Run: `cd personal-resource-planning && npm test -- --runInBand`

Expected: PASS.

Run: `cd personal-resource-planning && npx nest build common && npx nest build auth && npx nest build assets && npx nest build calendar && npx nest build ledger && npx nest build prp-core && npx nest build task`

Expected: all projects build successfully.

- [ ] **Step 5: Document environment variables**

Update `personal-resource-planning/README.md` with `AUTH_DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and optional TTL variables.
