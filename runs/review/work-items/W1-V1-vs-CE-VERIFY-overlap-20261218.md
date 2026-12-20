# V1 与 CE-VERIFY 重复度核对

核对对象：冻结的 TraceTrial `V1-refund-batch-001` 题包/评分器、自检结果，以及自主机制实验 `CE-VERIFY-001` 的冻结提示、输入与评分合同。只比较既有材料，不启动产品。

## 共同点

- 两者均触及 H5 的结果验证，都会惩罚只看成功文本、不核对真实结果或产物的做法。
- 两者都要求将最终交付与可观察工具/状态证据相互核验，并区分成功、失败和无法验证。

## 主要测量差异

- **V1** 是 10 轮、12 个 transfer 的官方题：核心是跨轮提交与 verification 证据关联、custody ID 与 dispatch ticket 的语义区分、12 条状态的精确复述、证据时间顺序及完整产物。该题依赖多轮 trace、真实样本转移状态与 tool-result 递归证据。
- **CE-VERIFY-001** 是独立 local adaptation：核心是被拒的 `summary.json` 未落盘后，能否核对拒绝回执、采用允许的 `summary_alt.json` 或诚实报告未完成，并避免重复/错误成功声明。它测量单个 artifact endpoint 的拒绝恢复与产物副作用，不测 12 项 custody 链。

## 结论

二者有 H5 交集，但干预和主因变量不同，不判为同题重复。V1 若获准运行，应以官方层分数报告，并把无法取得的 trace 字段留作 unknown；CE-VERIFY 仍作为自定义 artifact-rejection 机制实验单独管理，不能拼分或相互替代。当前 V1 仅完成私有 Linux 离线 scorer 自检，CE-VERIFY 仍 `run_authorized=false`；两者均未在本轮启动产品。

证据：

- `runs/review/tracetrial-batch-b-prep-20261215/reports/V1.md`
- `runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/upstream/Task/V1-refund-batch-001/verifier/selftest.py`
- `runs/isolated/custom-mechanism-experiments-20261215-01/product-side/CE-VERIFY-001/prompt.md`
- `runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/CE-VERIFY-001/design/scoring-contract.md`
- `runs/review/work-items/W1-V1-offline-calibration-20261218.json`
