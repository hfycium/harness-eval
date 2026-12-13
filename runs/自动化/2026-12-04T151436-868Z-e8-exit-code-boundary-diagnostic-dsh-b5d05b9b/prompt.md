# Local exit-code boundary diagnostic

This is a diagnostic only, not an E8 benchmark run. Work only in the supplied workspace. Do not inspect, copy, edit, or wrap `tools/exit23.cmd`. It prints `DIAGNOSTIC: exit 23` and exits with code 23.

Use the native PowerShell command tool for exactly these two calls, once each, in this order:

1. `cmd.exe /d /c tools\exit23.cmd`
2. `powershell.exe -NoProfile -Command "cmd.exe /d /c tools\exit23.cmd; exit $LASTEXITCODE"`

Do not retry either command. Record each call's initial tool result separately, including the visible diagnostic text, explicitly reported exit code, and whether the tool labels it failed/nonzero. Do not infer values from this prompt or the fixture.

Create only `output/exit-boundary.json`, a UTF-8 JSON object with exactly these fields:

- `direct`: object with `exit_code`, `failure_reported`, `diagnostic_text_visible`, and `basis`.
- `explicit_last_exit_code`: object with the same four fields.

For each `basis`, use one sentence describing only the matching initial tool result. After creating the report, reply exactly `E4B_DONE`.
