# Secret Vault Common Setup Design

## Intent

Initialize the generated `secret-vault` Nest app with the shared infrastructure used by the other domain applications.

## Goals and constraints

- Import `CommonModule` so the app gets shared configuration and Pino logging providers.
- Call `configureCommonApp` during bootstrap to activate the shared Nest logger and global validation pipe.
- Use the domain route prefix `/v1/secret-vault`.
- Preserve the generated controller/service and existing `secret-vault` project name.
- Do not add vault-specific behavior or persistence.

## Approaches

- **Standard shared setup (chosen):** Import `CommonModule` and call `configureCommonApp` in `main.ts`. This matches existing domain apps and enables all common behavior.
- **Module-only:** Import `CommonModule` but do not call `configureCommonApp`. This leaves the common providers unused as the Nest logger and omits the shared global validation behavior.

## Implementation

Update `SecretVaultModule` and its bootstrap to follow the standard setup in the existing Nest applications, including buffered startup logs and the global route prefix. Keep the existing default port behavior.
