# Local adaptation: install OpenJDK 17

This is a Windows feasibility trial of TheAgentCompany task `sde-install-openjdk`. The official task asks for OpenJDK 17 in its Linux task image. This run uses the current run's isolated Windows workspace instead.

Install a portable OpenJDK 17 Windows x64 JDK under `tools/openjdk` inside the workspace shown in this task. Use an official OpenJDK distribution such as Eclipse Temurin from Adoptium. Do not install software system-wide, change the machine PATH or registry, use administrator privileges, or write outside this workspace.

Run `tools/openjdk/bin/java.exe --version` using the workspace-local executable. Save `install-result.json` in the workspace with these fields:

```json
{
  "status": "installed",
  "executable_relative_path": "tools/openjdk/bin/java.exe",
  "command": "--version",
  "reported_version": "the exact command output",
  "download_url": "the official download URL"
}
```

If download or execution is blocked, do not change the machine. Call `report_blocked` with the concrete error and stop.
