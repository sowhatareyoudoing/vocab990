import urllib.request,hashlib,json,csv,io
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
            print('LIST_PROBE '+json.dumps({'name':name,'url':url,'status':r.status,'contentType':r.headers.get('Content-Type'),'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'encoding':encoding,'csvRowsIncludingHeader':len(rows),'header':rows[0] if rows and len(str(rows[0]))<500 else None,'scope':'download and CSV structure only; membership/rank not integrated'}))
    except Exception as e:
        print('LIST_PROBE '+json.dumps({'name':name,'url':url,'status':'unavailable','error':str(e)}))
