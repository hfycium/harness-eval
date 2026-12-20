# Native Host dispatch gate and returned-task continuation check

## Source change

- Removed `collab_dispatch_existing_thread` from the advertised ordinary collaboration MCP tools. A stale caller now receives `NATIVE_HOST_REQUIRED` with the native Host flow; the underlying App Server dispatcher remains non-default and its real-dispatch gate is unchanged.
- Clarified that ordinary collaboration messages use Host-native TUI tools and do not depend on MXC isolation canaries. Evaluation product runs remain subject to the Runner isolation and evaluation dispatch ledger.
- Returned-task continuation recognition now survives a safe pre-send `blocked` state followed by explicit resume. The continuation still requires the same bound Thread, original submission dispatch, primary return event, and a later explicit resume.

## Verification

- `node --test automation开发/collaboration/collaboration-service.test.mjs`: 26/26 passed, including native tool discovery, legacy-tool rejection, returned task resume after a busy preflight, continuation dispatch linkage, completion association, and primary acceptance.
- OpenSpec strict validation: passed.
- Host-native harmless first roundtrip: task `51b98f11-a15b-42e1-8424-08d62ec35b04`, Thread `01a27004-dd64-71c3-81ae-012b60d0e4f6`, dispatch `fa3a7e58-84b9-4be7-bdde-e09d997d2d16`, turn `01a27008-b945-7dc1-8282-8a7704b53385`, response message `msg_0c57d64781df0d4c016b1eba9f9d6c87d192af8218a747fbfe`. `send_message_to_thread` created a new turn; `wait_threads` saw completion and targeted `read_thread` returned `PONG-NATIVE-1`; completion moved the task to `submitted` without auto-acceptance.
- Primary returned the synthetic task and it was explicitly resumed. The currently loaded Host MCP rejected the continuation with `TASK_NOT_ASSIGNED`. Its generated task document also contained the obsolete default-readonly sentence and omitted continuation context, while the current source generator has neither behavior. This demonstrates that the running Host MCP process has stale code loaded.
- Read-only repository inspection of the same task's current returned/submitted/dispatch records confirmed the exact original dispatch, turn, thread, and return reason. A fresh in-process source check computed the expected continuation link, but sandbox policy denied that process write access to the external shared SQLite file, so it did not mutate it.

## Current disposition and next action

- The harmless task is left `blocked` with its first result and history preserved; no second message or dispatch was sent. Resume it only after the Codex Host reloads the project MCP configuration, verify `collab_dispatch_existing_thread` is absent from `tools/list`, then transition this exact task to `in_progress`, prepare a new linked native dispatch, send once, read the exact new turn, complete it, and accept only after review.
- Do not restart the active Codex client from the executor. After this conversation is safe to reload, restart/reload Codex so it starts a fresh `harness_collaboration` MCP process from `automation开发/collaboration/local-service.mjs`; then retry only the blocked synthetic continuation. No product evaluation, score, or historical run was touched.
