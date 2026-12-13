import hashlib, pathlib, sys, zipfile
src=pathlib.Path(sys.argv[1]); dst=pathlib.Path(sys.argv[2])
raw=b'http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes'
needle=b'<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties">'
with zipfile.ZipFile(src,'r') as zin, zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as zout:
    for item in zin.infolist():
        data=zin.read(item.filename)
        if item.filename=='docProps/custom.xml':
            if needle not in data: raise SystemExit('expected root tag not found')
            data=data.replace(needle, needle[:-1]+b' xmlns:vt="'+raw+b'">',1)
        zout.writestr(item,data)
for p in (src,dst):
    print(p, p.stat().st_size, hashlib.sha256(p.read_bytes()).hexdigest())
