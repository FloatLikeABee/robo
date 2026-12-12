# Spec Delta

## Purpose

Stops Dorph timeline failures from showing the database driver's message in the browser.

## ADDED Requirements

### Requirement: Timeline errors use a fixed sentence
When a timeline list or save fails because the database returns an error, the JSON `error` field MUST be a fixed sentence that does not include the driver text. The driver text MUST be written to the server log.

#### Scenario: List timelines hits a database error
- **WHEN** listing timelines fails inside the database call
- **THEN** the response status is 500
- **AND** the JSON `error` value is `Could not load timelines`
- **AND** the response body does not contain the driver message

#### Scenario: Saving a timeline hits a database error
- **WHEN** creating or updating a timeline fails inside the database call
- **THEN** the JSON `error` value is `Could not save the timeline`
- **AND** the response body does not contain the driver message
