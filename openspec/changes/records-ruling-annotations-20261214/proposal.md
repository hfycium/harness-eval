# Proposal: Records and todo annotations for the 2026-12-14 rulings

The main conversation ruled on 177-6, 493-18, 269-43/283-7 and the nine cross-batch
conflicts. The records page and the unified todo view still described the previous state, so
readers could take a non-ranked or excluded task as a capability result.

## What changes

- 177-6 becomes an explicitly excluded task: it moves to the collapsed excluded section, keeps
  its Codex failures and 豆包 tc1 history, and its 11 empty cells read “未纳入当前版本比较”
  instead of a generic exclusion or an unrun placeholder.
- 493-18 stays visible but is marked “当前版本不进入能力排名”. Its page header lists the four
  traceable score sets (官方原始 11/15, 污染调整 10/15, 排除污染分母 10/14, 项目布局调整 14/15)
  separately, and every run carries the qualifier “不入能力排名 · 仅过程记录”.
- 269-43 and 283-7 copy in `dashboard/workflow-data.js` and `dashboard/data.js` now matches the
  12-13 admission audit and the Mac recovery records: five products each have tc1–tc3 candidate
  single-instance passes (283-7 includes WorkBuddy tc2/tc3 and 元宝 tc1–tc3), while the unfrozen
  prompt versions, WorkBuddy provenance gaps and integrity limits are stated explicitly.
- The todo view annotates each cross-batch conflict source as 当前口径（crossharness v2） or
  历史重复来源（Mac GUI v1） and shows the ruling, keeping both sources and evidence.
- Documentation separates “records page console errors = 0” from the collaboration page CORS
  messages that appear when it is loaded from an origin outside the 8787 allowlist.

## Out of scope

- No product run, score, prompt, input, artifact or historical record is changed; the 8787
  service is restarted by Worker4 or the user, never by this change.
