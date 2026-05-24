## ADDED Requirements

### Requirement: Booking order lifecycle

The system SHALL support creating, paying, assigning, fulfilling, canceling, refunding, disputing, and completing orders through explicit statuses.

#### Scenario: Illegal order transition is rejected

- **GIVEN** a draft order
- **WHEN** a technician tries to complete it directly
- **THEN** the state machine SHALL reject the transition

### Requirement: Platform and merchant order channels

The system SHALL record whether an order is a platform order or merchant-owned order.

#### Scenario: Fee model matches order channel

- **WHEN** a platform order is settled
- **THEN** the order SHALL use platform commission and not SaaS billing
