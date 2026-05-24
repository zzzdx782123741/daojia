## ADDED Requirements

### Requirement: Prisma repository implementation

The API MUST provide a Prisma-backed implementation of the existing repository contract for PostgreSQL deployments.

#### Scenario: Repository selected by environment

- **WHEN** the API starts with `DAOJIA_REPOSITORY_PROVIDER=prisma`
- **THEN** the repository provider SHALL use the Prisma-backed implementation

### Requirement: Database migration

The project MUST include a Prisma migration SQL file that creates the PostgreSQL schema required by the Foshan MVP.

#### Scenario: Idempotent settlement uniqueness exists in migration

- **WHEN** the migration is inspected or applied
- **THEN** it SHALL include a unique constraint for settlement ledger `orderId` and `transactionId`

### Requirement: Database seed

The project MUST include a seed path for default Foshan local-development data.

#### Scenario: Seed restores default operating records

- **WHEN** the seed script is executed against PostgreSQL
- **THEN** it SHALL upsert the default active service, pending merchant, and pending technician records

### Requirement: Prisma repository idempotency

The Prisma repository MUST preserve payment callback idempotency at the persistence boundary.

#### Scenario: Duplicate ledger creation after unique conflict

- **GIVEN** a concurrent payment callback already created the settlement ledger
- **WHEN** another callback attempts to create the same order and transaction ledger
- **THEN** the Prisma repository SHALL return the existing ledger instead of surfacing a duplicate error
