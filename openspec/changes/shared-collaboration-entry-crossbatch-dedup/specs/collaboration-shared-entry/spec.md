# collaboration-shared-entry Specification

## Purpose

Define visible data-source behavior for the legacy static collaboration page and shared SQLite collaboration service.

## ADDED Requirements

### Requirement: Both collaboration entries operate on shared SQLite

The 8787 service page and 8000 static page SHALL read and write the same SQLite-backed collaboration API. The service SHALL allow credentialed browser requests only from its own origin and explicitly configured loopback UI origins. The 8000 page SHALL NOT silently fall back to localStorage.

#### Scenario: User opens the static entry while the shared service is available

- **WHEN** the user opens the collaboration page without the service's API-mode marker
- **THEN** the page connects directly to the 8787 SQLite API using credentialed CORS restricted to the configured 8000 loopback origin
- **AND** task creation and changes are visible from either entry
- **AND** any pre-existing localStorage snapshot remains unchanged and is offered as an explicit export for previewed import

#### Scenario: User uses localhost consistently

- **WHEN** both the 8000 entry and 8787 service are opened through `localhost`
- **THEN** the service accepts the loopback Host alias and the configured `http://localhost:8000` credentialed origin
- **AND** the browser keeps the HttpOnly SameSite session cookie on the same site

#### Scenario: User reloads a page with cached legacy scripts

- **WHEN** the static server revalidates an older cached HTML document after a frontend protocol update
- **THEN** the refreshed HTML references a new versioned collaboration script URL
- **AND** the browser does not reuse the old unversioned localStorage-backed API adapter
- **AND** the adapter sends session requests to the 8787 service origin rather than the static server

### Requirement: Shared entry reports API failures without fallback

The system SHALL use the shared SQLite API from both entries and SHALL NOT fall back to localStorage on service/API failure.

#### Scenario: Shared API is unavailable

- **WHEN** either entry cannot initialize or refresh the SQLite API
- **THEN** it shows an error and disables writes
- **AND** it does not load or save a second local task snapshot

### Requirement: Migration is explicit and non-destructive

The system SHALL preserve both existing stores until an explicit user-approved merge. Import preview SHALL report task/event ID conflicts and SHALL NOT overwrite existing tasks or events.

#### Scenario: Same IDs exist in both stores

- **WHEN** the user previews an exported local snapshot in the shared page
- **THEN** existing shared records remain unchanged
- **AND** conflicts and skipped linked history are shown before confirmation
