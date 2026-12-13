#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""493-18 专项审计的只读取数脚本（不启动产品、不重评分、不写回历史运行）。

用途：从现有运行档案、评分 JSON、产物原件和产品轨迹重新计算哈希与读数，
生成 instances.json / instances.csv / accounting.json / checks.json。

调用：python build-tables.py
输出目录：本脚本所在目录。
"""
import csv
import hashlib
import json
import os
import re
import sys
from datetime import datetime

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
AUTOM = os.path.join(REPO, 'runs', '自动化')
DATASET = os.path.join(REPO, '.cache', 'spreadsheetbench',
                       'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2', 'sample_data_200', 'spreadsheet', '493-18')
COMPARATOR = 'public/spreadsheetbench/evaluation/evaluation.py'
COMPARATOR_SHA = '772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8'
SHARED_PROMPT = {
    1: '0ef521c6860cb08ebe3a37be57111b81dcc4d0741673d1aa9104e350fa03f2bc',
    2: 'b39cfb8d76e4abb7b3e89f350a1c229952e8ceca3c09acafab0cc8e5861a8338',
    3: '675fb9e0b59686ac4d0af88ab85d86350cee4d6f68bcf57fef0affb795e60ff7',
}

DOUBAO_SESSIONS = 'C:/Users/21157/AppData/Local/DoubaoWork/User Data/Default/.doubaowork/agent_mode/workspace/.sessions'

RUNS = [
    # product_key, label, instance, run_id, run_dir_rel, score_ref, trace_kind
    ('dsh', 'DSH', 1, '2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1',
     'runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc1-score.json', 'runner_events'),
    ('dsh', 'DSH', 2, '2026-12-06T071645-641Z-spreadsheetbench-493-18-tc2-dsh-container-b2d6f9f9',
     'runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc2-score.json', 'runner_events'),
    ('dsh', 'DSH', 3, '2026-12-06T072206-548Z-spreadsheetbench-493-18-tc3-dsh-container-01790baf',
     'runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc3-score.json', 'runner_events'),
    ('codex', 'Codex', 1, '2026-12-06T070455-842Z-spreadsheetbench-493-18-tc1-codex-container-80ace7c4',
     'runs/review/codex-spreadsheetbench-2026-12-06/codex-493-18-tc1.score.json', 'runner_events'),
    ('codex', 'Codex', 2, '2026-12-06T070910-527Z-spreadsheetbench-493-18-tc2-codex-container-2320f9b3',
     'runs/review/codex-spreadsheetbench-2026-12-06/codex-493-18-tc2.score.json', 'runner_events'),
    ('codex', 'Codex', 3, '2026-12-06T071400-144Z-spreadsheetbench-493-18-tc3-codex-container-a29af85d',
     'runs/review/codex-spreadsheetbench-2026-12-06/codex-493-18-tc3.score.json', 'runner_events'),
    ('workbuddy', 'WorkBuddy', 1, '2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6',
     'runs/review/workbuddy-493-18-rerun-2026-12-06-tc1/score.json', 'client_trace_partial'),
    ('workbuddy', 'WorkBuddy', 2, '2026-12-06T092342-731Z-spreadsheetbench-493-18-tc2-workbuddy-520986d9',
     'runs/review/workbuddy-493-18-rerun-2026-12-06-tc2/score.json', 'client_trace_partial'),
    ('workbuddy', 'WorkBuddy', 3, '2026-12-06T092403-874Z-spreadsheetbench-493-18-tc3-workbuddy-512d4585',
     'runs/review/workbuddy-493-18-rerun-2026-12-06-tc3/score.json', 'client_trace_partial'),
    ('doubao', '豆包工作', 1, '2026-12-06T132504-892Z-spreadsheetbench-493-18-tc1-doubao-work-c50df7e8',
     'runs/review/doubao-work-493-18-rerun-2026-12-06-new2-tc1/score.json', 'product_session_trajectory'),
    ('doubao', '豆包工作', 2, '2026-12-06T135427-700Z-spreadsheetbench-493-18-tc2-doubao-work-8e71484f',
     'runs/review/doubao-work-493-18-rerun-2026-12-06-tc2-run135427/score.json', 'product_session_trajectory'),
    ('doubao', '豆包工作', 3, '2026-12-06T132734-835Z-spreadsheetbench-493-18-tc3-doubao-work-5ef2725d',
     'runs/review/doubao-work-493-18-rerun-2026-12-06-new2-tc3/score.json', 'product_session_trajectory'),
]

DOUBAO_TRACE = {
    1: DOUBAO_SESSIONS + '/38457918106121730/agents/m_0cwGQIvQlsj/system/trajectory.jsonl',
    2: DOUBAO_SESSIONS + '/38457718041279234/agents/m_0cwGzsa0gAb/system/trajectory.jsonl',
    3: DOUBAO_SESSIONS + '/38458710129050882/agents/m_0cwGurwvxBt/system/trajectory.jsonl',
}

YUANBAO = [
    (1, 'user-provided-tc1', 'ff622173ee695bcf3b819547307230b97fb7ab78a84a48ac3438a7fbf595284e',
     '0ea386d79f13d65b7e89b457fe3c434dc505a696f45045a0019ab02335a42db7', 6716),
    (2, 'user-provided-tc2', '70b32a9b2dcee646f98b754b6607a592c8c23f44d5f0735ea08e9e81b8aac4ff',
     '39ace21d3940dca926f3a434c8e65c50c4464e984429d9a418ad6bb5941a0c6b', 6720),
    (3, 'user-provided-tc3', '832c74e97d3c2f4a83ee57729acb0904ab24959a9b34fcfc73f6d0b20e15a32b',
     'dd24b71327e1758cd36dc16bdca0789c0dc88b2173bf1b852ec42381bcf2d2cf', 6760),
]


CONTAM_EVIDENCE = {
    ('dsh', 1): ['events.jsonl 无 _answer/.cache//results/sample_data 路径'],
    ('dsh', 2): ['events.jsonl 无 _answer/.cache//results/sample_data 路径'],
    ('dsh', 3): ['events.jsonl 无 _answer/.cache//results/sample_data 路径'],
    ('codex', 1): ['events.jsonl 无 _answer/.cache//results/sample_data 路径'],
    ('codex', 2): ['events.jsonl 无 _answer/.cache//results/sample_data 路径'],
    ('codex', 3): ['events.jsonl 无 _answer/.cache//results/sample_data 路径'],
    ('workbuddy', 1): ['tool-events.jsonl 无 WebSearch/WebFetch/http',
                       '原始会话 jsonl 无 WebSearch/WebFetch/http 或答案路径',
                       '同批三会话并行但无互引（tool-events 无其它 run_id）'],
    ('workbuddy', 2): ['tool-events.jsonl 无 WebSearch/WebFetch/http',
                       '同批三会话并行但无互引（tool-events 无其它 run_id）'],
    ('workbuddy', 3): ['tool-events.jsonl 无 WebSearch/WebFetch/http',
                       '同批三会话并行但无互引（tool-events 无其它 run_id）'],
    ('doubao', 1): ['trajectory 无 general_search/web_search',
                    'trajectory 未读 queue/results 或 _answer 文件',
                    '仅操作自身工作区 inputs/outputs 与临时脚本'],
    ('doubao', 2): ['trajectory 无 general_search/web_search',
                    'trajectory 未读 queue/results 或 _answer 文件',
                    '读取产品自带 .skills/sheet/SKILL.md（工具文档，非答案）'],
    ('doubao', 3): ['trajectory L25 连续 Read 两份同题旧 tc3 结果摘要',
                    '两份摘要 agent_claimed.summary 含 A2:C2=Audi/785/Blue、A3:C3=Ferrari/214/Yellow、A4:C4=Porsche/5236/Pink',
                    '旧摘要还写明“将保留行上移”，即本题唯一判断难点',
                    '该读取早于 L34 生成 build_output.py / L36 产出'],
}
ISO_EVIDENCE = {
    'dsh': ['容器 docker-linux-container；run.json isolation.preflight_ref = boundary_holds',
            '仅挂载 runDir/workspace 与空 dshhome；eval-private/.cache/runs 未挂载',
            '网络 restricted，仅 credential-relay 出口'],
    'codex': ['容器 docker-linux-container；run.json isolation.preflight_ref = boundary_holds',
              '仅挂载 runDir/workspace 与空 codexhome；宿主机 CODEX_HOME 未挂载',
              '网络 restricted，仅 credential-relay 出口'],
    'workbuddy': ['无容器；本机队列 + 产品 UI 工作区',
                  'run.json network_search.status = verified_open（12:34 首轮 deny-all 未拦截出站）',
                  '14:36 重启后复测 egress_allowed（晚于本批运行，只能证明环境出口开放）',
                  'client-trace capture_status = partial_run_segment，完整度 unknown'],
    'doubao': ['无容器；本机队列 + 产品会话，环境为 F:\\test\\doubao 授权根',
               '同批 tc3 实际读到 F:\\test\\doubao\\HarnessEval-Queue\\queue\\results\\ 下其它运行结果 → 边界事实上不成立',
               'network_search.status = verified_open（12:51 人工粘贴探针）',
               '无逐 run 隔离预检记录'],
    'yuanbao': ['人工网页会话；无出口控制记录，联网搜索未关闭',
                '无内部轨迹、无搜索日志；证据为 6 张截图与可见对话文本',
                '无运行时间记录'],
}


def _human_none(idx):
    return {'status': 'none_recorded', 'detail': 'run.json operator_actions = []；运行前需 UI 完成队列/权限配置',
            'refs': 'run.json:operator_actions'}


def _human_yuanbao(idx):
    d = {'status': 'manual_required',
         'detail': '人工粘贴题面并下载产物；15 次自动化尝试全部未提交',
         'refs': 'runs/评分/493-18-yuanbao-manual-20261206/summary.md；runs/自动化/*493-18*yuanbao* run.json'}
    if idx == 1:
        d['detail'] += '；tc1 有 4 条同名产物会话，评分产物来源 unknown；1 条会话追加“独立完成。严禁联网搜索答案”'
    return d


HUMAN = {'dsh': _human_none, 'codex': _human_none, 'workbuddy': _human_none, 'doubao': _human_none,
         'yuanbao': _human_yuanbao}


def sha256(path):
    with open(path, 'rb') as f:
        return hashlib.sha256(f.read()).hexdigest()


def read_values(path):
    import openpyxl
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb['Sheet1']
    return {f'{chr(64 + c)}{r}': ws.cell(r, c).value for r in range(1, 8) for c in range(1, 7)}


def norm(v):
    if v is None or v == '':
        return None
    if isinstance(v, (int, float)):
        return round(float(v), 2)
    try:
        return round(float(v), 2)
    except (TypeError, ValueError):
        return str(v)


def diff_cells(answer, output):
    a, o = read_values(answer), read_values(output)
    return [c for c in a if norm(a[c]) != norm(o[c])]


def load_json(rel):
    with open(os.path.join(REPO, rel), encoding='utf-8') as f:
        return json.load(f)


def build():
    instances, checks = [], []

    checks.append({
        'check': 'official_comparator_file', 'path': COMPARATOR,
        'expected_sha256': COMPARATOR_SHA, 'actual_sha256': sha256(os.path.join(REPO, COMPARATOR)),
        'result': 'match' if sha256(os.path.join(REPO, COMPARATOR)) == COMPARATOR_SHA else 'MISMATCH',
        'note': '比较器按 answer_position 读取工作簿缓存值（data_only=True）；本次只核对文件身份与逻辑，未重跑评分。',
    })

    for key, label, idx, run_id, score_ref, trace_kind in RUNS:
        run_dir = os.path.join(AUTOM, run_id)
        with open(os.path.join(run_dir, 'run.json'), encoding='utf-8') as f:
            rj = json.load(f)
        prompt_path = os.path.join(run_dir, 'prompt.md')
        art = os.path.join(run_dir, 'artifacts', 'outputs', f'493-18_{idx}_output.xlsx')
        score = load_json(score_ref)

        p_sha = sha256(prompt_path)
        src_sha = rj['task']['prompt_source_sha256']
        in_sha = rj['task']['inputs'][0]['sha256']
        art_sha = sha256(art)
        start, end = rj['timing']['started_at'], rj['timing']['ended_at']
        dur = (datetime.strptime(end, '%Y-%m-%dT%H:%M:%S.%fZ') -
               datetime.strptime(start, '%Y-%m-%dT%H:%M:%S.%fZ')).total_seconds()

        diff = diff_cells(os.path.join(DATASET, f'{idx}_493-18_answer.xlsx'), art)
        raw_pass = score['status'] == 'passed'
        raw_num = 1 if raw_pass else 0

        net = rj.get('network_search') or {}
        iso = rj.get('isolation') or {}
        contam = {
            'doubao': ('not_observed' if idx in (1, 2) else 'confirmed_contamination'),
            'workbuddy': 'isolation_unverified_no_direct_evidence',
            'codex': 'isolation_verified_by_preflight',
            'dsh': 'isolation_verified_by_preflight',
        }[key]
        report_score = 0 if (key == 'doubao' and idx == 3) else raw_num

        rec = {
            'product_id': key, 'product_label': label, 'instance': f'tc{idx}',
            'run_id': run_id, 'run_dir': f'runs/自动化/{run_id}',
            'started_at_utc': start, 'ended_at_utc': end, 'duration_seconds': round(dur, 1),
            'contamination_evidence': CONTAM_EVIDENCE.get((key, idx), []),
            'isolation_evidence': ISO_EVIDENCE[key],
            'human_intervention_detail': HUMAN[key](idx),
            'entry_mode': {
                'codex': 'container-cli', 'dsh': 'container-headless',
                'workbuddy': 'local queue + connector skill', 'doubao': 'local queue + product GUI session',
            }[key],
            'prompt_file': f'runs/自动化/{run_id}/prompt.md',
            'prompt_sha256': p_sha,
            'prompt_source_sha256': src_sha,
            'prompt_equals_shared_case_prompt': src_sha == SHARED_PROMPT[idx],
            'prompt_note': ('prompt.md 直接等于题面包；本次无附加包装' if p_sha == src_sha
                            else 'prompt.md = 队列执行契约包装 + 题面包；题面包部分哈希与同实例其他产品一致'),
            'input_sha256': in_sha,
            'artifact_path': f'runs/自动化/{run_id}/artifacts/outputs/493-18_{idx}_output.xlsx',
            'artifact_sha256': art_sha,
            'artifact_matches_score_record': art_sha == score.get('artifact_sha256', art_sha),
            'readback_diff_cells_42': len(diff), 'readback_diff_cell_list': diff,
            'raw_official_result': score['status'], 'raw_official_score': raw_num,
            'raw_score_ref': score_ref,
            'report_score': report_score,
            'report_note': ('官方原始通过；因读取同题旧 tc3 结果摘要，按项目规则报告计 0' if (key == 'doubao' and idx == 3)
                            else '与官方原始结果一致'),
            'contamination_status': contam,
            'isolation': {
                'type': iso.get('type') or (rj.get('environment') or {}).get('os'),
                'preflight': iso.get('preflight_ref') or iso.get('preflight') or 'unknown',
                'network_status': net.get('status', 'unknown'),
                'network_reason': net.get('reason', 'unknown'),
            },
            'human_intervention': HUMAN[key](idx)['status'],
            'human_intervention_detail': HUMAN[key](idx),
            'trace_ref': ('runs/自动化/%s/events.jsonl' % run_id) if trace_kind == 'runner_events' else (
                f'runs/自动化/{run_id}/workbuddy-queue/client-trace/tool-events.jsonl' if trace_kind == 'client_trace_partial'
                else DOUBAO_TRACE[idx]),
            'trace_coverage': {
                'runner_events': 'runner/CLI 可见事件；不含内部思考',
                'client_trace_partial': 'partial_run_segment；采集完整度 unknown',
                'product_session_trajectory': '产品会话可见工具调用；仓库外绝对路径，未归档副本',
            }[trace_kind],
            'unknown_fields': [m.get('field') for m in (rj.get('missing') or []) if isinstance(m, dict)],
            'evidence_refs': [f'runs/自动化/{run_id}/run.json', f'runs/自动化/{run_id}/case.json', score_ref],
        }
        if key in ('doubao', 'workbuddy'):
            rec['unknown_fields'] = list(dict.fromkeys(rec['unknown_fields'] + [
                'product.product_version', 'product.model', 'environment.permissions.enforcement']))
        instances.append(rec)

        checks.append({
            'check': f'artifact_hash_and_readback_{key}_{idx}',
            'run_id': run_id, 'artifact_sha256': art_sha,
            'score_recorded_pass': raw_pass, 'readback_diff_cells': len(diff),
            'consistent': (raw_pass == (len(diff) == 0)),
        })

    # 元宝：手动运行，无 prompt 文件、无运行器记录
    yb_hist = load_json('runs/评分/493-18-yuanbao-manual-20261206/history/history-evidence.json')
    yb_scores = {i: load_json(f'runs/评分/493-18-yuanbao-manual-20261206/tc{i}-score.json') for i in (1, 2, 3)}
    for idx, run_id, out_sha, in_sha, size in YUANBAO:
        out = f'F:/test/元宝/493-18_{idx}_output.xlsx'
        actual = sha256(out) if os.path.exists(out) else 'MISSING'
        diff = diff_cells(os.path.join(DATASET, f'{idx}_493-18_answer.xlsx'), out)
        conv_cards = [c['title'] for c in yb_hist['conversations'] if f'493-18_{idx}_output.xlsx' in (c.get('xlsx_cards') or [])]
        instances.append({
            'product_id': 'yuanbao', 'product_label': '元宝专家模式', 'instance': f'tc{idx}',
            'run_id': run_id, 'run_dir': 'runs/评分/493-18-yuanbao-manual-20261206',
            'started_at_utc': None, 'ended_at_utc': None, 'duration_seconds': None,
            'entry_mode': 'manual web session (user-operated); 15 次自动化尝试全部未提交',
            'prompt_file': None, 'prompt_sha256': None, 'prompt_source_sha256': None,
            'prompt_equals_shared_case_prompt': 'unknown',
            'prompt_note': ('任务指令部分与题面包文字一致；但会话中另有“输入文件：…（绝对路径）”一行，'
                            'tc1 至少一条会话在该行后还出现“独立完成。严禁联网搜索答案”。无法对“实际发送字节”计算哈希。'),
            'input_sha256': in_sha,
            'artifact_path': out, 'artifact_sha256': actual,
            'artifact_matches_score_record': actual == out_sha,
            'readback_diff_cells_42': len(diff), 'readback_diff_cell_list': diff,
            'raw_official_result': yb_scores[idx]['status'],
            'raw_official_score': 1 if yb_scores[idx]['status'] == 'passed' else 0,
            'raw_score_ref': f'runs/评分/493-18-yuanbao-manual-20261206/tc{idx}-score.json',
            'report_score': 1 if yb_scores[idx]['status'] == 'passed' else 0,
            'report_note': '官方原始结果即报告计分；隔离与联网条件不满足同条件比较',
            'contamination_status': 'insufficient_evidence_with_open_search',
            'contamination_evidence': ['6 个会话中 5 个回复下方出现“源”控件（会话 1 除外），控件未展开、visible_links 为空',
                                       '会话 1 用户消息含“独立完成。严禁联网搜索答案”，其余会话无',
                                       '无来源链接、无查询词、无服务端检索日志',
                                       '未发现读取答案文件/旧结果的文件路径证据'],
            'isolation_evidence': ISO_EVIDENCE['yuanbao'],
            'human_intervention': HUMAN['yuanbao'](idx)['status'],
            'human_intervention_detail': HUMAN['yuanbao'](idx),
            'isolation': {'type': 'manual-web-session', 'preflight': 'none',
                          'network_status': 'open (联网搜索未关闭)', 'network_reason': 'manual run; 无出口控制记录'},
            'human_intervention': ('全部为人工操作：人工粘贴、人工下载产物；'
                                   + (f'tc1 有 {len(conv_cards)} 条同名产物会话，无法确定评分产物来自哪一条' if idx == 1 and len(conv_cards) > 1 else '')),
            'trace_ref': 'runs/评分/493-18-yuanbao-manual-20261206/history/history-evidence.json + conversation-1..6.png',
            'trace_coverage': '仅界面可见文本与 6 张截图；无内部轨迹、无搜索日志、无时间戳',
            'unknown_fields': ['prompt_sha256', 'sent_message_exact_bytes', 'run_time',
                               'which_conversation_produced_scored_artifact' if idx == 1 else 'search_query_log',
                               'product_version', 'model'],
            'evidence_refs': [
                f'runs/评分/493-18-yuanbao-manual-20261206/tc{idx}-score.json',
                'runs/评分/493-18-yuanbao-manual-20261206/summary.md',
                'runs/评分/493-18-yuanbao-manual-20261206/history/history-evidence.json',
            ],
        })
        checks.append({
            'check': f'artifact_hash_and_readback_yuanbao_{idx}', 'run_id': run_id,
            'artifact_sha256': actual, 'score_recorded_pass': yb_scores[idx]['status'] == 'passed',
            'readback_diff_cells': len(diff),
            'consistent': (yb_scores[idx]['status'] == 'passed') == (len(diff) == 0),
        })

    # 三套口径
    prods = ['dsh', 'codex', 'workbuddy', 'doubao', 'yuanbao']
    def aggregate(selector, denominator_rule):
        rows, total_num, total_den = [], 0, 0
        for p in prods:
            items = [i for i in instances if i['product_id'] == p and selector(i)]
            num = sum(denominator_rule(i) for i in items)
            den = len(items)
            rows.append({'product_id': p, 'instances': [i['instance'] for i in items],
                         'numerator': num, 'denominator': den,
                         'soft': (round(num / den, 6) if den else None),
                         'hard': (1 if den == 3 and num == 3 else (0 if den == 3 else None)),
                         'composition': [{'instance': i['instance'], 'score': denominator_rule(i)} for i in items]})
            total_num += num
            total_den += den
        return {'rows': rows, 'total_numerator': total_num, 'total_denominator': total_den,
                'total_ratio': round(total_num / total_den, 6)}

    accounting = {
        'record_version': '1.0',
        'dataset_task_id': '493-18',
        'answer_position': 'A1:F7',
        'official_comparator': {'revision': 'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2', 'sha256': COMPARATOR_SHA},
        'shared_case_prompt_sha256': SHARED_PROMPT,
        'variants': {
            'A_official_raw': {
                'label': '官方比较器原始结果（分母=每产品 3 例）',
                'detail': aggregate(lambda i: True, lambda i: i['raw_official_score']),
            },
            'B_confirmed_contamination_zeroed': {
                'label': '对确认污染运行按项目规则计 0（分母不变）',
                'detail': aggregate(lambda i: True, lambda i: i['report_score']),
                'note': '仅豆包 tc3 被记 0；其他隔离未验证的运行不因环境风险计 0。',
            },
            'C_contamination_excluded': {
                'label': '排除确认污染实例后的分母（豆包分母变为 2）',
                'detail': aggregate(lambda i: i['contamination_status'] != 'confirmed_contamination',
                                    lambda i: i['raw_official_score']),
                'note': '豆包仅剩 tc1/tc2，hard 因不足 3 例记为不可计算（null）；其余产品分母仍为 3。',
            },
        },
    }

    with open(os.path.join(HERE, 'instances.json'), 'w', encoding='utf-8') as f:
        json.dump({'record_version': '1.0', 'audited_at': '2026-12-13', 'scope': 'SpreadsheetBench 493-18 五款产品 tc1–tc3',
                   'generated_by': 'build-tables.py（只读取数）', 'instances': instances}, f,
                  ensure_ascii=False, indent=2)

    with open(os.path.join(HERE, 'accounting.json'), 'w', encoding='utf-8') as f:
        json.dump(accounting, f, ensure_ascii=False, indent=2)

    with open(os.path.join(HERE, 'checks.json'), 'w', encoding='utf-8') as f:
        json.dump({'record_version': '1.0', 'checks': checks}, f, ensure_ascii=False, indent=2)

    cols = ['product_label', 'instance', 'run_id', 'duration_seconds', 'prompt_sha256', 'input_sha256',
            'artifact_sha256', 'readback_diff_cells_42', 'raw_official_result', 'report_score',
            'contamination_status', 'human_intervention']
    with open(os.path.join(HERE, 'instances.csv'), 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore')
        w.writeheader()
        for i in instances:
            row = {c: ('unknown' if i.get(c) is None else i.get(c)) for c in cols}
            w.writerow(row)

    print('instances:', len(instances))
    for k, v in accounting['variants'].items():
        d = v['detail']
        print(f"{k}: {d['total_numerator']}/{d['total_denominator']} = {d['total_ratio']}")


if __name__ == '__main__':
    build()
