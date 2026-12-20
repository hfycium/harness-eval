import sys,pathlib,json,argparse,hashlib
kit=pathlib.Path(r'F:\大学\大三上\Harness评测-交付\runs\review\2026-12-14-worker2-anomaly-review\independent-review-kit'); setup=kit/'setup'; sys.path.insert(0,str(setup)); import recalc_engine as e; import score_58296_recalc_v04 as s
e.REPO=pathlib.Path(r'F:\大学\大三上\Harness评测-交付'); e.TOOLS=e.REPO/'.cache'/'tools'; e.SOFFICE_BIN=e.TOOLS/'libreoffice'/'program'/'soffice.bin'; e.PROFILE_DIR=e.TOOLS/'lo-profile'; e.FROZEN_PROFILE=setup/'lo-profile-frozen-registrymodifications.xcu'; e.WORK_ROOT=e.TOOLS/'recalc-work'
out=kit/'review-results-v04'; fx=out/'error-fixtures'; fx.mkdir(exist_ok=True); (fx/'corrupt.xlsx').write_bytes(b'not an OOXML zip'); inp=kit/'materials'/'inputs'/'1_58296_input.xlsx'; ans=kit/'materials'/'answers'/'1_58296_answer.xlsx'; art=kit/'materials'/'artifacts'/'WorkBuddy-tc1_58296_1_output.xlsx'
def run(name,i,a,o,engine=None):
 old=e.SOFFICE_BIN
 if engine: e.SOFFICE_BIN=engine
 args=argparse.Namespace(case=name,input=str(i),answer=str(a),output=str(o),out='unused',emit_score=False)
 try: result=s.score(args)
 except Exception as ex: result={'uncaught':type(ex).__name__+': '+str(ex)}
 finally: e.SOFFICE_BIN=old
 (out/f'exception-{name}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8'); print(name,result.get('verdict'),result.get('failure') or result.get('reason'))
run('corrupt_artifact',inp,ans,fx/'corrupt.xlsx'); run('corrupt_input',fx/'corrupt.xlsx',ans,art); run('corrupt_answer',inp,fx/'corrupt.xlsx',art); run('missing_artifact',inp,ans,fx/'missing.xlsx'); run('engine_unavailable',inp,ans,art,fx/'no-such-soffice.bin')
script=setup/'score_58296_recalc_v04.py'; digest=hashlib.sha256(script.read_bytes()).hexdigest();
for p in sorted((out).glob('*.json')):
 try:
  d=json.loads(p.read_text(encoding='utf-8'))
  if d.get('scorer')=='local_58296_recalc_v04_candidate': d['scorer_sha256']=digest; p.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
 except Exception: pass
manifest={'scorer':'local_58296_recalc_v04_candidate','scorer_path':str(script),'scorer_sha256':digest,'engine':'LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5','engine_binary_sha256':'98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a','profile_sha256':e.profile_digest(),'python':'3.12.13','openpyxl':'3.1.5'}
(out/'candidate-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8'); print('HASH',digest)
