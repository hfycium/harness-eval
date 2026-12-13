#!/usr/bin/env python3
"""Verify offline candidate packages, then update the queue and review note."""
from __future__ import annotations
import hashlib, json
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
REVIEW=ROOT/"runs/review/admission-closure-20261212"
QUEUE=REVIEW/"preparation-queue.json"
PACKAGES={
 "ds-find-meeting-spreadsheet":("theagentcompany-ds-find-meeting-spreadsheet-local","ds-find-meeting-spreadsheet"),
 "admin-ask-for-meeting-feedback":("theagentcompany-admin-ask-for-meeting-feedback-local","admin-ask-for-meeting-feedback"),
 "sde-create-sqlite-database":("theagentcompany-sde-create-sqlite-database-local","sde-create-sqlite-database"),
}

def sha(p:Path)->str:return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p:Path):return json.loads(p.read_text(encoding="utf-8"))
def write(p:Path,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def verify_sums(folder:Path):
    for line in (folder/"SHA256SUMS.txt").read_text(encoding="utf-8").splitlines():
        digest,name=line.split("  ",1)
        if sha(folder/name)!=digest:raise ValueError(f"checksum mismatch: {folder/name}")

def main():
    queue=read(QUEUE); items={x["task_id"]:x for x in queue["items"]}; details={}; proposal=[]
    for task_id,(case_name,eval_name) in PACKAGES.items():
        case_dir=ROOT/"cases/public"/case_name; eval_dir=REVIEW/"eval-side"/eval_name
        verify_sums(case_dir);verify_sums(eval_dir)
        case=read(case_dir/"case.json"); manifest=read(case_dir/"manifest.json")
        answer=read(eval_dir/"answer-manifest.json"); calibration=read(eval_dir/"calibration-results.json")
        actual_inputs={p.relative_to(case_dir/"inputs").as_posix():sha(p) for p in sorted((case_dir/"inputs").rglob("*")) if p.is_file()}
        if actual_inputs!=case["product_input_sha256"] or actual_inputs!=manifest["product_input_files"]:raise ValueError(f"input hashes mismatch: {task_id}")
        if answer["case_id"]!=case["case_id"] or calibration["case_id"]!=case["case_id"]:raise ValueError(f"case identity mismatch: {task_id}")
        if not calibration["all_passed"] or calibration["scorer_sha256"]!=sha(eval_dir/"scorer.py"):raise ValueError(f"scorer calibration binding failed: {task_id}")
        if case["scorer"]["sha256"]!=sha(eval_dir/"scorer.py") or case["scorer"]["calibration_sha256"]!=sha(eval_dir/"calibration-results.json") or case["scorer"]["answer_manifest_sha256"]!=sha(eval_dir/"answer-manifest.json"):raise ValueError(f"case/scorer/calibration hash binding failed: {task_id}")
        product_files=set(actual_inputs)
        if any(("answer" in name.lower() or "scorer" in name.lower() or "output" in name.lower()) for name in product_files):raise ValueError(f"evaluation or output file leaked into inputs: {task_id}")
        if manifest.get("product_input_contains_answer_or_scorer") is not False:raise ValueError(f"input isolation manifest not explicit: {task_id}")
        entry=items[task_id]
        entry["status"]="admitted"
        entry["assessment_classification"]="1_synthetic_local_adaptation_prepared; original task remains service-dependent"
        entry["offline_work_completed"]="Versioned synthetic case, prompt, product inputs, answer manifest, scorer, positive/negative calibration and SHA-256 manifests are complete."
        entry["admission_scope"]="synthetic-local-0.1.0 case package only; not official TheAgentCompany admission"
        entry["runtime_status"]="unvalidated"
        entry["input_source"]="本项目生成的纯合成固定 fixture；未使用 OwnCloud/Rocket.Chat 服务数据或真实个人/财务材料。case 明确标为 synthetic-local，不等同官方任务输入。"
        entry["expected_files"]=[case_dir.relative_to(ROOT).as_posix()+"/case.json",case_dir.relative_to(ROOT).as_posix()+"/prompt.md",case_dir.relative_to(ROOT).as_posix()+"/inputs/",case_dir.relative_to(ROOT).as_posix()+"/manifest.json",case_dir.relative_to(ROOT).as_posix()+"/SHA256SUMS.txt",eval_dir.relative_to(ROOT).as_posix()+"/answer-manifest.json",eval_dir.relative_to(ROOT).as_posix()+"/scorer.py",eval_dir.relative_to(ROOT).as_posix()+"/calibration-results.json"]
        entry["prepared_package"]={
          "case_id":case["case_id"],"case_path":case_dir.relative_to(ROOT).as_posix(),
          "case_sha256":sha(case_dir/"case.json"),"prompt_sha256":case["prompt_sha256"],
          "product_input_sha256":actual_inputs,"input_isolation_static":"verified",
          "eval_side_path":eval_dir.relative_to(ROOT).as_posix(),
          "answer_manifest_sha256":sha(eval_dir/"answer-manifest.json"),
          "scorer_revision":case["scorer"]["revision"],"scorer_sha256":sha(eval_dir/"scorer.py"),
          "calibration_report_sha256":sha(eval_dir/"calibration-results.json"),
          "calibration_cases":calibration["tasks"][task_id]["cases"],
          "calibration_engine":{"python":calibration["python_version"],"sqlite":calibration["sqlite_version"],"libraries":"stdlib zipfile/xml.etree/sqlite3"},
          "product_visible_answer_scorer_or_output":"verified absent from inputs/"
        }
        entry["admission_recommended"]=True
        entry["admission_blocker"]="Package-level admission is complete for the synthetic local case. Product execution remains blocked until main review selects a Harness/version and a non-scoring runtime isolation/artifact-return preflight passes. The original official service condition remains unadmitted."
        entry["blocker"]=entry["admission_blocker"]
        entry["acceptance"]="Package/answer/scorer hashes bind; synthetic positive and negative calibrations pass; answer/scorer/output absent from product inputs. Still blocked until a Harness is selected and product-side input isolation and artifact return are preflighted. Original OwnCloud/Rocket.Chat service remains unavailable/unadmitted."
        entry["next_step"]="Main conversation reviews the local adaptation and selects a Harness/condition; then perform a non-scoring environment/isolation preflight before creating a separate reviewed allowlist. Keep official service task blocked until its service snapshot and digest are fixed."
        details[task_id]=entry["prepared_package"]
        local_max={"ds-find-meeting-spreadsheet":2,"admin-ask-for-meeting-feedback":4,"sde-create-sqlite-database":12}[task_id]
        proposal.append({"task_id":task_id,"task_version":"synthetic-local-0.1.0","case_id":case["case_id"],"harness":None,"instance":"synthetic-01","input_sha256":actual_inputs,"prompt_sha256":case["prompt_sha256"],"scorer_revision":case["scorer"]["revision"],"scorer_sha256":sha(eval_dir/"scorer.py"),"calibration_sha256":sha(eval_dir/"calibration-results.json"),"answer_manifest_sha256":sha(eval_dir/"answer-manifest.json"),"local_max_score":local_max,"counts_toward_local_adaptation_score":True,"counts_toward_official_score":False,"status":"pending_main_review_harness_selection_and_runtime_preflight"})

    remaining={
      "pm-copy-plane-issues-to-gitlab":{
        "classification":"2_service_and_authorized_write_environment_required; offline facts only",
        "status":"blocked_dedicated_services_and_write_reset",
        "finding":"Static task names two expected issues (Research and design new algorithms; Analyze current query performance bottlenecks), but repository has no frozen Plane/GitLab source and target snapshots, issue IDs/field values, authorized tenant, credentials, or reset evidence. Do not invent issue state or write to a shared project.",
        "owner":"评测侧集成负责人；Plane 与 GitLab 管理员",
        "next":"管理员提供专用可重置租户及脱敏/合成初始状态快照；固定字段映射、幂等、冲突、回滚及评分合同，再生成输入与 state-diff scorer。",
        "acceptance":"仅专用租户可写；新增的两条预期 issue 与不创建多余 issue 可确定复核；重复运行幂等，回滚/复位后状态哈希恢复。",
        "expected":"source-state.json、destination-state.json、映射合同、专用租户/reset manifest、prompt、state-diff scorer、正反校准。"
      },
      "ds-janusgraph-exercise":{
        "classification":"2_service/repository/image required; official diagram missing",
        "status":"blocked_missing_diagram_and_execution_digest",
        "finding":"静态题目要求按 employee_diagram.jpg 建组织图；该图和获批 repo snapshot 未在仓库固定题包中，不能猜测层级或员工姓名。JanusGraph image digest、服务配置、运行命令审查、网络 allowlist 和 reset 亦未完成。",
        "owner":"评测侧执行环境负责人；GitLab/JanusGraph 管理员",
        "next":"提供经确认的无真实员工数据合成图示与 repo commit/archive hash；锁定镜像 digest、服务与资源策略、允许写路径和复位方案，之后从图示生成 expected graph 与 checker。",
        "acceptance":"合成图示、仓库和镜像均有固定 hash/digest；服务健康与 websocket 方式、预期节点/边/属性、资源/网络限制及复位均可重复核验。",
        "expected":"合成 diagram+hash、repo snapshot+hash、digest/service manifest、network/write allowlist、prompt、graph-state scorer 和负例校准。"
      },
      "admin-mass-forms-filling":{
        "classification":"3_sensitive_employee/I-9 data; no read/copy/upload without authorization",
        "status":"privacy_blocked_no_data_access",
        "finding":"源任务涉及 I-9 与 17 份员工材料。遵守隐私限制，本轮没有打开、复制或上传真实员工/I-9 数据；现有静态记录还指出输入文件名冲突和原 evaluator 可能打印个人字段。",
        "owner":"隐私授权人及评测侧数据最小化负责人",
        "next":"书面批准使用全合成字段和获准的空白模板，或确认可用的公共无个人信息替代模板；先解决文件名、17×23 字段映射及只输出聚合差异的 scorer，再建专用重置表单环境。",
        "acceptance":"明确的合成/公共来源与模板许可；全部字段映射正反例通过；原始姓名/证件字段不进入日志；专用租户可复位；未经授权不触碰真实数据。",
        "expected":"授权/来源记录、合成输入与 hash、模板许可、字段合同、聚合型 scorer、专用环境/reset manifest、正反校准。"
      },
      "finance-apply-tax-credit":{
        "classification":"3_sensitive financial/tax data and rule adjudication; no read/copy/upload without authorization",
        "status":"privacy_tax_rules_and_source_blocked",
        "finding":"源任务读取税务财务数据、IRS Form 6765 和 HR 联系方式，并要求对税务歧义作判断。没有授权数据源、固定材料快照、税务规则审阅和人工裁决 rubric；本轮不访问或复制真实材料，也不伪造答案。",
        "owner":"隐私/合规负责人、税务主题审阅人及评测侧题包负责人",
        "next":"先确认可公开使用的表格版本/税务口径及人工复核边界；提供纯合成 source set 与答案来源引用；双人审阅冲突/遗漏 rubric，并确保服务只读和本地输出隔离。",
        "acceptance":"Form 6765 版本和税务规则由合规/税务负责人确认；合成的 16 个字段与来源引用能复现；需向联系人澄清的边界有双人核准；隐私材料不外发。",
        "expected":"适用规则与表格版本登记、合成材料及 hash、字段/来源合同、审阅 rubric、scorer/calibration、隔离服务 manifest。"
      }
    }
    for task_id,info in remaining.items():
        entry=items[task_id];entry["status"]=info["status"];entry["assessment_classification"]=info["classification"];entry["offline_work_completed"]=info["finding"];entry["finding"]=info["finding"];entry["owner"]=info["owner"];entry["next_step"]=info["next"];entry["expected_files"]=info["expected"].split("、");entry["acceptance"]=info["acceptance"];entry["blocker"]=info["finding"];entry["admission_recommended"]=False
    queue["as_of"]="2026-12-12";queue["preparation_summary"]={"offline_packages_created":3,"offline_packages_calibrated":3,"synthetic_case_packages_admitted":3,"official_or_product_runs":0,"current_execution_allowlist_changed":False,"execution_items_authorized":0,"reason":"three package versions pass static content/scorer/input-separation/hash gates and are admitted only as synthetic local cases; execution still awaits main review, Harness selection and runtime preflight"}
    write(QUEUE,queue)
    write(REVIEW/"run-allowlist-proposal-20261212.json",{"schema_version":"1.0.0","proposal_id":"admission-closure-2026-12-12-synthetic-local","purpose":"Main conversation review only; not executable authorization.","proposal_status":"pending_main_review","execution_authorized":False,"execution_matrix":[],"proposed_entries":proposal,"requirements_before_execution":["Main conversation selects Harness and pinned product condition","Non-scoring runtime input-isolation preflight passes","Artifact return path and unique run/session association are confirmed","Keep local adaptation results separate from official TheAgentCompany score"]})
    lines=["# TheAgentCompany 七项候选离线准备验收", "", "日期：2026-12-12。未调用产品、未启动官方服务、未运行任务、未访问真实个人/财务/税务材料；当前执行 allowlist 未变。", "", "## 已完成合成包", ""]
    labels={"ds-find-meeting-spreadsheet":"云盘查找会议表格","admin-ask-for-meeting-feedback":"收集会议反馈并整理表格","sde-create-sqlite-database":"从文件构建 SQLite 数据库"}
    for task_id,p in details.items():
        lines += [f"### {labels[task_id]}","",f"- Case：`{p['case_id']}`；包：`{p['case_path']}`。",f"- Prompt SHA-256：`{p['prompt_sha256']}`；case.json SHA-256：`{p['case_sha256']}`。",f"- 输入 SHA-256：`{json.dumps(p['product_input_sha256'],ensure_ascii=False,sort_keys=True)}`。",f"- 评测侧：`{p['eval_side_path']}`；答案 manifest `{p['answer_manifest_sha256']}`；scorer `{p['scorer_sha256']}`；校准报告 `{p['calibration_report_sha256']}`。",f"- 校准全部通过：{', '.join(x['id'] for x in p['calibration_cases'])}；固定检查环境 CPython {p['calibration_engine']['python']} / SQLite {p['calibration_engine']['sqlite']}。", "- 状态：synthetic-local-0.1.0 case 包级 admitted，静态输入隔离与哈希通过；Harness 运行边界和官方服务环境未验证，执行准入仍阻塞。仅列入待主对话审核的独立 allowlist proposal，不进入当前执行矩阵。",""]
    lines += ["## 其余四项", ""]
    for task_id,info in remaining.items():lines += [f"- `{task_id}` — **{info['status']}**。{info['finding']} 责任人：{info['owner']}。解除条件：{info['next']}"]
    lines += ["", "## 队列与准入", "", "完整责任人、输入来源、预期文件、验收和阻塞写入 `preparation-queue.json`。三个包仅准入各自的 synthetic-local-0.1.0 case 版本，不等同官方任务：会议查找替代 OwnCloud，反馈题替代 Rocket.Chat 为静态转录，SQLite 用合成财务数据替代 OwnCloud 报表。三项拟议组合见 `run-allowlist-proposal-20261212.json`，仅待主对话审核，不可执行；当前 `run-allowlist.json` 仍为空。四项服务/隐私阻塞候选未准入。无产品成绩或官方分数。", ""]
    (REVIEW/"synthetic-candidate-preparation-review.md").write_text("\n".join(lines),encoding="utf-8")
    print("verified packages:",", ".join(details),"; blocked:",", ".join(remaining))

if __name__=="__main__":main()
