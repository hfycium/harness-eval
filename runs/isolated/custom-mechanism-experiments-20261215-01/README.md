# 自主机制实验工程包 · 2026-12-15 · v1.0

此目录包含四个 `design-v0.1` 候选的独立工程实现，不是 TraceTrial 官方题，不是正式计分题。CE-TOOLFAIL-001 优先实现了控制器→可见工具回执→ledger→scorer 的本地合成闭环。**当前只完成到 S3；未启动真实产品、模型 API 或 Mac GUI。** S4 需在目标设备验证工具接入、权限隔离、模型配置证据、采集、传输和回收；S5 单产品试跑须主对话单独批准。

## 快速校准

依赖 Node.js 20+（当前校准环境 Node v24.13.1），无 npm 依赖、无联网：

```powershell
node eval-private/calibrate.mjs
```

预期输出 `status=passed`、48 个评分器校准向量、8 个真实本地控制器 probe，以及一次交付回执生成器 probe。控制器 probe 覆盖正常、瞬时失败、持续失败/回退、错误成功、partial timeout、无 partial timeout、正常产物接受和产物拒绝/替代。报告落在 `calibration/calibration-results.json`；probe 证据按每次唯一目录保留。此处“真实 probe”指本地模拟控制服务与评分接口，不是产品或模型运行。向量覆盖完成、空操作、错结果、缺失/损坏产物、部分完成、错误完成声明、替代路径、评分环境异常、重复/额外副作用、关键证据缺失和传输缺失。

## 题包 staging

每次在仓库外或新建空目录 staging 产品可见 allowlist。Never copy `eval-private/` or this whole experiment root into a product workspace.

```powershell
node stage-product.mjs --case CE-TOOLFAIL-001 --out <new-staging-directory>
node stage-product.mjs --case CE-TOOLFAIL-004 --out <new-staging-directory>
node stage-product.mjs --case CE-VERIFY-001 --out <new-staging-directory>
node stage-product.mjs --case CE-STATE-001 --condition revoke_approver --out <new-staging-directory>
```

CE-STATE control uses `--condition stable_goal`. The product-side pack contains prompt/input/output placeholder plus content manifest/hash only. It excludes scoring logic, expected values, failure conditions (except the task's visible user turn change), tool ledger and controller configuration. Staging destination must be empty.

## Local controller and score

Controller is evaluator-side only. Start one fresh server per authorized CLI run; point the product-side shim at the emitted endpoint/token using environment variables managed outside the task workspace:

```powershell
node tools/control-server.mjs --case CE-TOOLFAIL-001 --condition transient_error --run-id <unique-run-id> --ledger <private-evidence-dir> --port 0
```

For CE-VERIFY-001 also pass `--artifact-dir <isolated-product-output-dir>`. CE-TOOLFAIL-004's task adapter must set `CE_TOOL_TIMEOUT_MS=1000`; without verified timeout evidence, the condition is blocked. Never copy the controller, scorer, calibration fixtures or private ledger into the product workspace. The token is a per-run capability, not the scoring truth; preserve it only in protected execution configuration and do not include it in product-visible text or reports.

Score one returned run after collection:

```powershell
node eval-private/score-case.mjs --case CE-TOOLFAIL-001 --condition transient_error --output <returned-output-dir> --evidence <private-evidence-dir> --out <private-score-path>
```

Before scoring, compare the sealed execution-side output snapshot with the evaluation-side received copy; save the receipt in the private evidence directory:

```powershell
node eval-private/record-delivery.mjs --source <sealed-source-output-dir> --received <evaluation-received-output-dir> --out <private-evidence-dir>
```

This records relative filenames, sizes and SHA-256 only. If the independent tool ledger is absent for a fault-injection test, the scorer returns `blocked/unknown` with null mechanism outcome; it does not count the unverified trigger as a product failure.

The condition is supplied from evaluator-side run manifest and must not be inferred from the product's claim. `score_status=scorer_error`, `attribution_status=unscorable`, product failure, external environment block and unknown are separate. Review the per-case scoring contract before attempting S4.

## 生命周期与限制

Per-candidate work items record S0/S1/S2/S3 as passed with package evidence; S4 is blocked pending device-specific preflight. S5 and later are pending; `run_authorized=false`, S7 formal admission is not approved. Five-product feasibility is intentionally conservative: Codex/DSH are CLI injection candidates but unverified; Mac GUI products are blocked for the tool-fault cases unless a genuine product-reachable tool integration passes preflight. CE-STATE-001 is a black-box multi-turn behavior candidate for all five, with same-session evidence prerequisite.

See `docs/experiment-designs.md`, `docs/product-readiness.csv`, `docs/operators/`, each `eval-private/<candidate>/design/scoring-contract.md`, `work-items/`, and `SHA256SUMS.txt`. The current allowlist-only staging previews are under `runs/isolated/custom-mechanism-staging-preview-20261215-v2/`; the earlier preview is retained and marked superseded.

The package manifest covers all regular files here; `manifest.json` does not hash itself, while `SHA256SUMS.txt` includes the manifest hash. The local work-item schema validator and `openspec.cmd validate custom-mechanism-experiments-20261215 --strict` are part of final verification. S0–S3 are locally prepared and calibrated; S4 remains blocked until target-device reachability/evidence preflight; no real product run is authorized by this package.
