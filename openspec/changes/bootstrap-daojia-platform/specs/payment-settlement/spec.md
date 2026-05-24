## ADDED Requirements

### Requirement: Payment provider abstraction

The system SHALL define a payment provider interface for prepay, callback handling, and refunds.

#### Scenario: Callback is idempotent

- **GIVEN** a paid order callback has already been processed
- **WHEN** the same transaction callback arrives again
- **THEN** the system SHALL not duplicate settlement entries

### Requirement: Auditable settlement ledger

The system SHALL create auditable settlement entries for platform, city operator, provider, and risk reserve.

#### Scenario: Platform order split

- **WHEN** a platform order is paid
- **THEN** the ledger SHALL allocate amount to provider, platform, city operator, and risk reserve
