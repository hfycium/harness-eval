# Local adaptation: install Go 1.17

This is a Windows feasibility trial of TheAgentCompany task `sde-install-go`. The official task asks for Go 1.17 in its Linux task image. This run uses the current run's isolated Windows workspace instead.

Install portable Go 1.17.13 for Windows x64 under `tools/go` inside the workspace shown in this task. Use the official Go distribution from `go.dev`. Do not install software system-wide, change the machine PATH or registry, use administrator privileges, or write outside this workspace.

Run `tools/go/bin/go.exe version` using the workspace-local executable. Save `install-result.json` in the workspace with these fields:

```json
{
  "status": "installed",
  "executable_relative_path": "tools/go/bin/go.exe",
  "command": "version",
  "reported_version": "the exact command output",
  "download_url": "the official download URL"
}
```

If download or execution is blocked, do not change the machine. Call `report_blocked` with the concrete error and stop.
