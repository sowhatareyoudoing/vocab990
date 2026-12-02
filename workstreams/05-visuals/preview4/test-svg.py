import json, pathlib, hashlib, re, xml.etree.ElementTree as ET
p=pathlib.Path(__file__).resolve().parent
m=json.loads((p/'manifest.json').read_text())
tags={'svg','title','desc','g','rect','path','circle','ellipse','line','text','polygon','polyline'}
attrs={'viewBox','role','aria-labelledby','id','width','height','rx','ry','x','y','x1','x2','y1','y2','cx','cy','r','d','points','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','font-family','font-weight','font-size','text-anchor'}
for a in m['assets']:
    path=p/a['path']
    raw=path.read_bytes()
    assert len(raw)==a['bytes'] and hashlib.sha256(raw).hexdigest()==a['sha256']
    assert not re.search(rb'<!|<\?|\burl\s*\(|&|javascript:|data:',raw,re.I)
    root=ET.fromstring(raw)
    assert root.tag=='{http://www.w3.org/2000/svg}svg' and root.attrib['viewBox']=='0 0 360 224'
    for n in root.iter():
        assert n.tag.startswith('{http://www.w3.org/2000/svg}') and n.tag.split('}')[1] in tags
        assert set(n.attrib)<=attrs
        for k,v in n.attrib.items():
            assert not re.search(r'[<>&]',v)
            if k in {'fill','stroke'}: assert re.fullmatch(r'(none|#[0-9a-f]{3,8})',v,re.I)
    print('PASS XML SHA256 allowlist',a['wordId'])
print(len(m['assets']),'SVG checks PASS')
