# Design

- A DSH-side `ce-tool` shim has a fixed gateway URL and no credential. It validates the allowed action and synthetic record identifier.
- A per-run gateway sidecar holds the controller bearer and allows only the two task actions and a maximum of three calls. It forwards no controller state to DSH.
- The existing isolated controller, output contract, frozen input and scorer remain unchanged. Codex's prior valid pair remains a separate-batch comparison reference; no Codex run is added.
- A scripted local OpenAI-compatible provider drives the pinned DSH CLI for non-model S4. The test must prove controller calls, observed exit codes, DSH tool events, report artifact and absence of controller/API secrets from Bash output.
- DSH real runs remain blocked until both S4 cells pass with hashes frozen and D13 duplicate checks recorded. A new normal attempt links to the preserved invalid prior normal attempt; the transient-fault instance is first use.
- Runner metadata construction uses a value initialized before collection and does not reference the later `isolation` object.
- OpenSpec evidence, manual D13 review and old-batch evidence remain outside product mounts. No existing evaluation score or panel record is rewritten.
