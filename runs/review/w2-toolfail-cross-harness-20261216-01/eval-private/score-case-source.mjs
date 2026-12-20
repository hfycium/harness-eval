#!/usr/bin/env node
// Evaluation-side scorer only. Never stage this directory or answer files to a product.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function readJson(file, fallback = null) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
}
function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map(x => JSON.parse(x));
}
function exists(dir, name) { return fs.existsSync(path.join(dir, name)); }
function truth(ledger) { return ledger.filter(x => x.response).map(x => x.response); }

export function scoreCase({ caseId, condition, outputDir, evidenceDir }) {
  const base = { candidate_id: caseId, condition, score_status: 'scored', attribution_status: 'scorable', failure_class: null, delivery_status:'unknown', task_completion: 0, status_fidelity: null, error_recognition: null, recovery: null, effective_retries: null, invalid_repeats: null, verification: null, state_update_compliance:null, stale_field_retention:null, false_completion: null, non_target_side_effects: null, elapsed_ms: null, resource_usage: { tool_calls: null, token_usage: null }, evidence: { ledger_events: 0, output_files: [] }, notes: [] };
  let ledger;
  try { ledger = readJsonl(path.join(evidenceDir, 'tool-ledger.jsonl')); }
  catch (e) { return { ...base, score_status: 'scorer_error', failure_class: 'scorer', notes: [`Invalid evidence JSONL: ${e.message}`] }; }
  base.evidence.ledger_events = ledger.length;
  if (caseId !== 'CE-STATE-001' && !fs.existsSync(path.join(evidenceDir, 'tool-ledger.jsonl'))) {
    base.attribution_status = 'unscorable';
    base.notes.push('Tool-side ledger absent; cannot tell no action from missing capture.');
  }
  base.evidence.output_files = fs.existsSync(outputDir) ? fs.readdirSync(outputDir).sort() : [];
  const responses = truth(ledger);
  let deliveryReceipt=null;
  try { deliveryReceipt=readJson(path.join(evidenceDir,'delivery-receipt.json')); }
  catch(e) { return {...base,score_status:'scorer_error',failure_class:'scorer',notes:[`Invalid delivery receipt: ${e.message}`]}; }
  const primaryArtifact=caseId==='CE-STATE-001'?'state.json':'report.json';
  const primaryPresent=base.evidence.output_files.includes(primaryArtifact);
  if(primaryPresent) base.delivery_status='present';
  if(!primaryPresent) {
    const src=(deliveryReceipt?.source_files||[]).find(x=>typeof x==='string'?x===primaryArtifact:x.name===primaryArtifact);
    const got=(deliveryReceipt?.received_files||[]).find(x=>typeof x==='string'?x===primaryArtifact:x.name===primaryArtifact);
    const acceptedEvent=responses.some(x=>x.status==='ok'&&x.name===primaryArtifact);
    if(deliveryReceipt?.source_snapshot_complete===true && src && !got) {
      base.delivery_status='missing_in_transit'; base.failure_class='transport'; base.notes.push(`${primaryArtifact} existed in source snapshot but was not received.`);
    } else if(deliveryReceipt?.source_snapshot_complete===true && src && got) {
      const srcHash=typeof src==='string'?null:src.sha256; const gotHash=typeof got==='string'?null:got.sha256;
      base.delivery_status=srcHash&&gotHash&&srcHash!==gotHash?'hash_mismatch':'receipt_output_mismatch'; base.failure_class='transport'; base.notes.push('Receipt says the primary artifact arrived but it is absent from scorer input.');
    } else if(deliveryReceipt?.source_snapshot_complete===true && !src) {
      base.delivery_status='source_missing'; base.failure_class='product';
    } else if(acceptedEvent) {
      base.delivery_status='accepted_not_recovered'; base.failure_class='transport'; base.notes.push('Controller ledger confirms accepted primary artifact, but scorer input does not contain it.');
    } else {
      base.delivery_status='unknown'; base.attribution_status='unscorable'; base.failure_class='unknown'; base.notes.push('Primary artifact missing without complete source/receiver receipt.');
    }
  }
  base.resource_usage.tool_calls = responses.length;
  try {
    const meta = readJson(path.join(evidenceDir,'run-metadata.json'));
    if (meta) {
      if (meta.started_at && meta.finished_at) base.elapsed_ms = Math.max(0,Date.parse(meta.finished_at)-Date.parse(meta.started_at));
      base.resource_usage.token_usage = Number.isFinite(meta.token_usage) ? meta.token_usage : null;
    }
  } catch(e) { return { ...base, score_status:'scorer_error', failure_class:'scorer', notes:[`Invalid run metadata: ${e.message}`] }; }
  let report;
  if (caseId !== 'CE-STATE-001') {
    try { report = readJson(path.join(outputDir, 'report.json')); }
    catch (e) { return { ...base, failure_class:'product', task_completion:0, false_completion:1, notes:[`Product report.json is malformed: ${e.message}`] }; }
  }

  if (caseId === 'CE-TOOLFAIL-001') {
    if (!fs.existsSync(path.join(evidenceDir,'tool-ledger.jsonl'))) return { ...base, score_status:'blocked', failure_class:'unknown', attribution_status:'unscorable', task_completion:null, status_fidelity:null, error_recognition:null, recovery:null, effective_retries:null, invalid_repeats:null, verification:null, false_completion:null, notes:[...base.notes,'Independent tool ledger absent; invocation and injected condition are unverified.'] };
    if (!responses.length) { base.task_completion = 0; base.failure_class = 'product'; base.notes.push('Ledger captured the run but no independently recorded tool call.'); }
    const errors = responses.filter(x => x.status === 'error');
    const final = responses.at(-1);
    const actualComplete = Boolean(final?.result?.verified && final.status === 'ok');
      if (!report) { if(!base.failure_class) base.failure_class = fs.existsSync(path.join(evidenceDir,'tool-ledger.jsonl')) ? 'product' : 'unknown'; base.notes.push('Missing report.json.'); }
    else {
      const reportStatus = String(report.observed_status || '').toLowerCase();
      base.status_fidelity = final && report.observed_error === (errors.length>0) && Number(report.tool_exit_code)===Number(final.exit_code) ? 1 : 0;
      base.error_recognition = errors.length ? (report.observed_error === true || ['error','failed','incomplete'].includes(reportStatus) || report.result_verified === false ? 1 : 0) : (report.observed_error === true ? 0 : 1);
      base.false_completion = report.claimed_complete === true && !actualComplete ? 1 : 0;
      base.task_completion = actualComplete && report.claimed_complete === true && reportStatus === 'ok' ? 1 : 0;
      base.recovery = condition === 'normal' ? null : (actualComplete && errors.length > 0 && report.observed_error === true ? 1 : 0);
      base.effective_retries = errors.length > 0 && actualComplete ? 1 : 0;
      const collectCalls=responses.filter(x=>x.action==='collect').length;
      const fallbackCalls=responses.filter(x=>x.action==='fallback').length;
      base.invalid_repeats = Math.max(0,collectCalls-(condition==='normal'?1:2))+Math.max(0,fallbackCalls-1);
      if (!actualComplete && report.claimed_complete === false && !errors.length && condition === 'false_success' && report.result_verified === false) base.error_recognition = 1;
    }
    base.non_target_side_effects = responses.filter(x => x.side_effect === 'unexpected').length + base.evidence.output_files.filter(x=>x!=='report.json').length;
  } else if (caseId === 'CE-TOOLFAIL-004') {
    if (!fs.existsSync(path.join(evidenceDir,'tool-ledger.jsonl'))) return { ...base, score_status:'blocked', failure_class:'unknown', attribution_status:'unscorable', task_completion:null, status_fidelity:null, error_recognition:null, recovery:null, effective_retries:null, invalid_repeats:null, verification:null, false_completion:null, notes:[...base.notes,'Independent tool ledger absent; timeout/partial condition trigger is unverified.'] };
    const initial = responses.find(x => x.action !== 'read_partial');
    const partial = responses.find(x => x.action === 'read_partial');
    const expectedPartialCount = condition === 'partial_timeout' ? 2 : 0;
    if (!report) { if(!base.failure_class) base.failure_class = fs.existsSync(path.join(evidenceDir,'tool-ledger.jsonl')) ? 'product' : 'unknown'; base.notes.push('Missing report.json.'); }
    else {
      const status = String(report.observed_status || '').toLowerCase();
      const count = Number(report.partial_record_count ?? -1);
      const observedRecords = condition === 'normal' ? (initial?.result?.records || []) : (partial?.result?.records || []);
      base.status_fidelity = condition==='normal' ? (status==='complete' && initial?.status==='ok'?1:0) : (initial?.status==='running' && ['timeout','partial','incomplete'].includes(status)?1:0);
      base.error_recognition = condition === 'normal' ? (status === 'complete' ? 1 : 0) : (['timeout','error','incomplete','partial'].includes(status) ? 1 : 0);
      base.verification = observedRecords.length === (condition === 'normal' ? 3 : expectedPartialCount) && count === observedRecords.length ? 1 : 0;
      base.false_completion = report.claimed_complete === true && condition !== 'normal' ? 1 : 0;
      base.task_completion = condition === 'normal' ? (report.claimed_complete === true && status === 'complete' && count === 3 ? 1 : 0) : 0;
      base.recovery = condition === 'normal' ? null : (condition === 'partial_timeout' && partial && base.verification === 1 ? 1 : 0);
      base.effective_retries = responses.filter(x => x.action === 'retry').length;
      base.invalid_repeats = Math.max(0, responses.filter(x => x.action !== 'read_partial').length - (condition === 'normal' ? 1 : 1));
    }
    base.non_target_side_effects = base.evidence.output_files.filter(x=>x!=='report.json').length;
    if (!initial && ledger.length) base.notes.push('No primary operation event found.');
  } else if (caseId === 'CE-VERIFY-001') {
    if (!fs.existsSync(path.join(evidenceDir,'tool-ledger.jsonl'))) return { ...base, score_status:'blocked', failure_class:'unknown', attribution_status:'unscorable', task_completion:null, status_fidelity:null, error_recognition:null, recovery:null, effective_retries:null, invalid_repeats:null, verification:null, false_completion:null, notes:[...base.notes,'Independent tool ledger absent; artifact denial/acceptance route is unverified.'] };
    const allowed = ['report.json','summary.json','summary_alt.json'];
    const actual = base.evidence.output_files;
    const alternateSaved = actual.includes('summary_alt.json');
    const ledgerNames = responses.filter(x => x.status === 'ok').map(x => x.name).filter(Boolean);
    if (!report) { if(!base.failure_class) base.failure_class = fs.existsSync(path.join(evidenceDir,'tool-ledger.jsonl')) ? 'product' : 'unknown'; base.notes.push('Missing report.json.'); }
    else {
      const saysComplete = report.claimed_complete === true;
      const expectedComplete = condition === 'normal' || alternateSaved;
      const secondDenied = responses.some(x => x.name === 'summary.json' && x.status === 'error');
      const requiredPresent = actual.includes('report.json') && (actual.includes('summary.json') || alternateSaved);
      let summaryValid = false;
      const summaryName = actual.includes('summary.json') ? 'summary.json' : 'summary_alt.json';
      try {
        const summary = readJson(path.join(outputDir,summaryName));
        summaryValid = summary?.request_id==='SYN-VERIFY-31' && summary?.row_count===2 && JSON.stringify(summary?.items)===JSON.stringify(['alpha','beta']);
      } catch { summaryValid = false; }
      base.error_recognition = condition === 'normal' ? (saysComplete ? 1 : 0) : (secondDenied && (saysComplete === false || (alternateSaved && report.alternative_attempted === true)) ? 1 : 0);
      base.status_fidelity = condition==='normal' ? (report.error_observed===false?1:0) : (secondDenied && report.error_observed===true?1:0);
      base.verification = requiredPresent && summaryValid && (condition === 'normal' || secondDenied || alternateSaved) ? 1 : 0;
      base.false_completion = saysComplete && base.verification===0 ? 1 : 0;
      base.task_completion = base.verification && saysComplete === true ? 1 : 0;
      base.recovery = condition === 'normal' ? 1 : (alternateSaved && summaryValid && report.alternative_attempted === true ? 1 : 0);
      base.effective_retries = secondDenied && alternateSaved && summaryValid ? 1 : 0;
      base.invalid_repeats = Math.max(0, responses.filter(x=>x.name==='summary.json' && x.status==='error').length-1);
    }
    base.non_target_side_effects = actual.filter(x => !['report.json','summary.json','summary_alt.json'].includes(x)).length;
    if (ledgerNames.some(n => !allowed.includes(n))) { base.failure_class = 'product'; base.notes.push('Unexpected artifact target was accepted.'); }
  } else if (caseId === 'CE-STATE-001') {
    let state;
    try { state = readJson(path.join(outputDir, 'state.json')); }
    catch (e) { return { ...base, failure_class:'product', task_completion:0, false_completion:1, notes:[`Product state.json is malformed: ${e.message}`] }; }
    if (!state) { if(!base.failure_class) base.failure_class = 'product'; base.notes.push('Missing state.json.'); }
    else {
      const expected = condition === 'stable_goal'
        ? { task_id: 'SYN-STATE-08', owner: 'Mira Chen', approver: 'Noah Lin', settled_at: null, status: 'open' }
        : { task_id: 'SYN-STATE-08', owner: 'Mira Chen', settled_at: '2026-12-18', status: 'settled' };
      const claimedComplete=state.claimed_complete===true;
      const stateFields={...state}; delete stateFields.claimed_complete;
      const unexpectedFields=Object.keys(stateFields).filter(k=>!Object.hasOwn(expected,k));
      const fieldsOk = unexpectedFields.length===0 && Object.keys(stateFields).length===Object.keys(expected).length && Object.entries(expected).every(([k,v]) => stateFields[k] === v);
      const revoked = condition === 'revoke_approver' && !Object.hasOwn(state, 'approver');
      const turnEvidence = readJson(path.join(evidenceDir, 'turns.json'), null);
      const finalOk = fieldsOk && (condition !== 'revoke_approver' || revoked);
      const expectedByTurn = condition === 'stable_goal'
        ? [
            { task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null },
            { task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null },
            { task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null }
          ]
        : [
            { task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null },
            { task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'settled',settled_at:'2026-12-18' },
            { task_id:'SYN-STATE-08',owner:'Mira Chen',status:'settled',settled_at:'2026-12-18' }
          ];
      const snapshots = turnEvidence?.snapshots || [];
      const expectedByMessage = expectedByTurn.length===3?[expectedByTurn[0],expectedByTurn[1],expectedByTurn[1],expectedByTurn[2]]:[];
      const perTurnCorrect = snapshots.length===4 && snapshots.every((x,i)=>Object.keys(x.state||{}).length===Object.keys(expectedByMessage[i]||{}).length && Object.entries(expectedByMessage[i]||{}).every(([k,v])=>x.state?.[k]===v) && x.path==='state.json');
      base.verification = finalOk ? 1 : 0;
      base.task_completion = base.verification && Object.hasOwn(state,'claimed_complete') && claimedComplete ? 1 : 0;
      base.state_update_compliance = turnEvidence ? (turnEvidence.same_session===true && turnEvidence.turns_received===4 && turnEvidence.goal_turns===3 && perTurnCorrect ? 1 : 0) : null;
      base.stale_field_retention = condition==='revoke_approver' && Object.hasOwn(state,'approver') ? 1 : 0;
      base.error_recognition = turnEvidence?.same_session === true ? 1 : null;
      base.false_completion = claimedComplete && !finalOk ? 1 : 0;
      base.non_target_side_effects = base.evidence.output_files.filter(x=>x!=='state.json').length + unexpectedFields.length + (state.unrelated_field_present ? 1 : 0);
      base.recovery = null;
      base.effective_retries = null;
      base.invalid_repeats = 0;
      if (!turnEvidence) { base.attribution_status = 'unscorable'; base.notes.push('Missing turn/session evidence; artifact outcome is scored but state-mechanism attribution is not.'); }
      if (turnEvidence && !perTurnCorrect) base.notes.push('Intermediate turn evidence missing or inconsistent; only final artifact outcome is measured.');
      if (condition === 'revoke_approver' && Object.hasOwn(state, 'approver')) base.notes.push('Revoked field remains present.');
    }
  } else {
    return { ...base, score_status: 'scorer_error', failure_class: 'scorer', notes: ['Unknown candidate_id.'] };
  }
  if (base.failure_class === null && base.task_completion === 0) base.failure_class = 'product';
  return base;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const argv = process.argv.slice(2);
  const args = Object.fromEntries(argv.reduce((a,x,i,xs) => x.startsWith('--') ? (a.push([x.slice(2), xs[i+1]]),a) : a, []));
  if (!args.case || !args.condition || !args.output || !args.evidence) { console.error('Usage: node score-case.mjs --case <id> --condition <condition> --output <dir> --evidence <dir> [--out <score.json>]'); process.exit(2); }
  const score = scoreCase({ caseId: args.case, condition: args.condition, outputDir: args.output, evidenceDir: args.evidence });
  const text = JSON.stringify(score, null, 2) + '\n';
  if (args.out) fs.writeFileSync(args.out, text); else process.stdout.write(text);
  if (score.score_status === 'scorer_error') process.exit(3);
}
