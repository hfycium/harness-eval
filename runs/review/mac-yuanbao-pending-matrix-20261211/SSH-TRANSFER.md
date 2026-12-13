# Restricted SSH transfer for Mac candidate batch

Two dedicated Ed25519 keys are limited by OpenSSH `restrict` and fixed tar commands. They do not allow shell access, PTY, forwarding, or arbitrary file paths.

## Upload the prepared batch

Confirm the existing parent path `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210` and append this line to `~/.ssh/authorized_keys`:

```text
restrict,command="/usr/bin/tar -xzvf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIMJsFsGjoQu6nYjxNjp4rBfXE1z/qa0f9eUgLqxVu1S+ harness-eval-yuanbao-pending-matrix-upload-20261211
```

The command accepts the prepared gzip tar stream and extracts one new folder named `mac-yuanbao-pending-matrix-20261211` under that parent. It does not overwrite earlier candidate folders.

## Fetch results after the Mac run

After outputs, `run-record.md`, and `SHA256SUMS.txt` exist, append this line as a separate key:

```text
restrict,command="/usr/bin/tar -czf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210/mac-yuanbao-pending-matrix-20261211 outputs/yuanbao/283-7/tc1/283-7_1_output.xlsx outputs/yuanbao/283-7/tc2/283-7_2_output.xlsx outputs/yuanbao/283-7/tc3/283-7_3_output.xlsx outputs/yuanbao/469-9/tc1/469-9_1_output.xlsx outputs/yuanbao/469-9/tc2/469-9_2_output.xlsx outputs/yuanbao/469-9/tc3/469-9_3_output.xlsx outputs/yuanbao/565-19/tc1/565-19_1_output.xlsx outputs/yuanbao/565-19/tc2/565-19_2_output.xlsx outputs/yuanbao/565-19/tc3/565-19_3_output.xlsx outputs/yuanbao/stock-analysis/stock_cleaned.csv outputs/yuanbao/stock-analysis/stock_analysis.pptx outputs/yuanbao/stock-analysis/stock_analysis_script.md run-record.md SHA256SUMS.txt" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHOFTGyIk4msYHqC1ZsuESIkn7ARpTcz5DdLl9ogY7kG harness-eval-yuanbao-pending-matrix-fetch-20261211
```

The forced command returns only this batch's 9 SpreadsheetBench XLSX files, 3 stock-analysis files, and the two named run/hash records.

Keep each private key on the Windows workstation; never copy it to Mac or commit it. After transfer and return are verified, remove both exact lines from Mac `authorized_keys` and remove the task-specific private keys from Windows temp. The earlier 269-43 key is separate and remains unchanged.