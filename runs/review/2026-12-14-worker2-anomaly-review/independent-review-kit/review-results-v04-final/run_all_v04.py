import sys,pathlib,re
kit=pathlib.Path(r'F:\大学\大三上\Harness评测-交付\runs\review\2026-12-14-worker2-anomaly-review\independent-review-kit'); setup=kit/'setup'; sys.path.insert(0,str(setup))
import recalc_engine as e
e.REPO=pathlib.Path(r'F:\大学\大三上\Harness评测-交付'); e.TOOLS=e.REPO/'.cache'/'tools'; e.SOFFICE_BIN=e.TOOLS/'libreoffice'/'program'/'soffice.bin'; e.PROFILE_DIR=e.TOOLS/'lo-profile'; e.FROZEN_PROFILE=setup/'lo-profile-frozen-registrymodifications.xcu'; e.WORK_ROOT=e.TOOLS/'recalc-work'
import score_58296_recalc_v04 as s
out=kit/'review-results-v04-final'; names=[('correct_answer','01-correct-answer'),('cache_missing','02-cache-missing'),('cache_stale','03-cache-stale'),('wrong_formula_right_cache','04-wrong-formula-right-cache'),('broken_header_reference','05-broken-header-reference'),('wrong_reference_range','06-wrong-range'),('values_only_no_formula','07-values-only'),('input_rewritten','08-input-shifted'),('corrupt_package','09-corrupt')]; cases=[]
for i in (1,2,3):
 for n,f in names: cases.append((f'{i}-{n}',n,kit/'materials'/'inputs'/f'{i}_58296_input.xlsx',kit/'materials'/'answers'/f'{i}_58296_answer.xlsx',kit/'materials'/'calibration'/f'instance-{i}'/f'{f}.xlsx'))
for p in sorted((kit/'materials'/'artifacts').glob('*.xlsx')):
 i=int(re.search(r'_(\d)_output',p.stem).group(1)); cases.append((p.stem,p.stem,kit/'materials'/'inputs'/f'{i}_58296_input.xlsx',kit/'materials'/'answers'/f'{i}_58296_answer.xlsx',p))
for fn,case,inp,ans,art in cases:
 sys.argv=['score','--case',case,'--input',str(inp),'--answer',str(ans),'--output',str(art),'--out',str(out/(fn+'.json'))]; s.main()

