# Persistent Thread queue validation — 2026-12-14

## Implementation exercised

The collaboration MCP handler exposes `collab_enqueue_thread_task`, `collab_list_thread_queue`, and `collab_prepare_next_queued_native_dispatch`. Queue state and append-only queue events use the existing SQLite repository; the tasks and evaluation records are not used by these synthetic cases.

## Automated evidence

`node --test automation开发/collaboration/collaboration-service.test.mjs` passed 28/28 tests. The FIFO integration test creates two synthetic tasks bound to a synthetic Thread, verifies duplicate enqueue is idempotent, confirms an active observation returns no prompt, prepares only the idle queue head, and confirms a second prepare cannot overtake the claimed head. A synthetic structured response is submitted and explicitly accepted; only then does the second task become sendable. The test also simulates a task accepted before queue projection recovery and verifies the next call reconciles that exact accepted dispatch before advancing.

A separate SQLite reopen test verifies queue order and a claimed `unknown` dispatch survive restart; the subsequent task remains blocked and is never sent around the unresolved head. Existing recovery tests additionally verify dead-owner dispatches become `unknown` after service restart.

`openspec.cmd validate collaboration-task-board-app-server --strict` reports the change valid.

## Host boundary

This test turn's current Codex Host tool inventory does not yet expose the three newly added queue MCP tools. The implementation was therefore verified through the real SQLite repository, MCP JSON-RPC handler, and synthetic results, without dispatching a new task to a real conversation. The prior real busy-Thread probe remains evidence that `send_message_to_thread` does not implicitly queue a follow-up turn. A live two-task Host queue roundtrip remains unverified until the MCP client reloads and exposes these tools.

There is no background scheduler or wake-up hook. Once the current Host turn ends, the primary conversation must resume, observe the Thread idle, and explicitly call the queue prepare tool. The implementation then returns a prompt only for the FIFO head; it does not send directly.

The shared snapshot projects queue position, state, and attempt into task details; the dashboard adapter removes this derived field from exported records. JavaScript syntax checks passed for both collaboration dashboard scripts.
