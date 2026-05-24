## ADDED Requirements

### Requirement: Local PostgreSQL compose runtime

The project MUST provide a Docker Compose PostgreSQL service for local development.

#### Scenario: Developer starts local database

- **WHEN** a developer runs the documented database startup command
- **THEN** PostgreSQL SHALL start with the default Daojia database, user, password, port, healthcheck, and persistent volume

### Requirement: Local database bootstrap scripts

The project MUST provide scripts that bootstrap the local database through startup, readiness wait, migration, seed, and smoke verification.

#### Scenario: Developer bootstraps database

- **WHEN** a developer runs the documented bootstrap command
- **THEN** the command SHALL start PostgreSQL, wait for readiness, apply Prisma migrations, seed default Foshan records, and run a database smoke check

### Requirement: Prisma API local startup

The project MUST document and script API startup with the Prisma-backed repository.

#### Scenario: Developer starts API against PostgreSQL

- **WHEN** a developer starts the API with the documented Prisma command
- **THEN** the API SHALL use `DAOJIA_REPOSITORY_PROVIDER=prisma` and the configured `DATABASE_URL`

### Requirement: Local runtime runbook

The project MUST document the local PostgreSQL workflow in Chinese.

#### Scenario: Developer follows runbook

- **WHEN** a developer reads the local PostgreSQL runbook
- **THEN** it SHALL include environment setup, bootstrap, API startup, smoke verification, shutdown, and troubleshooting steps
