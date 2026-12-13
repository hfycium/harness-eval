# Restricted SSH transfer for the 283-7 Mac run

Two dedicated Ed25519 keys are restricted to fixed tar commands. Neither key enables a shell, PTY, forwarding, or arbitrary Mac file access. Both authorized_keys entries are needed only if using SSH in both directions.

## Upload prepared inputs

Confirm `/Users/dlp--test/HarnessEval-Manual-Candidates-20261210` exists, then append this single line to `/Users/dlp--test/.ssh/authorized_keys`:

```text
restrict,command="/usr/bin/tar -xzvf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIJZVzkgQyp4YXY7QuvylDEts2O+tXJECcyxxzk8DLe6N harness-eval-yuanbao-283-7-upload-20261211
```

It accepts the prepared gzip tar stream and extracts it under that fixed parent. It creates `mac-yuanbao-283-7-prep-20261211/` without touching the older shared 283-7 bundle.

## Fetch only the three outputs and run record

After all three runs are complete and the fixed files exist, append this separate line:

```text
restrict,command="/usr/bin/tar -czf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210/mac-yuanbao-283-7-prep-20261211 outputs/yuanbao/283-7/tc1/283-7_1_output.xlsx outputs/yuanbao/283-7/tc2/283-7_2_output.xlsx outputs/yuanbao/283-7/tc3/283-7_3_output.xlsx run-record.md SHA256SUMS.txt" ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBqTsNtF3dhz2fE1hlZ+xnSsTMuIcQ3zC0VWZE9KuZp9 harness-eval-yuanbao-283-7-fetch-20261211
```

It can return only the three named XLSX files, `run-record.md`, and `SHA256SUMS.txt` from the new run directory.

The private keys remain on the Windows workstation; never copy or commit them. After successful transfer, remove both exact lines from Mac authorized_keys and delete the corresponding private-key files from the workstation's task temp folder. The pre-existing 269-43 result-fetch key is separate and unchanged.