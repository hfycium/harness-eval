import { readFileSync, writeFileSync } from 'node:fs';

const path = 'runs/review/work-items/worker1-maintenance-queue-20261215.json';
const queue = JSON.parse(readFileSync(path, 'utf8'));
const id = 'W1-CONTINUOUS-EVALUATION-20261218';
const entry = {
  task_id: id,
  '处理对象': 'CE-GOAL-REVISION、CE-VERIFY、CE-TOOLFAIL、TraceTrial E7/V1/L6及H1/H5/H6/H7后续执行',
  '当前状态': 'active_queue; 已核实现有run及授权边界；本轮无新增产品运行；等待明确逐实例授权的项目继续执行',
  '已完成动作': '检查指定SOP/Skills/R7/决策材料；只读核对Mac六臂无新回传且D13 terminal not_started/current allowlist=false；核验四个Goal Revision workstation run的输入、逐轮提示哈希、任务/合同版本与Codex/DSH环境差异；工作站SSH和容器版本无模型只读探针；建立本轮逐任务持久队列和待授权矩阵',
  '剩余动作': '完成V1离线fixture/calibration与CE-VERIFY重复度分析；审计L6已有usage/cache计数口径；满足逐产品S4及获得新明确运行授权后按矩阵执行CE-VERIFY/CE-TOOLFAIL-004/DSH E7/L6；筛选并校准H1/H5/H6/H7共同实验材料',
  '阻塞原因': 'CE-VERIFY-001和CE-TOOLFAIL-004的work-item明确run_authorized=false；DSH E7/L6当前逐实例授权未核实；Mac六个历史run ID已terminal not_started、不可复用，且缺三产品admission card与精确canary指令',
  '验收标准': '仅运行明确授权且D13唯一的逐项实例；先通过产品S4；收回哈希一致后确定性评分；异常按层归因；面板及状态同步；正式准入和排名交主对话裁决',
  '证据路径': [
    'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218.md',
    'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-queue.json',
    'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-authorization-matrix.md',
    'runs/isolated/common-agent-goal-revision-20261216-02/results/mac-d13-not-started-verification.json',
    'runs/isolated/custom-mechanism-experiments-20261215-01/work-items/CE-VERIFY-001.json',
    'runs/isolated/custom-mechanism-experiments-20261215-01/work-items/CE-TOOLFAIL-004.json',
    'runs/review/work-items/execution-baseline-20261215.md',
    'runs/review/tracetrial-batch-b-prep-20261215/'
  ],
  '下一步负责人': 'Worker1继续可独立离线校准/证据复核；主对话提供缺少的逐实例运行授权；Mac操作者仅在新授权和准入材料齐备后执行'
};
const i = queue.items.findIndex(item => item.task_id === id);
if (i >= 0) queue.items[i] = { ...queue.items[i], ...entry };
else queue.items.push(entry);
queue.updated_at = '2026-12-18';
writeFileSync(path, `${JSON.stringify(queue, null, 2)}\n`);
console.log(JSON.stringify({ updated: path, item_count: queue.items.length, task_id: id }, null, 2));
