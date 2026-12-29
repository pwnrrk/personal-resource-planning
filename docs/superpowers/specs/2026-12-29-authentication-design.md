# Authentication Feature Design

## Intent and why

Add JWT authentication to the NestJS monorepo and make every backend route protected by default. The system needs users to authenticate, renew short-lived access, revoke refresh sessions, and keep credentials out of application responses.

## Goals

- Add registration, login, access-token refresh, logout, and authenticated account lookup routes under `/v1/auth`.
- Use short-lived JWT access tokens and longer-lived JWT refresh tokens.
- Persist user accounts and refresh sessions in PostgreSQL.
- Hash passwords and refresh-token values at rest.
- Apply authentication to every backend application by default.
- Provide an explicit public-route decorator for authentication endpoints that must remain reachable.

## Non-goals

- No frontend login or account UI.
- No OAuth/social login.
- No password-reset, email verification, MFA, or organization-level authorization.
- No migration of unrelated database domains into the auth application.

## Anti-goals

- Do not store plaintext passwords or reusable refresh tokens.
- Do not expose authorization data or token secrets in response bodies or logs.
- Do not leave an application route protected only by convention or documentation.

## Constraints

- NestJS 11, strict null checks, and the existing CommonModule.
- Existing domain applications use independent global `/v1/<domain>` prefixes.
- PostgreSQL is already a supported persistence choice through TypeORM.
- Auth secrets and database settings must come from environment variables.

## Approaches

1. **PostgreSQL-backed auth module (selected):** persist users and hashed refresh sessions, rotate refresh tokens, and revoke sessions during logout or reuse detection.
2. Stateless refresh tokens: simpler, but cannot revoke or rotate sessions reliably.
3. In-memory sessions: useful only for a throwaway prototype and unsafe across restarts or application replicas.

PostgreSQL is selected because the approved requirement needs durable users and revocable refresh sessions.

## Design

- Create shared JWT guard and `@Public()` decorator infrastructure in `libs/common`.
- Register `APP_GUARD` in each backend application, with auth endpoints marked public where needed.
- The auth application owns a dedicated PostgreSQL TypeORM persistence module, user entity, refresh-session entity, password hashing, and JWT issuance.
- Access tokens expire in 15 minutes by default and refresh tokens expire in 7 days by default.
- Store only a cryptographic hash of each refresh-token identifier/session value.
- Refresh rotates the session: invalidate the presented session and issue a replacement; reuse of an invalid session rejects the request and revokes the user's remaining sessions.
- Logout revokes the presented refresh session.
- Account lookup derives identity from the validated access token rather than accepting a user ID from the request.
- Environment variables include `AUTH_DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and optional access/refresh TTL values.
- Replace placeholder auth unit and e2e coverage with focused tests for registration, login, guard behavior, refresh rotation, logout, and invalid credentials.
