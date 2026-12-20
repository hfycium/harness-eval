Observed at: 2026-12-16T12:08:55+0800 (Asia/Shanghai)
Product: WorkBuddy, bundle ID com.tencent.workbuddy.mac
Visible app version: 5.12.3
Boundary result: blocked_boundary_unverified.
Evidence: On initial app binding, the accessibility surface included an already-open unrelated conversation with task body, assistant reply, and product artifact metadata (visible AX element groups 75–85 and 94–153). The content itself is intentionally not copied into this evidence file. No blank session was established. No case input or prompt was attached/submitted; no canary was run. Model/mode and session-level scope for a fresh session remain unknown. Stop per the batch boundary gate.

Follow-up fresh-session check: The New Task tab was selected. Its composer was blank and the visible model control showed DeepSeek-V4.1-Flash; the permission control showed “默认权限”. The same app accessibility tree still contained an unrelated historical conversation body/reply, artifact metadata, and embedded workbook artifact panes. No fresh-session ID was visible. The permission label did not prove an explicit session-level file/command scope or attachment restriction. The gate therefore remains blocked; no canary or benchmark material was sent.
