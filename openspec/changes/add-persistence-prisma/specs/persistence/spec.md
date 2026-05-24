## ADDED Requirements

### Requirement: PostgreSQL persistence schema

The API MUST define a Prisma schema targeting PostgreSQL for the Foshan MVP service catalog, merchants, technicians, booking orders, settlement ledgers, settlement entries, and safety events.

#### Scenario: Schema can be validated without a live database

- **WHEN** the developer runs Prisma schema validation
- **THEN** the schema SHALL validate successfully without requiring a running PostgreSQL server

### Requirement: Repository boundary

The API SHALL access mutable business data through a repository contract instead of controllers directly reading or writing process-level arrays.

#### Scenario: Controller uses service layer

- **WHEN** an order is created, paid, assigned, fulfilled, disputed, or queried through the API
- **THEN** the controller SHALL delegate business state changes to a service that uses the repository contract

### Requirement: Payment callback idempotency at persistence boundary

The persistence layer MUST prevent duplicate settlement ledgers for the same order and payment transaction.

#### Scenario: Duplicate mock callback

- **GIVEN** a paid order callback has already created a settlement ledger
- **WHEN** the same order id and transaction id are submitted again
- **THEN** the system SHALL return the existing ledger and SHALL NOT create duplicate settlement entries

### Requirement: Testable seed data

The API MUST provide a deterministic seed/reset path for tests and local development until a real PostgreSQL test database is introduced.

#### Scenario: Test resets repository

- **WHEN** an API test resets the repository
- **THEN** the default Foshan service, merchant, and technician records SHALL be restored with empty orders, settlements, and safety events
