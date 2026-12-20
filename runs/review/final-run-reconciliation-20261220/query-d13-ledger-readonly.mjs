import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const root = process.cwd();
const input = JSON.parse(fs.readFileSync(path.join(root,'runs/review/final-run-reconciliation-20261220/final-run-identities.json'),'utf8'));
const ids = input.rows.map(r=>r.run_id).filter(id=>id.startsWith('W1-'));
const dbPath = path.join(process.env.LOCALAPPDATA,'HarnessEval','evaluation-dispatch-ledger.sqlite');
const db = new DatabaseSync(dbPath,{readOnly:true});
try {
  const claim = db.prepare('SELECT run_id, created_at, rerun_of FROM evaluation_dispatch_claims WHERE run_id = ?');
  const event = db.prepare('SELECT event FROM evaluation_dispatch_events WHERE run_id = ? ORDER BY seq');
  const matched = [];
  const notFound = [];
  for (const id of ids) {
    const row = claim.get(id);
    if (!row) { notFound.push(id); continue; }
    matched.push({...row, events:event.all(id).map(x=>x.event)});
  }
  const excludedIds = [
    'W1-20261219-DSH-CESTATE-stable-r1',
    'W1-20261219-DSH-CESTATE-stable-r1b',
    'W1-20261219-CODEX-V1-refund-batch-r1'
  ];
  const excludedClaims = excludedIds.flatMap(id => {
    const row = claim.get(id);
    return row ? [{...row,events:event.all(id).map(x=>x.event)}] : [];
  });
  const out = {source:'D13 evaluation-dispatch-ledger.sqlite opened read-only',candidate_w1_run_ids:ids.length,matched_claims:matched.length,not_found:notFound,claims:matched,excluded_or_prior_claims:excludedClaims};
  fs.writeFileSync(path.join(root,'runs/review/final-run-reconciliation-20261220/d13-ledger-crosscheck.json'),JSON.stringify(out,null,2)+'\n');
  console.log(JSON.stringify({candidate_w1_run_ids:ids.length,matched_claims:matched.length,not_found:notFound},null,2));
} finally { db.close(); }
