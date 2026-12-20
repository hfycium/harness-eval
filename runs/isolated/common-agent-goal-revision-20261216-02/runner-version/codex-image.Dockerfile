# 基础镜像说明：Docker Hub 在当前网络不可达，且本地 node:22-bookworm-slim 标签已被清理。
# 这里直接复用本机已有的 harness-eval-dsh:bookworm（其基础层就是 node:22-bookworm-slim，
# 含 node v22 + bash）。该镜像里额外的 dsh CLI 在本运行方式中不使用。
FROM harness-eval-dsh:bookworm
# Codex CLI 及 Linux 原生依赖（宿主 npm 包是 win32 版本，不能直接挂载）。
# 版本固定；凭据不写入镜像，只在运行时以环境变量注入。
ARG CODEX_VERSION=0.172.0
# slim 基础镜像不带系统 CA 证书：Node 用自带 CA（DSH 通道因此正常），而 Codex 用
# Rust/rustls 读系统 CA，缺失时会以 "error sending request" 失败。必须显式安装。
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && npm install -g @openai/codex@${CODEX_VERSION} \
    && codex --version
WORKDIR /workspace
