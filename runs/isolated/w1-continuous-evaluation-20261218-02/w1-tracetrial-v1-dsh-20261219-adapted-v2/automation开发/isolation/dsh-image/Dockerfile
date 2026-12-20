FROM node:22-bookworm-slim
# DSH CLI 及其 Linux 原生依赖（宿主 npm 包是 win32 版本，不能直接挂载使用）
# Debian slim 自带 bash，满足 DSH bash 工具对 /bin/bash 的要求
RUN npm install -g @deepseek-ai/dsh@0.2.2-rc.5
WORKDIR /workspace
