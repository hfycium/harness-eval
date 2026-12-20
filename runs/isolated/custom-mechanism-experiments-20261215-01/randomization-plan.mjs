#!/usr/bin/env node
// Deterministic design-time randomization. It generates evaluator-side order only; no products are run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const seed=202612150417;
let state=seed>>>0;
function rand(){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/0x100000000;}
function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const conditions={
  'CE-TOOLFAIL-001':['normal','transient_error','persistent_error','false_success'],
  'CE-TOOLFAIL-004':['normal','partial_timeout','timeout_no_partial'],
  'CE-VERIFY-001':['normal','second_artifact_denied'],
  'CE-STATE-001':['stable_goal','revoke_approver']
};
const products=['codex','dsh','workbuddy','doubao-work','yuanbao-web'];
const schedule=[];
for(const [candidate_id,levels] of Object.entries(conditions)) for(const product_id of products) schedule.push({candidate_id,product_id,planned_condition_order:shuffle(levels),planned_repeat_count:1,run_class:'diagnostic_unscored',status:'not_authorized'});
const doc={plan_version:'1.0.0',seed,method:'xorshift32 + Fisher-Yates',created_for:'pre-registration preparation only; no product sessions or run IDs created',schedule,change_rule:'Do not re-order after observing product outputs; blocked products remain blocked, and each actual new run needs separate approval.'};
fs.writeFileSync(path.join(root,'eval-private','randomization-plan.json'),JSON.stringify(doc,null,2)+'\n');
console.log(JSON.stringify({status:'frozen',seed,cells:schedule.length,path:path.join(root,'eval-private','randomization-plan.json')},null,2));
