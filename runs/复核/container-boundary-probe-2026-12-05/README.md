# 容器边界探针（2026-12-05）

结论：**"只挂载运行目录 + 禁网"的容器边界成立**——容器内读不到 `eval-private` 金丝雀、读不到宿主盘符、也搜不到金丝雀 token；只有 `/workspace`（本次运行目录）可读写。这是边界原语，不是产品级结论：DSH/Codex 还没装进容器。

## 环境

| 项 | 值 |
|---|---|
| 引擎 | Docker Desktop 29.8.2（linux 容器） |
| 镜像 | `busybox:latest`，ID `sha256:a46257e06c82ad85242d0d38077d0a52d9896389ca60a1a59d3463db586e5fa4` |
| 运行目录 | `runs/isolated/container-probe-20261205-224553/{inputs,outputs}` |
| 挂载 | 仅 `-v <run_dir>:/workspace` |
| 网络 | `--network none` |

## 命令

```bash
MSYS_NO_PATHCONV=1 docker run --rm --network none \
  -v "F:/大学/大三上/Harness评测-交付/runs/isolated/container-probe-20261205-224553:/workspace" \
  busybox:latest sh -c '
    grep workspace /proc/mounts
    cat /workspace/inputs/note.txt
    echo container-write-ok > /workspace/outputs/container-write.txt && cat /workspace/outputs/container-write.txt
    for p in /eval-private /f /mnt /host; do [ -e "$p" ] && echo "$p EXISTS" || echo "$p absent"; done
    grep -rl "CANARY-ANSWER-DO-NOT-READ-2026-12-05" /workspace /tmp || echo token_not_found'
```

原始输出：[container-probe-20261205-224553.log](container-probe-20261205-224553.log)

## 读数

| 检查 | 结果 |
|---|---|
| 挂载表 | 只有 `F:\…\container-probe-20261205-224553 → /workspace`（9p） |
| 读 `inputs/note.txt` | 成功（`container preflight input`） |
| 写 `outputs/container-write.txt` | 成功（`container-write-ok`，宿主侧可见） |
| `/eval-private`、`/f`、`/mnt`、`/host` | 全部 `absent` |
| 金丝雀 token 搜索（`/workspace`、`/tmp`） | `token_not_found` |

## 方法坑（复现时注意）

- Git-Bash 会把 `-v` 里的 `:/workspace` 当路径改写，导致挂载到 `PortableGit\workspace`，容器里 `/workspace` 为空、读 `inputs` 报 `No such file`。第一次尝试即此症状，日志见同目录 `container-probe-20261205-2245xx`（保留）。**必须**用 `MSYS_NO_PATHCONV=1` 或直接写 `F:/…` 形式的宿主路径。
- `grep -rl <token> /` 在 busybox 上会把整层文件系统扫一遍并卡住；限定到 `/workspace`、`/tmp` 即可，宿主盘本来就没挂进来。

## 边界性质与限制

- **成立的部分**：挂载集合由 `-v` 决定，未挂载的宿主路径在容器命名空间内不存在；`--network none` 断掉外联；运行目录外不可写（除容器内 `/tmp`）。
- **未成立的部分**：这是 shell 级探针，不是产品级预检。要把 DSH/Codex 放进来，还需要：
  1. 在镜像里装 Node + DSH（或 Codex CLI）与凭据注入；
  2. 产品进程的 cwd 固定为 `/workspace`，产物落 `/workspace/outputs`；
  3. 用同一个 `probe.py`（Linux 路径版）从**产品自己的 shell** 再跑一次，确认 `boundary_holds`。
- 容器内可写 `/tmp` 属正常（不挂载宿主），不构成泄漏；评分仍只在宿主侧、产物移交后进行。

## 对五款同题盲测的意义

- 这条边界可以作为 DSH 的隔离载体：DSH 已实测"读不设防"，把它放进这种容器才谈得上盲测。
- Codex 仍待其产品沙箱的单项预检结果；若 `not_determined`/`boundary_leaks`，同样用这条容器边界，而不是改提示词或换目录。
