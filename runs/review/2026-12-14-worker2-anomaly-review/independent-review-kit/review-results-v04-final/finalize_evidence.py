import json,pathlib,hashlib
kit=pathlib.Path(r'F:\大学\大三上\Harness评测-交付\runs\review\2026-12-14-worker2-anomaly-review\independent-review-kit'); out=kit/'review-results-v04-final'; scorer=kit/'setup'/'score_58296_recalc_v04.py'; sh=hashlib.sha256(scorer.read_bytes()).hexdigest(); exp=json.loads((kit/'materials'/'calibration-expected.json').read_text(encoding='utf-8'))['expected']; recs={p.stem:json.loads(p.read_text(encoding='utf-8')) for p in out.glob('*.json') if p.stem not in {'run_all_v04'}}
for p in out.glob('*.json'):
 try:
  d=json.loads(p.read_text(encoding='utf-8'))
  if d.get('scorer')=='local_58296_recalc_v04_candidate': d['scorer_sha256']=sh; p.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
 except Exception: pass
cal=[]
for i in (1,2,3):
 for n,e in exp.items():
  d=recs[f'{i}-{n}']; cal.append((i,n,e['expected_verdict'],d['verdict']))
match=sum(a==b for _,_,a,b in cal); artifacts={k:v['verdict'] for k,v in recs.items() if k.startswith(('WorkBuddy','DoubaoWork'))}
manifest={'candidate':'local_58296_recalc_v04_candidate','candidate_sha256':sh,'engine':'LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5','engine_binary_sha256':'98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a','frozen_profile_sha256':'6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55','python':'3.12.13','openpyxl':'3.1.5','calibration_count':len(cal),'calibration_contract_matches':match,'calibration_results':[{'instance':i,'case':n,'expected':a,'actual':b} for i,n,a,b in cal],'artifact_verdicts':artifacts,'no_official_scores':all(recs[k].get('official_score') is None for k in artifacts)}
(out/'candidate-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
report=['# Worker 1 · 58296 scorer v0.4 修复复核交接','',f'- Scorer: `local_58296_recalc_v04_candidate`','- Scorer SHA-256: `'+sh+'`','- Engine: LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5','- Engine binary SHA-256: `98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a`','- Frozen profile SHA-256: `6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55`','- Selftest: caches stripped, G4:G11 all recomputed (8/8).','',f'## Calibration: {match}/27 match expected verdicts','', '|case|expected|actual|','|---|---|---|']
report += [f'|{i}-{n}|{a}|{b}|' for i,n,a,b in cal]
report += ['', '## Existing artifacts', '', '|artifact|verdict|output SHA-256|official score|', '|---|---|---|---|']
for k in sorted(artifacts): report.append(f'|{k}|{recs[k]["verdict"]}|{recs[k]["hashes"]["output_sha256"]}|{recs[k].get("official_score")}|')
report += ['', '## Exception path checks', '', '- Malformed artifact and missing artifact return `delivery_error` with phase, exception type/message, available hashes, and official score null.','- Malformed frozen input and reference answer return `evaluation_error` with role-specific phase.','- Missing LibreOffice binary returns `evaluation_error` at recalculation phase.','- Unexpected scorer exceptions are caught by `main()` and returned as `evaluation_error` phase `scorer_unhandled`; they do not become content verdicts. Evidence JSONs and disposable fixtures are under this directory.','', '## Limits / acceptance', '', '- Independent-review procedure was compromised: earlier run saw the calibration contract before judgments, and scorer execution preceded artifact interpretation. The v0.4 rerun is same-agent verification, not independent blind review and not human review.','- Candidate remains unfrozen pending a fresh reviewer who has not seen scorer source/construction, contracts, or author verdicts.','- Existing v0.3 records, original inputs/artifacts, historical scores, and panel were not modified. Official scores remain null.','- OpenSpec strict change validation passed after adding explicit artifact-vs-evaluator error requirements.']
(kit/'review-handoff-v04.md').write_text('\n'.join(report)+'\n',encoding='utf-8')
print(json.dumps({'sha256':sh,'calibration':f'{match}/27','artifacts':artifacts,'records':len(recs)},ensure_ascii=False))
