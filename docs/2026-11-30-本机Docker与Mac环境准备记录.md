# 2026-11-30 本机 Docker 与 Mac 环境准备记录

## 目标与范围

先尝试以 Windows 本机 Docker Desktop 承载公开基准容器环境，同时检查 Mac 是否适合作为五款 Harness 客户端主机。本文记录只读检查和已发生的启动尝试；没有重装、重置 Docker、删除镜像/容器数据或修改 Windows 可选功能。

## Windows 本机 Docker

- 用户终端中的 Docker CLI 为 `29.8.2`，context 为 `desktop-linux`。起始错误：`failed to connect ... dockerDesktopLinuxEngine ... The system cannot find the file specified`。
- 找到当前用户安装的 Docker Desktop：`C:\Users\21157\AppData\Local\Programs\DockerDesktop\Docker Desktop.exe`，CLI 位于该安装目录的 `resources\bin\docker.exe`。未重装；2026-11-30 22:35（本地时间）启动了 Desktop。
- 启动后 `dockerDesktopLinuxEngine` 管道出现，但 `docker version` 返回 `Docker Desktop is unable to start`，所以 Client 正常、Server 未就绪。
- Docker 日志 `C:\Users\21157\AppData\Local\Docker\log\host\com.docker.backend.exe.log` 记录根因：`HCS_E_HYPERV_NOT_INSTALLED`；WSL2 报无法检测嵌套虚拟化支持，且提示启用“虚拟机平台”。`wsl --list --verbose` 只列出 `docker-desktop`，状态 `Stopped`，版本 2。
- `Win32_Processor` 显示 Intel Core i7-13650HX，`VirtualizationFirmwareEnabled=True`，`VMMonitorModeExtensions=True`，`SecondLevelAddressTranslationExtensions=True`。因此 BIOS/CPU 虚拟化标志已开启；Windows 的 `VirtualMachinePlatform`、WSL 可选功能及 Hypervisor 启动配置仍未确认。查询 `Get-WindowsOptionalFeature -Online` 返回需要管理员权限。
- 未检查 Docker 数据磁盘完整性，也未改动数据。已知路径包括 `E:\DockerData\DockerDesktopWSL\disk\docker_data.vhdx` 和 `E:\DockerDesktopWSL\disk\docker_data.vhdx`；不据此推断当前引擎可用。

### 当前阻塞与下一步

需在 Windows 管理员终端运行 `wsl --install --no-distribution`，按系统提示重启；随后启动 Docker Desktop 并再次核验 `docker version` 的 Server 部分。若仍失败，再由管理员读取 Windows 可选功能状态以及 `bcdedit` 的 `hypervisorlaunchtype`。在完成该步骤前，不把本机 Docker 记为可运行环境，也不删除或重置 Docker VHDX。

## Mac SSH 与资源检查

- SSH 地址 `dlp--test@10.151.32.188`，主机名 `204deiMac.local`；Mac 上核验的 ED25519 指纹与客户端收到的指纹一致。添加用户公钥并将 Remote Login 改为允许所有用户后，SSH 只读连接成功。
- 客户端私钥保存在 `C:\Users\21157\.ssh\codex-mac\id_ed25519`，不在交付仓库中；此前在临时目录和工作区之外子目录创建的重复副本已清理。
- Mac：macOS 15.2、arm64、8 核、16 GiB RAM，根卷约 285 GiB 可用。检查时 CPU idle 约 74%，内存压力统计 free 43%、压缩器约 6.7 GiB、swap 使用约 870 MiB。该快照不是稳定性能结论。
- Mac 未找到 Docker Desktop 或 `docker` CLI。已发现 ChatGPT 桌面端 `1.2026.118`、WorkBuddy `5.11.3`、Chrome 和 Safari；未在 `/Applications` 发现 DSH/豆包工作客户端。元宝专家模式按网页入口处理。此为路径清单检查，不代表 Codex 功能入口或其余产品的完整准入已验证。

## 对评测拓扑的影响

当前更适合继续把 Mac 作为 Harness 客户端候选、把 Docker 题目环境放在已有 Linux 工作站或 Windows 本机；Windows Docker 需先解开 WSL2/虚拟机平台阻塞。Mac 的资源快照显示 16 GiB 内存且已有压缩与 swap，暂不建议为题目环境额外安装 Docker Desktop。是否采用工作站仍需按题目服务、隔离方式和产品访问链路核验。
