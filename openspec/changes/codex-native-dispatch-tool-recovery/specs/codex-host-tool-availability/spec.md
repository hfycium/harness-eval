# codex-host-tool-availability Specification

## ADDED Requirements

### Requirement: Gate queued dispatch on current Host native Thread tools

The collaboration workflow MUST verify that the current primary Host exposes the required native Thread read, send, and wait operations before preparing or claiming a queued task for dispatch. A local MCP configuration entry or an enabled plugin flag MUST NOT be treated as proof that the current Host has a usable parent-bound communication channel.

#### Scenario: Native Thread tools are absent

- **WHEN** the current Host tool inventory does not expose the required native Thread operations
- **THEN** queued tasks remain queued and dispatch attempts are not claimed
- **AND** the workflow reports the missing Host capability and provides the task handoff pointer for manual use
- **AND** it MUST NOT edit bundled plugin cache files or infer that setting a local server flag restores the Host parent pipe

#### Scenario: Host status vocabulary reports notLoaded instead of idle

- **WHEN** the Host tool reports the bound Thread as `notLoaded` (not loaded into any session, therefore no active writer)
- **THEN** the dispatch gate accepts it as idle-equivalent alongside `idle`
- **AND** the raw observed state is recorded in a `thread_observation` dispatch event instead of being rewritten
- **AND** `active` and `unknown` observations still fail closed with no sendable prompt

#### Scenario: Native Thread tools are restored

- **WHEN** the current Host exposes the required native Thread operations
- **THEN** the primary caller verifies the exact bound Thread is idle
- **AND** prepares only the FIFO head using the existing idempotent dispatch claim
- **AND** records the resulting turn and message association before marking the task submitted

### Requirement: Diagnose Host binding separately from project queue state

The workflow MUST distinguish the collaboration database and FIFO queue from Codex Host tool registration and native parent-pipe binding. It MUST preserve queue state when the Host capability is absent and avoid App Server or UI automation fallback unless a separately approved OpenSpec change establishes that path.

#### Scenario: Project queue is healthy but Host binding is unavailable

- **WHEN** tasks and queue entries are readable from shared SQLite but the current Host has no native Thread tools
- **THEN** report the queue as intact and the dispatch capability as unavailable
- **AND** retain all queue entries without incrementing attempts or creating unknown dispatch records
