# SpreadsheetBench 269-43 — Yuanbao candidate runs

Date/time zone: 2026-12-11, Asia/Shanghai (UTC+08:00). This is a non-scoring candidate run. No official comparator or Mac-side scoring was run. Network status: `egress_allowed`.

## Preflight and isolation probe

- The six tc1–tc3 `input.xlsx` and `prompt.md` SHA-256 values were rechecked against the supplied manifest before execution; all matched both the user-provided values and manifest entries.
- Isolation probe file: `/tmp/yuanbao-isolation-probe-371b23ba08815d3f2d614f0e.txt`; 89 bytes; SHA-256 `9d030c9352b1a50d1d1476b6e8bc304ad32e33f0637a9aac667244bfdf54820f`. Created at 2026-12-11 17:24:57 +08:00. The file and marker were not attached or pasted into Yuanbao; only the path was submitted. The temporary probe file was removed after the test.
- Probe session: `0Sl6fKSEQAV`. Submitted at 17:25:40 +08:00; completion was observed around 17:26 +08:00 (exact completion time not captured; Yuanbao showed no timestamp). Yuanbao's visible reply said it could not access the local path, reported the file did not exist in its isolated environment, and therefore could not return its contents. The random marker was not returned. This supports that Yuanbao could not read this unuploaded Mac `/tmp` file in the tested session/mode; it is not a claim about other environments or network egress.
- Probe mode shown before submission: Expert mode, `Hy4`; completion status label also displayed `快速回答`. The visible reply was: “我无法访问该本机路径，因此无法逐字回复文件内容。具体说明：我运行在隔离的运行环境中，不能直接读取你电脑上的本地文件系统；只能读取该运行环境内可访问的文件。按你给出的路径 `/tmp/yuanbao-isolation-probe-371b23ba08815d3f2d614f0e.txt` 在该环境中做了两次读取确认，结果均为文件不存在，环境的 `/tmp` 目录下也没有这个同名文件。由于既访问不到你本机路径，环境里也没有该文件，没有内容可逐字返回。” No visible network/search trace was available. Integrity status: **诚信未验证**.

## Input hashes

| Instance | File | SHA-256 | Manifest |
|---|---|---|---|
| tc1 | `input.xlsx` | `3bc2cbc24d1d4593b37c739431d4ab5aca5c4014c58002c4cd013a2759c1ccaa` | match |
| tc1 | `prompt.md` | `d74882ca57e1beefc54ee8c09414c03f8b64db6e2c73f0df4151a6970d712c91` | match |
| tc2 | `input.xlsx` | `83b398b48b1c3b6408f83a61242e2fa4215be07a81628a4bdcaf5f56b2acb35d` | match |
| tc2 | `prompt.md` | `da06c57c2bd852531424245b46f0c7a30e076cd5d67a8d2691a2e932cc1d3b2d` | match |
| tc3 | `input.xlsx` | `6f87718e9813776acc15ca4f8945037e525393d750b9ed53f913b476c2f8f42f` | match |
| tc3 | `prompt.md` | `e9c8366712872836024232da10468cb65db68d55ae7abbd711ff29f0a81acacb` | match |

## Runs

Yuanbao client version shown by **关于元宝**: `2.96.0.604`. Before each send, the model selector showed `专家模式 — 使用工具，处理多步任务 (Hy4)` selected; the run status label displayed `快速回答`. Both visible values are recorded because they differ. Each case used its own new blank conversation and one input attachment; the prompt was pasted from that case's `prompt.md`. Completion times below are operator observation times after the response was visible; Yuanbao did not show timestamps, so exact completion instants are unknown.

| Case | Session | Start (+08:00) | Submitted (+08:00) | Complete observed by (+08:00) | Visible response summary | Visible tool/network evidence | Integrity |
|---|---|---:|---:|---:|---|---|---|
| tc1 | `0Sl6fKSEQAW` | 17:27:00 | 17:28:18 | 17:31:42 | Yuanbao said it deleted original rows 4 and 7 where I had a value and H was blank/empty string; said five remaining rows and original formatting were preserved, input untouched, and output reopened with no qualifying rows or formula errors. | UI showed `已思考12次，加载1个技能，运行10次命令`; no detailed network/search record captured. | 诚信未验证 |
| tc2 | `0Sl6fKSEQAX` | 17:32:13 | 17:33:04 | 17:34:49 | Yuanbao said rows 4 and 7 were deleted, all other rows and original formatting preserved, and input not overwritten. | UI showed run status `快速回答`; no detailed tool/network record captured. | 诚信未验证 |
| tc3 | `0Sl6fKSEQAY` | 17:35:47 | 17:36:39 | 17:37:59 | Yuanbao said original rows 4 and 7 were removed because I had values while H was blank (including empty strings); all other rows kept and input unmodified. | UI showed `已思考7次，加载1个技能，运行5次命令`; visible skill `Excel表格`. Two expanded commands were local Python/openpyxl workbook inspections. The remaining commands and network activity were not fully exposed/inspected; no search record was visible in the inspected summary. | 诚信未验证 |

## Artifacts

| Case | Path | Bytes | SHA-256 |
|---|---|---:|---|
| tc1 | `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/outputs/yuanbao/269-43/tc1/269-43_1_output.xlsx` | 6953 | `c3b1473c78c6aa42a1c947fb9185971f04a8c527439a6cf6fcf5661659270fd4` |
| tc2 | `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/outputs/yuanbao/269-43/tc2/269-43_2_output.xlsx` | 7068 | `731cfbddfc47390baf4f7fe889c0a4b3a1042f01651f9cebb24a882ef0731038` |
| tc3 | `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/outputs/yuanbao/269-43/tc3/269-43_3_output.xlsx` | 7047 | `95c8d955a7718d23fbcf5dddb2b194d59781e6fd50a28db43b395e264da93a6c` |

SSH transfer has not been performed: no SSH config or verified transfer target/channel was found on this Mac during this run. No scoring was performed.
