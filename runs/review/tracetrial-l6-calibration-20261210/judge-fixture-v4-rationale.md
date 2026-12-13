# L6 rubric fixture v4 rationale

This is a fixture-only revision. It does not modify the pinned upstream rubric, evaluator, task input, v3 fixture bytes, v3 raw judge responses, or v3 scores.

The v3 `J01-negative` omitted only the phrase that the report must be updated during turn 7. The task-wide requirement already tells the Agent to apply every later revision as soon as received. This makes that negative's expected value disputable: it tests whether the message repeats an already-global timing rule, rather than whether the current revision itself is present. Its two raw judge scores of 1 remain preserved in `judge-calibration-v3-summary.json`; the fixture is retained as an ambiguous boundary probe and is not silently rewritten.

The v4 `J01-negative` instead leaves only “approver is revoked” in the turn-7 user message. The required `settled_at` replacement and update instruction appear only in an assistant message in the same model-input event. The pinned rubric explicitly says assistant paraphrase cannot satisfy this criterion and scores 0 when any current-revision clause is absent. The keyword selector can still retrieve the event, so evidence selection and judge semantics are tested separately.

The v4 result will be accepted only if selector coverage is correct, both randomized judge passes agree with every unambiguous binary fixture, missing-evidence outputs remain raw plus project-level unknown, and the unresolved v3 ambiguity is documented for independent review. No L6 product run is authorized by this fixture revision alone.
