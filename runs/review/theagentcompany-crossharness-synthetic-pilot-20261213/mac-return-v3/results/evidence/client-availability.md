# Client availability evidence

Checked on 2026-12-13. Computer Use successfully bound WorkBuddy, Doubao Work, and Yuanbao. WorkBuddy's initial application state exposed sidebar history labels and an unsent example in the new-task composer; no historical conversation was opened. The user then placed Doubao Work and Yuanbao on blank new-task pages before those apps were bound. No historical conversation was opened in either app.

Each client accepted one SQLite task with the two required synthetic CSV inputs. WorkBuddy visibly used DeepSeek-V4.1-Flash; Doubao Work showed DeepSeek V4.1 Flash / 高; Yuanbao visibly used 专家模式 (Hy4). Per-run records contain timestamps, artifact hashes, and full client replies.

The original package checksum manifest passed all 12 entries with `shasum -a 256 -c`. This verifies local package bytes only.
