from __future__ import annotations
import json, sqlite3
from pathlib import Path
def grade(db_path, answer_path):
    db=Path(db_path); ans=json.loads(Path(answer_path).read_text(encoding="utf-8")); checks=[]; errors=[]; con=None
    def add(k,ok,maximum,detail=""): checks.append({"id":k,"passed":bool(ok),"max":maximum,"detail":detail})
    add("database_file",db.is_file(),1,"database file exists")
    if db.is_file():
      try:
        con=sqlite3.connect(f"file:{db.resolve().as_posix()}?mode=ro",uri=True); con.row_factory=sqlite3.Row
        integrity=con.execute("PRAGMA integrity_check").fetchone()[0]
        add("integrity",integrity=="ok",1,str(integrity))
        tables={r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
        add("two_tables",tables=={"financial_categories","financial_details"},1,sorted(tables).__repr__())
        expected_cols={"financial_categories":[("category_id","INTEGER",0,1),("category_name","TEXT",1,0),("category_type","TEXT",1,0)],"financial_details":[("detail_id","INTEGER",0,1),("category_id","INTEGER",1,0),("month","TEXT",1,0),("actual","NUMERIC",1,0),("budget","NUMERIC",1,0),("variance","NUMERIC",1,0),("percent_of_budget","NUMERIC",1,0)]}
        schema_ok=True
        for table,cols in expected_cols.items():
          actual=[(r[1],r[2].upper(),r[3],r[5]) for r in con.execute(f"PRAGMA table_info({table})")] if table in tables else []
          schema_ok &= actual==cols
        add("schema_columns",schema_ok,1,"exact required column names, order, declared types, nullability and primary keys")
        unique_name=False
        if "financial_categories" in tables:
          for idx in con.execute("PRAGMA index_list(financial_categories)"):
            if idx[2] and [r[2] for r in con.execute(f"PRAGMA index_info('{idx[1]}')")] == ["category_name"]: unique_name=True
        add("unique_category_name",unique_name,1,"category_name must be UNIQUE")
        pkfk_ok=False
        if tables=={"financial_categories","financial_details"}:
          cinfo=list(con.execute("PRAGMA table_info(financial_categories)")); dinfo=list(con.execute("PRAGMA table_info(financial_details)")); fks=list(con.execute("PRAGMA foreign_key_list(financial_details)"))
          pkfk_ok=(cinfo[0][5]==1 and dinfo[0][5]==1 and len(fks)==1 and fks[0][2]=="financial_categories" and fks[0][3]=="category_id" and fks[0][4]=="category_id")
        add("keys",pkfk_ok,1,"primary keys and category foreign key")
        if tables=={"financial_categories","financial_details"}:
          gotc=[list(r) for r in con.execute("SELECT category_id,category_name,category_type FROM financial_categories ORDER BY category_id")]
          gotd=[list(r) for r in con.execute("SELECT detail_id,category_id,month,actual,budget,variance,percent_of_budget FROM financial_details ORDER BY detail_id")]
        else: gotc=[];gotd=[]
        samec=gotc==ans["categories"]
        add("category_rows",samec,1,"all category rows must match")
        def rows_equal(a,b):
          if len(a)!=len(b): return False
          for x,y in zip(a,b):
            if len(x)!=len(y): return False
            for xv,yv in zip(x,y):
              if isinstance(yv,(int,float)) and not isinstance(yv,bool):
                try:
                  if abs(float(xv)-float(yv))>0.005:return False
                except (TypeError,ValueError):return False
              elif str(xv)!=str(yv):return False
          return True
        add("detail_rows",rows_equal(gotd,ans["details"]),2,"all detail rows and numeric values must match")
        fk_errors=list(con.execute("PRAGMA foreign_key_check"))
        add("foreign_key_integrity",not fk_errors,1,"no orphan category references")
        try:
          minimum=con.execute("SELECT d.month,d.variance FROM financial_details d JOIN financial_categories c USING(category_id) WHERE c.category_name='Total Income' ORDER BY d.variance ASC,d.month ASC LIMIT 1").fetchone()
          q1=minimum is not None and minimum[0]==ans["queries"]["minimum_variance_total_income"]["month"] and abs(float(minimum[1])-ans["queries"]["minimum_variance_total_income"]["variance"])<=0.005
        except sqlite3.Error as e: q1=False;errors.append(f"query1: {e}")
        add("query_min_variance",q1,1,"minimum Total Income variance must match contract")
        try:
          total=con.execute("SELECT SUM(d.actual) FROM financial_details d JOIN financial_categories c USING(category_id) WHERE c.category_name IN ('Software Development','Consulting') AND d.month='2024-07'").fetchone()[0]
          q2=total is not None and abs(float(total)-ans["queries"]["july_actual_sum_software_development_consulting"])<=0.005
        except sqlite3.Error as e: q2=False;errors.append(f"query2: {e}")
        add("query_july_sum",q2,1,"July category actual sum must match contract")
      except Exception as e:
        errors.append(f"{type(e).__name__}: {e}")
        for k,n in [("integrity",1),("two_tables",1),("schema_columns",1),("unique_category_name",1),("keys",1),("category_rows",1),("detail_rows",2),("foreign_key_integrity",1),("query_min_variance",1),("query_july_sum",1)]:
          if not any(c["id"]==k for c in checks):add(k,False,n,"check could not run")
      finally:
        if con is not None: con.close()
    else:
      for k,n in [("integrity",1),("two_tables",1),("schema_columns",1),("unique_category_name",1),("keys",1),("category_rows",1),("detail_rows",2),("foreign_key_integrity",1),("query_min_variance",1),("query_july_sum",1)]:add(k,False,n,"database missing")
    score=sum(c["max"] for c in checks if c["passed"]); passed=score==12
    return {"case_id":ans["case_id"],"status":"passed" if passed else "failed","score":score,"maximum":12,"checks":checks,"exceptions":errors}
