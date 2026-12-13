import zipfile
from xml.etree import ElementTree as ET
M="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
def read_rows(path):
    with zipfile.ZipFile(path) as z:
        shared=[]
        if "xl/sharedStrings.xml" in z.namelist():
            root=ET.fromstring(z.read("xl/sharedStrings.xml")); shared=["".join(t.text or "" for t in si.iter(f"{{{M}}}t")) for si in root.findall(f"{{{M}}}si")]
        root=ET.fromstring(z.read("xl/worksheets/sheet1.xml")); rows=[]
        for row in root.findall(f".//{{{M}}}sheetData/{{{M}}}row"):
            cells={}
            for c in row.findall(f"{{{M}}}c"):
                letters="".join(ch for ch in c.attrib["r"] if ch.isalpha()); idx=0
                for ch in letters.upper(): idx=idx*26+ord(ch)-64
                idx-=1; kind=c.attrib.get("t")
                if kind=="inlineStr": val="".join(t.text or "" for t in c.iter(f"{{{M}}}t"))
                else:
                    v=c.find(f"{{{M}}}v"); val=v.text if v is not None and v.text is not None else ""
                    if kind=="s" and val: val=shared[int(val)]
                cells[idx]=val
            rows.append([cells.get(i,"") for i in range(max(cells,default=-1)+1)])
        width=max((len(row) for row in rows),default=0)
        return [row+[""]*(width-len(row)) for row in rows]
