# Spec Delta

## ADDED Requirements

### Requirement: Saying when connecting is not possible
The system SHALL tell owners and developers when the server lacks settings needed to connect GitHub, and where to find them.

#### Scenario: Client secret missing
- **WHEN** a developer opens a project on a server whose GitHub App settings are incomplete
- **THEN** they read that GitHub cannot be connected yet instead of finding no button
