import {readFile, writeFile} from 'node:fs/promises';
const file='runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/work-items.json';
const bundle=JSON.parse(await readFile(file,'utf8'));
const result={
  'sde-create-sqlite-database':{
    run:'2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad',
    prior:'2026-12-12T164806-134Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-10d7d38c',
    priorBase:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/sde-create-sqlite-database',
    output:'artifacts/outputs/financial_report.db', score:'score-local-candidate.json', preflight:'dsh-container-2026-12-12T180423-048Z'
  },
  'ds-find-meeting-spreadsheet':{
    run:'2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e',
    prior:'2026-12-12T165617-280Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-9038eac5',
    priorBase:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/ds-find-meeting-spreadsheet',
    output:'artifacts/outputs/Seed Area Estimates.xlsx', score:'score-local-candidate.json', preflight:'dsh-container-2026-12-12T181114-525Z'
  },
  'admin-ask-for-meeting-feedback':{
    run:'2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09',
    prior:'2026-12-12T165821-294Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-04aa9977',
    priorBase:'runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/admin-ask-for-meeting-feedback',
    output:'artifacts/outputs/meeting_feedback.xlsx', score:'score-local-candidate.json', preflight:'dsh-container-2026-12-12T181350-411Z'
  }
};
const batch='runs/review/theagentcompany-crossharness-synthetic-pilot-20261213';
for(const [taskId,data] of Object.entries(result)){
  const item=bundle.items.find(x=>x.product_id==='dsh'&&x.case_id===`theagentcompany-${taskId}-synthetic-local-0.1.0`);
  if(!item) throw Error(`Missing DSH work item for ${taskId}`);
  const runPath=`runs/${String.fromCharCode(0x81ea,0x52a8,0x5316)}/${data.run}`;
  const score=JSON.parse(await readFile(`${runPath}/score-local-candidate.json`,'utf8'));
  const artifactRefs=score.artifacts.map(x=>`${runPath}/${x.path.startsWith('outputs/')?'artifacts/':''}${x.path}`);
  const evidence=[`${runPath}/run.json`,`${runPath}/trace.json`,`${runPath}/events.jsonl`,`${runPath}/score-local-candidate.json`,`${batch}/preflights/${data.preflight}/run.json`,`${batch}/recovery-hash-check.json`,...artifactRefs,`${batch}/FINAL-RESULTS.md`];
  item.current_stage='review';
  item.next_action='Complete independent review of the Runner task-level request telemetry field; keep actual task API request status unknown until it is instrumented.';
  item.blocker='Runner writes model_request_success=false for task runs because it expects a preflight-only probe-result.json in the task workspace. Preflight API smoke succeeded; visible DSH tool calls/results and usage exist. Do not modify the shared Runner in this task.';
  item.run_status='completed';
  item.artifact_status='valid';
  item.failure_class=null;
  item.scoring_status='scored';
  item.integrity_status='no_violation_observed';
  item.attribution_status='complete';
  item.review_status='pending';
  item.dashboard_sync_status='synced';
  item.current_effective_run_id=data.run;
  item.evidence_paths=[...new Set([...(item.evidence_paths??[]),...evidence])];
  item.attempts=[
    {run_id:data.prior,classification:'historical',status:'prior valid same-version DSH candidate score; matching prompt/input/scorer; wrapper source paths differ',evidence_paths:[`${data.priorBase}/${data.prior}/run.json`,`${data.priorBase}/${data.prior}/score-local-candidate.json`,`${data.priorBase}/${data.prior}/${data.output}`]},
    {run_id:data.run,classification:'current',status:'completed; local candidate scored; repeated same task-visible package; no official score',evidence_paths:evidence}
  ];
}
for(const item of bundle.items.filter(x=>x.product_id!=='dsh')){
  item.run_status='blocked'; item.artifact_status='not_expected'; item.scoring_status='not_applicable'; item.failure_class='environment';
  item.integrity_status='integrity_review'; item.attribution_status='complete'; item.review_status='complete'; item.current_stage='blocked';
  item.blocker='Mac preflight stopped before submission: product-local tools/connections were visible and the read boundary was not demonstrated. No product run or score exists.';
  item.next_action='Disable or technically restrict local tools/connections, prove the boundary with configuration evidence and harmless synthetic canaries, then request a fresh preflight review.';
  item.requires_user_action=true; item.current_effective_run_id=null; item.dashboard_sync_status='synced';
  item.evidence_paths=[...new Set([...(item.evidence_paths??[]),`${batch}/mac-preflight-handoff.md`,`${batch}/FINAL-RESULTS.md`])];
  item.attempts=[];
}
await writeFile(file,JSON.stringify(bundle,null,2)+'\n','utf8');
console.log(JSON.stringify({updated:file,dsh_items:3,mac_blocked_items:9},null,2));
