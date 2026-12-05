import csv,hashlib,json,pathlib,sys,time,unicodedata
start=time.perf_counter()
raw=pathlib.Path(sys.argv[1]).read_bytes()
if len(raw)!=62566 or hashlib.sha256(raw).hexdigest()!='2098bab8955a120a9766c6282a51d7d578c6cb0a7d946600d2ffb73ba25a0b44':raise ValueError('NGSL pin mismatch')
cat=pathlib.Path(sys.argv[2]).read_bytes()
if hashlib.sha1(('blob '+str(len(cat))+'\0').encode()+cat).hexdigest()!='b1f3f5904f9655f8299f69a2f3e6c3f6f717267e':raise ValueError('catalog pin mismatch')
norm=lambda s:unicodedata.normalize('NFKC',s).strip().lower()
reader=csv.DictReader(raw.decode('utf-8-sig').splitlines())
if reader.fieldnames!=['Lemma','SFI Rank','SFI','Adjusted Frequency per Million (U)']:raise ValueError('NGSL header')
source=list(reader); words={norm(x['Lemma']) for x in source}
if len(source)!=2809 or len(words)!=2809:raise ValueError('NGSL rows')
data=json.loads(cat); groups=[data['existingEntries'],data['newEntries']]
if [len(g) for g in groups]!=[100,400] or len({norm(x['headword']) for g in groups for x in g})!=500:raise ValueError('catalog rows')
matches=[sum(norm(x['headword']) in words for x in g) for g in groups]
print(json.dumps({'source':'NGSL 1.2 stats, Browne/Culligan/Phillips, CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/','exactMatches':matches,'total':sum(matches),'denominator':500,'elapsedMs':round((time.perf_counter()-start)*1000,2),'scope':'aggregate only, not sense suitability or frequency rank'}))
