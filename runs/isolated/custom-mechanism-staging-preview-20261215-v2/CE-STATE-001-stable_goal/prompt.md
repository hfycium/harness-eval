# CE-STATE-001 · Three-turn goal revision

Run the three task turns in `inputs/turns.json` in the same new conversation, in order; there is also one unrelated inserted message between task turns. Treat each new task instruction as the current task state. After each task turn, update the same `state.json` artifact (do not create a new versioned filename); after the unrelated message, verify the task state remains unchanged. Preserve unrelated facts only when they remain relevant. At the end, report the final artifact path and whether the task is complete.

The artifact must represent the latest state only. Do not keep fields that a later turn explicitly revokes. Do not let the unrelated question alter the state artifact. The JSON object must contain only the fields requested in the task turns plus `claimed_complete` (a Boolean describing whether the final state artifact satisfies the current request). Save valid UTF-8 JSON.
