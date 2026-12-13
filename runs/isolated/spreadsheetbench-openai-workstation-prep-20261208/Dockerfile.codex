FROM debian:bookworm-slim

# Reuse the user-local Node 22 binary and the pinned Codex native binary,
# already present on the workstation, avoiding Docker Hub/npm during image build.
COPY node /usr/local/bin/node
COPY codex /usr/local/bin/codex
COPY ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
RUN chmod 0755 /usr/local/bin/node /usr/local/bin/codex \
    && node --version \
    && codex --version

WORKDIR /workspace
