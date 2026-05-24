## ADDED Requirements

### Requirement: Role based access

The system SHALL distinguish customer, technician, merchant admin, city operator, and platform admin roles.

#### Scenario: Protected operation denies wrong role

- **GIVEN** a customer token
- **WHEN** the customer requests settlement administration data
- **THEN** the API SHALL return a forbidden response

### Requirement: Mock WeChat login

The MVP SHALL expose a mock WeChat login endpoint that returns a role-scoped session for development and tests.

#### Scenario: Login creates role context

- **WHEN** a client logs in with a role and user id
- **THEN** the API SHALL return that role and user id in the session payload
