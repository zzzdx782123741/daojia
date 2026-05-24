## ADDED Requirements

### Requirement: Merchant onboarding

The system SHALL keep merchant onboarding records with audit status before merchants can manage fulfillment.

#### Scenario: City operator audits merchant

- **GIVEN** a pending merchant
- **WHEN** a city operator approves the merchant
- **THEN** the merchant SHALL become approved and auditable in administration views

### Requirement: Technician备案

The system SHALL allow merchant or city operators to maintain technician records before technicians fulfill orders.

#### Scenario: Technician must be audited

- **GIVEN** an unaudited technician assigned to an order
- **WHEN** the technician attempts to accept the order
- **THEN** the API SHALL reject the action
