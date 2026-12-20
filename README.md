# Common Agent Goal Revision v1.0

CE-STATE-001 engineering version for a five-product common multi-turn goal-revision experiment. Stage S0–S3 artifacts and deterministic local calibration are implemented. S4 endpoint preflight is pending. No product was run and no model called.

- `product-package/`: only synthetic orders and verbatim turn prompts; SHA list at `product-package/SHA256SUMS.txt`.
- `eval-private/`: independent answer, scorer, fixtures and tests. Never transfer to products.
- `docs/`: frozen design, Mac operation card, workstation integration contract, calibration and result-layer policy.
- `lifecycle.json`: R7 lifecycle record; S0–S3 complete, S4 pending, no formal approval.

Control and target-revision groups have the same final predicate, fields, sort and three-turn count. Only the target group has to revoke the initial `status=Open` condition. The v1 scorer evaluates terminal delivery only; turn-1/2 snapshots are captured as evidence and are not scored.