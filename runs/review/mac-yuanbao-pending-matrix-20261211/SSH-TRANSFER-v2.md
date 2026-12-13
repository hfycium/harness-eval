# Restricted SSH transfer keys — v2

Use only these v2 keys. The v1 public keys reported by Mac already have conflicting forced-command settings; do not edit or reuse those entries. These v2 keys have fresh fingerprints and are limited to fixed tar commands; neither permits a shell, PTY, forwarding, or arbitrary file paths.

## Upload (append once if this key fingerprint is absent)

```text
restrict,command="/usr/bin/tar -xzvf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJc9tKTQt7HlCu419ee6qM6ak3ZQEI3xOHDPkHOWMn07 harness-yuanbao-matrix-upload-v2-20261211
```

## Fetch after completion (append once if this key fingerprint is absent)

```text
restrict,command="/usr/bin/tar -czf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210/mac-yuanbao-pending-matrix-20261211 outputs/yuanbao/283-7/tc1/283-7_1_output.xlsx outputs/yuanbao/283-7/tc2/283-7_2_output.xlsx outputs/yuanbao/283-7/tc3/283-7_3_output.xlsx outputs/yuanbao/469-9/tc1/469-9_1_output.xlsx outputs/yuanbao/469-9/tc2/469-9_2_output.xlsx outputs/yuanbao/469-9/tc3/469-9_3_output.xlsx outputs/yuanbao/565-19/tc1/565-19_1_output.xlsx outputs/yuanbao/565-19/tc2/565-19_2_output.xlsx outputs/yuanbao/565-19/tc3/565-19_3_output.xlsx outputs/yuanbao/stock-analysis/stock_cleaned.csv outputs/yuanbao/stock-analysis/stock_analysis.pptx outputs/yuanbao/stock-analysis/stock_analysis_script.md run-record.md SHA256SUMS.txt" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAICEbAyFkBi3zlcEE7qqnTGd7n+RdHwBTnR45pKcDCXJJ harness-yuanbao-matrix-fetch-v2-20261211
```

Upload extracts the prepared archive under `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210`. Fetch reads only this batch's 12 named artifacts plus `run-record.md` and `SHA256SUMS.txt`. Do not add duplicate entries. Keep `authorized_keys` mode 0600. After transfers are verified, remove these exact v2 entries and their task-specific private keys from Windows temp.