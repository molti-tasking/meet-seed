# Spec Delta

## ADDED Requirements

### Requirement: Next steps are at hand while talking
The system SHALL offer the owner and developers to suggest next steps from within the conversation, show that it is working even after switching tabs, and say when there is nothing to suggest or something went wrong.

#### Scenario: Asking for the next steps
- **WHEN** a developer chooses "Suggest next steps" in the conversation
- **THEN** the results open and show the suggestions as soon as they are ready

#### Scenario: Nothing said yet
- **WHEN** nothing was said or noted
- **THEN** the system says that there is nothing to draw next steps from
