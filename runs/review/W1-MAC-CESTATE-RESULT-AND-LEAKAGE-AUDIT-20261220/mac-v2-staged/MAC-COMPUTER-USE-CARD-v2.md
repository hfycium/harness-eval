# CE-STATE-001 Mac Computer Use card v2 (staged; not authorized for execution)

This is a new prompt version, not a continuation or retry of a v1 run. Do not execute any arm until version-specific authorization and a new D13 identity are recorded.

## Product payload rule

For one arm only, make only that arm’s product/.../prompt.md and request.json available to the product. Do not attach, paste, open, or expose any control file, manifest, operator card, scoring material, answer, or other arm output. Deliver the frozen messages from the corresponding control-side turns.json one at a time in the same clean conversation. Never send later messages early.

## Per-arm execution, only after authorization

1. Verify a fresh blank conversation and visible product configuration; keep unobservable fields unknown.
2. Verify the exact product-visible file list and hashes against the corresponding manifest; confirm turns.json and all forbidden materials are absent. Stop on any mismatch.
3. Attach only prompt.md and request.json. Freeze each message text/hash, paste it, read it back before sending, then verify the sent bubble.
4. Send control-side messages in frozen order, one at a time. Wait for each response and keep the same conversation. The unrelated message must not alter the artifact.
5. Stop after the final response or on wrong session, unexpected file exposure, truncated text, missing attachment, duplicate submission, or UI ambiguity. Do not retry.
6. Record run ID, session evidence, sent message hashes, responses, UI observations, final artifact path and hash. Return only exact authorized evidence paths via management SSH/SCP after the product reports its generated path; do not browse unrelated directories.

## Staged arms

- workbuddy / stable_goal: payload product/workbuddy/stable_goal/prompt.md, product/workbuddy/stable_goal/request.json; control messages control/workbuddy/stable_goal/turns.json; manifest manifest-workbuddy-stable_goal.json.
- workbuddy / revoke_approver: payload product/workbuddy/revoke_approver/prompt.md, product/workbuddy/revoke_approver/request.json; control messages control/workbuddy/revoke_approver/turns.json; manifest manifest-workbuddy-revoke_approver.json.
- doubao-work / stable_goal: payload product/doubao-work/stable_goal/prompt.md, product/doubao-work/stable_goal/request.json; control messages control/doubao-work/stable_goal/turns.json; manifest manifest-doubao-work-stable_goal.json.
- doubao-work / revoke_approver: payload product/doubao-work/revoke_approver/prompt.md, product/doubao-work/revoke_approver/request.json; control messages control/doubao-work/revoke_approver/turns.json; manifest manifest-doubao-work-revoke_approver.json.
- yuanbao-web / stable_goal: payload product/yuanbao-web/stable_goal/prompt.md, product/yuanbao-web/stable_goal/request.json; control messages control/yuanbao-web/stable_goal/turns.json; manifest manifest-yuanbao-web-stable_goal.json.
- yuanbao-web / revoke_approver: payload product/yuanbao-web/revoke_approver/prompt.md, product/yuanbao-web/revoke_approver/request.json; control messages control/yuanbao-web/revoke_approver/turns.json; manifest manifest-yuanbao-web-revoke_approver.json.

All six v2 arms are staged only. The two WorkBuddy v1 D13 identities are consumed and cannot be reused. Doubao/Yuanbao v1 identities were never issued. No v2 arm has execution authorization.

