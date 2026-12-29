# Secret Vault Common Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Initialize the generated `secret-vault` Nest app with the shared common module and bootstrap behavior.

**Architecture:** Match the existing domain apps by importing `CommonModule` in `SecretVaultModule` and calling `configureCommonApp` during bootstrap. Apply `/v1/secret-vault` as the global route prefix.

**Tech Stack:** NestJS 11, TypeScript, Jest, Supertest.

**Spec:** `docs/superpowers/specs/2026-12-29-secret-vault-common-setup-design.md`

## Global Constraints

- Preserve the generated controller/service and existing `secret-vault` project name.
- Keep the existing default port behavior.
- Do not add vault-specific behavior or persistence.

## Review Focus

- The common logger provider must be available when `configureCommonApp` runs; the e2e setup calls it and would fail if `CommonModule` is missing.
- The root route must move under `/v1/secret-vault`; the e2e request asserts the exact path.
- App bootstrap must retain the existing port expression; the project build checks its type and compilation.

---

### Task 1: Wire common infrastructure into secret-vault

**Files:**
- Modify: `apps/secret-vault/src/secret-vault.module.ts`
- Modify: `apps/secret-vault/src/main.ts`
- Modify: `apps/secret-vault/test/app.e2e-spec.ts`
- Modify: `apps/secret-vault/test/jest-e2e.json`

**Interfaces:**
- Consumes: `CommonModule` and `configureCommonApp` exported by `@app/common`.
- Produces: `SecretVaultModule` imports `CommonModule`; bootstrap configures common app behavior and `/v1/secret-vault`.

- [x] **Step 1: Update e2e alias resolution and model the shared bootstrap setup**

In `apps/secret-vault/test/jest-e2e.json`, add the `@app/common` module mapping used by the task app's e2e config. In `apps/secret-vault/test/app.e2e-spec.ts`, use the default Supertest import used by the task app's e2e test, import `configureCommonApp`, call it after creating the Nest application, set the global prefix to `/v1/secret-vault`, and change the GET request to `/v1/secret-vault`.

- [x] **Step 2: Run the e2e test to verify the missing common provider fails**

Run: `npx jest --config apps/secret-vault/test/jest-e2e.json --runInBand`
Expected: FAIL because `SecretVaultModule` does not yet import `CommonModule`, so `configureCommonApp` cannot resolve the Pino `Logger`.

- [x] **Step 3: Add `CommonModule` to the app module**

In `apps/secret-vault/src/secret-vault.module.ts`, import `CommonModule` from `@app/common` and include it in the module `imports`.

- [x] **Step 4: Configure common bootstrap and route prefix**

In `apps/secret-vault/src/main.ts`, create the app with `{ bufferLogs: true }`, call `configureCommonApp(app)`, set the prefix to `/v1/secret-vault`, then keep the existing `process.env.port ?? 3000` listen behavior.

- [x] **Step 5: Run focused verification**

Run: `npx jest --config apps/secret-vault/test/jest-e2e.json --runInBand && npx nest build secret-vault`
Expected: The e2e request to `/v1/secret-vault` passes and the app builds successfully.
