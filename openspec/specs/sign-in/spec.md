# sign-in Specification

## Purpose

Lets people have an account without a password, so that their meetings stay theirs.

## Requirements

### Requirement: Sign-in by email link
The system SHALL sign a person in through a link sent to their email address, and create the account on first use.

#### Scenario: First sign-in
- **WHEN** a person asks for a link with a new address and opens it
- **THEN** they are signed in with a new account

#### Scenario: Used or expired link
- **WHEN** a person opens a link that was used before or has expired
- **THEN** they are not signed in and are asked to try again

### Requirement: Sign-in with GitHub
The system SHALL offer sign-in with GitHub where the installation is set up for it.

#### Scenario: Signing in
- **WHEN** a person confirms the sign-in at GitHub
- **THEN** they are signed in with the address of their GitHub account
