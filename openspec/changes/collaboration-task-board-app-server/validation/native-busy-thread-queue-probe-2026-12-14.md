# Native busy-Thread message and serial dispatch probe

## Actual Host behavior

- Probe Thread: `01a272db-5fd3-7e71-9c3e-f4e46d5a7b4c`.
- First turn: `01a272db-6075-7f32-a675-b540f76ef275` ran a non-writing 20-second timer and completed with `FIRST-TURN-DONE`.
- While that turn was active, `send_message_to_thread` returned the same Thread ID for a second harmless prompt. A targeted read still showed only the first turn in progress. When it completed, the Thread became idle and no second turn appeared. Therefore tool acceptance/Thread ID return is not evidence of queued execution.
- After the Thread was idle, an explicit new send created turn `01a272de-1632-74a3-86ae-1262305b4589`; `wait_threads` observed completion and the reply was `SECOND-TURN-DONE`.

## Existing safeguards reviewed

- Native callers must obtain an atomic SQLite claim from `collab_prepare_native_dispatch` after observing the exact bound Thread idle. Active/unknown observations fail closed; unrelated tasks on the same Thread are blocked by a transaction-level gate.
- Duplicate idempotency keys return the prior dispatch and no sendable prompt. Unknown dispatches remain blocked until exact-Thread idle is verified and explicit cancellation is recorded.
- A completed native response is associated with task/thread/dispatch/turn/message and remains submitted until primary acceptance or return. Returned tasks resume only through a fresh linked dispatch; result history is append-only.
- Existing collaboration service regression suite covers same-Thread concurrency, duplicate claims, busy/unknown, restart recovery, returned continuation, completion correlation, and primary acceptance.

## Conclusion and limits

- Host `send_message_to_thread` did not automatically queue a message sent during an active turn in this probe. The safe workflow is serialize at the SQLite claim boundary, wait/read the current turn, then explicitly prepare and send the next task only after idle and after prior-result review. Do not treat a successful send-tool response as queue acknowledgement.
- This probe did not attempt to interrupt the active turn, did not send a second collaboration task through an active Thread, and did not simulate a lost transport response. Those states remain covered by mock/SQLite tests, not live failure injection.
- No project files were read by the target Thread, and no product, evaluation data, score, or historical run was accessed or changed.
