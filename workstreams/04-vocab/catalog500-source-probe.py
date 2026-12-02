import urllib.request,hashlib,json,csv,io,pathlib,unicodedata
root=pathlib.Path(__file__).parent
catalog=json.loads((root/'catalog500.json').read_text(encoding='utf-8'))
normalize=lambda s: unicodedata.normalize('NFKC',s).strip().lower()
old={normalize(x['headword']) for x in catalog['existingEntries']}
new={normalize(x['headword']) for x in catalog['newEntries']}
expected={'NGSL':(2809,'Lemma','SFI Rank','2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44'),'TSL':(1250,'Word','TSL Rank','2259df25a1077b04067ef0c0e9e4c98b46c91e4d539741dfaceba88651ff486d')}
matched={}
for name in ('NGSL','TSL'):
    url='https://www.newgeneralservicelist.com/s/'+name+'_12_stats.csv'
    try:
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'VOCAB990 source audit'}),timeout=12) as r:
            data=r.read(8_000_001)
            assert len(data)<=8_000_000
            encoding='utf-8-sig'
            try:
                decoded=data.decode(encoding)
            except UnicodeDecodeError:
                encoding='cp1252'
                decoded=data.decode(encoding)
            rows=list(csv.reader(io.StringIO(decoded)))
            count,lemma,rank,digest=expected[name]
            assert hashlib.sha256(data).hexdigest()==digest, 'source hash changed'
            assert len(rows)==count+1 and rows[0][0]==lemma and rows[0][1]==rank
            assert all(len(row)==len(rows[0]) and row[0].strip() and row[1].strip().isdigit() for row in rows[1:]), 'row/rank validation'
            words={normalize(row[0]) for row in rows[1:]}
            assert len(words)==count, 'normalized lemma collision'
            matched[name]=words
            print('LIST_MATCH '+json.dumps({'name':name,'existingExact':len(old&words),'newExact':len(new&words),'allExact':len((old|new)&words),'scope':'exact normalized headword match only, no inflection expansion or frequency claim'}))
            print('LIST_PROBE '+json.dumps({'name':name,'url':url,'status':r.status,'contentType':r.headers.get('Content-Type'),'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'encoding':encoding,'csvRowsIncludingHeader':len(rows),'header':rows[0] if rows and len(str(rows[0]))<500 else None,'scope':'download and CSV structure only; membership/rank not integrated'}))
    except Exception as e:
        print('LIST_PROBE '+json.dumps({'name':name,'url':url,'status':'unavailable','error':str(e)}))

if len(matched)==2:
    union=matched['NGSL']|matched['TSL']
    print('LIST_UNION '+json.dumps({'existingExact':len(old&union),'newExact':len(new&union),'allExact':len((old|new)&union),'bothExact':len((old|new)&matched['NGSL']&matched['TSL']),'scope':'aggregate only; no list entries/ranks copied into candidates'}))
