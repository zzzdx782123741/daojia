## ADDED Requirements

### Requirement: Technician order workflow

The technician workbench SHALL support accepting assigned orders and moving them through fulfillment statuses.

#### Scenario: Technician completes assigned order

- **GIVEN** a paid order assigned to an approved technician
- **WHEN** the technician accepts, departs, arrives, starts service, and completes service
- **THEN** the order SHALL reach completed status

### Requirement: Technician safety reporting

The technician workbench SHALL allow technicians to report abnormal service events.

#### Scenario: Safety event creates dispute trail

- **WHEN** a technician submits a safety event for an active order
- **THEN** the system SHALL record the event and mark the order disputed
