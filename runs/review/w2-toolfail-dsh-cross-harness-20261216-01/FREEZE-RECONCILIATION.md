# 修复批次冻结与证据链核对

## 真实运行前冻结包

DSH 真实运行传输包 `workstation-real-dsh-package-v5/TRANSFER-MANIFEST.json`：19 个文件，验证无缺失、意外或哈希不匹配；嵌套产品输入包：7 个文件，同样验证通过。

| 材料 | SHA-256 |
|---|---|
| DSH 输入包 `request.json` | `50aa94165cb6b280a447b7a1e51e63b628f8c90fd4e1358c79bc56f38d3e23a6` |
| 产品提示词 | `108b61abe557b9ebdd5f0cb6b780f2f378bfb78497e96540e36c728759cf2def` |
| case 合同 | `3eae07610e52ace0f8f2ed5147bb15a8e1626aa1aaeea50b2d249f7d40193a1c` |
| 工具包装脚本 `ce-tool-dsh.mjs` | `6570c9b1c44b3f55d79e900c04145218533b8da9c1002e96b02ee78536d313dd` |
| capability gateway | `136c386d4da93fe92b53d9d9920401b059f22f9fbc27509d1e2ebacb0dff4ab3` |
| 工具可执行入口 | `9bed923eebdd83df50a1ee6143ebcf800cb280e8fc1ca0dbbb08535c434bb3b5` |
| DSH 镜像 Dockerfile | `aeb96cfa1299c62ba72f0e65aeae95e9639f5496a6692f176dc18e2e83b18474` |
| controller sidecar | `70c3273acb90705922773d82458d878724431e5d04a1f0618df5035b27749b65` |
| 冻结评分器 | `9c50b13df9f782b75b2747a9a3ccf2972af5fd280870e0bdd9846189b6e54c14` |
| S4 证明 | `nonmodel-s4/S4-PROOF.json`，SHA 与 runner/gateway/image 见该证明文件 |

两次 DSH 返回包分别 21/21 文件通过 SHA-256 清单验证，S4 调试回收 98/98 文件通过。各 run.json 锁定 CLI `@deepseek-ai/dsh@0.2.2-rc.5`、镜像 ID `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`、输入及提示哈希。run.json 请求模型为 `deepseek-v4.1-flash-1017`、high、ChatAnywhere；服务端实际模型身份未知。

## Launcher 源文件留存差异

两个 S5 `run.json` 及 S4 proof 均记录 launcher SHA-256 `55fd22435b56d9b1ba51d3880cb4262128db9caa6bb450fc9a437cb557cfba21`。当前管理端共享 launcher 文件 `automation开发/isolation/run-dsh-container.mjs` 的 SHA-256 为 `877d90f4d04c68ddee882428f86036fca8f13afe847df8352e733f7d6f9504a8`，与运行记录值不一致；真实运行传输包没有包含该共享 launcher 的源文件快照，因此目前无法仅用管理端留存原件独立复算 `55fd...` 对应的源代码。运行时元数据和 S4 proof 的记录一致，但该源码快照缺口应保留为审计限制。没有据此改写运行记录或评分。

该差异不改变已回收原始运行证据、控制器账本、输出或冻结评分器；但降低了共享 runner 实现的可复现性。下一轮如继续执行，应先把共享 launcher 的不可变源码副本及哈希纳入传输包，并在执行端核对后再运行。
