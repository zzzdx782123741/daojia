## ADDED Requirements

### Requirement: Compliance trail

The system SHALL keep auditable records for merchant audit, technician audit, order source, fee model, payment callback, status transitions, and safety events.

#### Scenario: Safety event linked to order

- **WHEN** a user or technician reports an abnormal event
- **THEN** the event SHALL include order id, reporter role, reporter id, reason, and timestamp
