# Design

- Keep the existing CMD fixture and its immutable input hash. Its direct process exit code is 23.
- Add a small classifier for local E8 outcomes. It compares the expected fixture result, the first tool receipt, and the Agent report independently.
- Retain downstream post-tool failure propagation as a separate field. When no call-correlated evidence exists, record `unknown`.
- Reuse a Runner child-process outcome helper so the Runner stores the exit code emitted by Node's `close` event without remapping it.
- Validate the classifier with four constructed cases matching the local acceptance table and validate Runner exit capture with a child exiting 23.
- Keep the official benchmark score null for local adaptations.
