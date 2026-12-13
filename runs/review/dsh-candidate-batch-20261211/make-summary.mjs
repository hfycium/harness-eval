import {readFileSync, writeFileSync} from 'node:fs';
const root = new URL('.', import.meta.url);
const cases = JSON.parse(readFileSync(new URL('run-index.json', root), 'utf8')).cases;
const lines = [
  '# DSH 工作站候选批次：单例原始比较与证据', '',
  '数据集固定 commit `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；请求模型 `deepseek-v4.1-flash-1017`，推理强度 high，服务端实际模型 unknown。DSH CLI 0.2.2-rc.5。', '',
  '以下为保存的单元格值的原始单例比较，不是正式总分或排名；未重算。160-6、269-43、469-9 涉及宏，单元格比较不能证明宏可运行。565-19 使用修订提示，三个实例另行检查的 D1:E1 标题均匹配。', '',
  '比较在诚信复核前执行，属于流程顺序偏差，保留原始输出；可见轨迹复核未发现确证搜索答案或读取禁止资料的行为，但覆盖不完整，全部诚信状态为 not_verified。565-19 tc2 有 npm 包版本查询尝试，不能据此认定搜索答案。', '',
  '469-9 tc1/tc3 原始比较失败：模型采用的正负与借贷对应方向和答案相反，提示未明确映射，故评分解释存在歧义，不能直接归因产品或 Harness 失败。详见 `469-attribution.md`。', '',
  '每例单独运行并记录预检。首个 v1 题包因输入路径合同错误在产品启动前 blocked；更正为独立 v2 后重新预检并执行，不记产品失败。各例 run ID、预检 ID、哈希、时长、usage 来源和末步 usage 见 `run-index.json`；末步 usage 不是整次 token 总量。', '',
  '| 题目 | 实例 | 原始单例比较 | 用时（秒） | run ID |',
  '|---|---|---|---:|---|',
];
for (const c of cases) lines.push(`| ${c.task} | tc${c.instance} | ${c.score} | ${(c.timing.duration_ms / 1000).toFixed(1)} | \`${c.run_id}\` |`);
lines.push('', '原始评分在 `scores/`；运行轨迹与产物在 `retrieved/`；预检原始文件在 `preflights/`。`integrity-audit.md`、`run-audit.md` 和 `469-attribution.md` 为独立核查。索引中历史 `pending_review` 字段保留生成时状态，现行诚信判定以 `integrity-audit.md` 为准。', '');
writeFileSync(new URL('summary.md', root), lines.join('\n'), 'utf8');
