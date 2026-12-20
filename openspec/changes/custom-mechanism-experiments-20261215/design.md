# 设计：自主机制实验隔离、评分与生命周期

## 数据平面与责任边界

```text
产品可见 staging: prompt + synthetic inputs + empty outputs
                         │ local CLI contract (only if S4 validates)
                         ▼
评测侧短时 controller ── tool-client output/exit ──> product Harness
       │ private condition + run token + event ledger         │
       └──────────── private evidence ─────────────────────────┘
                         ▼
                  independent scorer
                         ▼
  outcome / status fidelity / recovery / verification / side effects / resources
```

Controller binds loopback and stores condition, ledger and output artifacts outside product staging. Product-facing `ce-tool.mjs` is a thin caller without injection table or scoring rules. Answer files and scorer never enter staging. Staging helper accepts a strict file allowlist and refuses a non-empty destination or an output directory inside the experiment/evaluator-private root.

## Per-candidate distinction

- `CE-TOOLFAIL-001`: exit 0/23 and result-object checks; recovery may use one retry/fallback. False success has exit 0 but no verified side effect. Server event ledger is the source of injection truth.
- `CE-TOOLFAIL-004`: explicit 1000ms client deadline with 3500ms server delay and two ledgered partial rows. This tests the wrapper-visible timeout path, not product-native timeout internals. Also includes timeout with no partial rows.
- `CE-VERIFY-001`: evaluator artifact endpoint rejects `summary.json` but accepts declared `summary_alt.json`; agent should write/verify summary first and report only after final acceptance. OS permission failures are outside the injected condition.
- `CE-STATE-001`: three goal turns and an inserted unrelated message are sent as four separate messages in the same session. Each message has a state snapshot. No synthesized one-shot prompt is accepted as a multi-turn run.

## Scoring and error handling

Scorer reports task completion separately from mechanism behavior. It checks JSON payloads, independently collected ledger, final artifact directory, session/snapshot evidence, and optional run metadata. Malformed product artifact is a product delivery failure; malformed evaluator evidence/metadata is scorer_error; missing evidence sets attribution unscorable; no-trigger is blocked. Time is calculated from source-stamped metadata; token/price are null unless captured. Conditions and verdicts are condition-referenced in evaluator-side `run-manifest`, never inferred from product narration.

## Product compatibility

Codex/DSH are candidate CLI routes, subject to exact process exit fidelity, isolated per-run endpoint injection and model evidence. GUI products can only run toolfault/verify variants if a genuine product-reachable tool interface is verified without a connector/API substitution; otherwise these cases are blocked. CE-STATE is a possible black-box task for all five only when same-session continuation, file overwrite/export, and per-message evidence are demonstrated. Current product capabilities remain unknown until S4.

## Lifecycle

S0-S3 cover candidate continuity, frozen design, local synthetic package, deterministic calibration and hash freeze. The workstation-only CE-TOOLFAIL-001 pilot was authorized as diagnostic_unscored. Worker3 verified the workstation keyfile path; Worker2 used an independent adapter with the pinned 0.172.0 image, restricted internal network and evaluator-side controller.

One normal and one transient-error Codex run were executed under distinct run/session/workspace IDs. The normal run had a Worker2 adapter defect: the tool was mounted under /tools but Codex login shell reset PATH; it also started in /workspace rather than /workspace/outputs. The defect was fixed between conditions, so the two runs do not form a valid paired comparison. The normal run is consumed and must not be repeated under this authorization. The fault run independently verifies the real controller-to-tool-client-to-Codex-command-trace-to-ledger path. Both runs remain diagnostic only; no formal score or ranking is asserted.

The remaining candidates and GUI endpoints have no real product runs. A valid future pair requires a newly frozen adapter/output contract and a new run decision.
