#!/usr/bin/env python3
"""Recompute predeclared 493-18 score variants from audited per-instance facts."""
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PRODUCTS = ["DSH", "Codex", "WorkBuddy", "Doubao", "Yuanbao"]
# Fact source: ../spreadsheetbench-493-18-teacher-followup-20261213/instances.json
# Confirmed layout-only misses: DSH tc2, Codex tc1/tc2, WorkBuddy tc1.
# Confirmed contaminated instance: Doubao tc3. Official pass is preserved.
RAW = {
    "DSH": [1, 0, 1], "Codex": [0, 0, 1], "WorkBuddy": [0, 1, 1],
    "Doubao": [1, 1, 1], "Yuanbao": [1, 1, 1],
}
LAYOUT = {("DSH", "tc2"), ("Codex", "tc1"), ("Codex", "tc2"), ("WorkBuddy", "tc1")}
CONTAM = {("Doubao", "tc3")}
VARIANTS = [
    ("1_official_raw", "官方原始", lambda p, i, s: s, False),
    ("2_official_contamination_zero", "官方原始＋确认污染计零", lambda p, i, s: 0 if (p, i) in CONTAM else s, False),
    ("3_accept_layout", "接受纯布局差异", lambda p, i, s: 1 if (p, i) in LAYOUT else s, False),
    ("4_layout_and_contamination", "接受纯布局差异＋确认污染计零", lambda p, i, s: 0 if (p, i) in CONTAM else (1 if (p, i) in LAYOUT else s), False),
    ("5_exclude_contamination_official", "剔除污染实例后的官方口径", lambda p, i, s: s, True),
    ("6_exclude_contamination_semantic", "剔除污染实例后的语义口径", lambda p, i, s: 1 if (p, i) in LAYOUT else s, True),
]

def main():
    rows=[]
    for vid, label, score_fn, exclude in VARIANTS:
        for p in PRODUCTS:
            vals=[]
            for n, raw in enumerate(RAW[p], 1):
                inst=f"tc{n}"
                if exclude and (p, inst) in CONTAM: continue
                score=score_fn(p, inst, raw); vals.append(score)
                rows.append({"variant_id":vid,"variant":label,"product":p,"instance":inst,"included":True,"official_raw":raw,"layout_only_difference":(p,inst) in LAYOUT,"confirmed_contamination":(p,inst) in CONTAM,"score":score})
            den=len(vals); num=sum(vals)
            rows.append({"variant_id":vid,"variant":label,"product":p,"instance":"PRODUCT_TOTAL","included":True,"official_raw":"","layout_only_difference":"","confirmed_contamination":"","score":f"{num}/{den}","rate":num/den,"percentage_points_vs_variant1":(num/den- sum(RAW[p])/3)*100})
    with (ROOT/"sensitivity.csv").open("w",newline="",encoding="utf-8-sig") as f:
        w=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)));w.writeheader();w.writerows(rows)
    summary={}
    for vid,label,_,_ in VARIANTS:
        summary[vid]={"label":label,"products":{},"sum_across_products":None,"note":"Cross-product sums are descriptive only; denominators and experimental conditions are not pooled."}
        group=[r for r in rows if r["variant_id"]==vid and r["instance"]=="PRODUCT_TOTAL"]
        for r in group: summary[vid]["products"][r["product"]]={"numerator_denominator":r["score"],"rate":r["rate"],"pp_vs_official_raw":round(r["percentage_points_vs_variant1"],2)}
    (ROOT/"sensitivity.json").write_text(json.dumps({"source":"runs/review/spreadsheetbench-493-18-teacher-followup-20261213/instances.json","scoring_frozen_at":"2026-12-18","retrospective":True,"comparator_revision":"e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2","comparator_sha256":"772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8","summary":summary,"rows":rows},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    assert sum(map(sum,RAW.values()))==11
    print(f"OK products={len(PRODUCTS)} variants={len(VARIANTS)} raw=11/15 files=sensitivity.csv,sensitivity.json")
if __name__=="__main__":main()
