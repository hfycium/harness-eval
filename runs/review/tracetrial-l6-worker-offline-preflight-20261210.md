# L6 worker 离线兼容检查

2026-12-10，仅进行无模型请求、无真实凭据的只读和一次性容器探针。固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 的 `docker/codex.Dockerfile` 要求 Python3、Python venv、LiteLLM proxy 1.93.0、Codex 0.145.0、worker 源码及 `org.harnessbench.worker=v1` 标签。Dockerfile 构建阶段使用 apt 与 npm/pip，不能直接假定离线完成。

工作站已有 `harness-eval-codex:0.172.0`，摘要 `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`；分别用 `docker run --rm --network none --entrypoint python3` 对该镜像、`harness-eval-dsh:bookworm` 和 `tool-bench-tools:dev` 执行版本探针，三者均因 `python3` 未找到而无法启动，自动删除探针容器。上游运行器通过 `docker exec ... python3 -m tracetrial_bench.container_worker` 启动 worker，这三个镜像因缺 Python 不能直接复用为上游 worker。

工作站系统 Python 为 3.12.3，但系统 `python3 -m pip show litellm` 返回 `No module named pip`；`/var/cache/apt/archives/python3*.deb` 中仅见 GI、libvirt、libxml2 和 psutil 包，未见解释器安装包。上述检查不足以证明其他本地缓存全不存在，但目前未发现足够离线构建材料。不得将宿主 Python 直接挂进产品容器以绕开 worker 隔离；也不能把 DSH 镜像冒充 Codex 上游镜像。

既有宿主 judge 的 dummy registry 与 loopback 假服务检查见 `tracetrial-l6-calibration-20261210/README.md`；本次没有验证 worker 到 dummy relay 的网络隔离、转发及响应协议，也没有创建凭据或连接外部 API。后续需取得并核对固定 Dockerfile 所需基础镜像、系统包和 LiteLLM/Codex 依赖，构建带版本、worker/context 标签的专用镜像，再用占位密钥验证 worker、容器网络和 relay，之后才能开展真实模型准入。
