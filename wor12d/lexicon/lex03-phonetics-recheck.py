# LEX03: exact pinned CMU source comparison of research revision v2; no certification.
import json, pathlib, sys
from phonetics import audit
batch=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf8'))
assert batch['draftVersion']==2 and batch['status']=='HOLD' and len(batch['rows'])==13
d,l=map(pathlib.Path,sys.argv[2:4])
result=audit(batch['rows'],d,l)
assert len(result['rows'])==13
print(json.dumps({'scope':'v2 mechanical base IPA only; no sense/POS or variant certification','slots':len(result['rows']),'segmentMatches':sum(x['segmentMatch'] for x in result['rows']),'primaryStressMatches':sum(x['primaryStressMatch'] for x in result['rows']),'jointMatches':sum(x['jointMatch'] for x in result['rows']),'deadline':next(x for x in result['rows'] if x['headword']=='deadline'),'elapsedMs':result['elapsedMs']},ensure_ascii=False))
water=next(x for x in batch['rows'] if x['headword']=='water')
assert len(water['pronunciation']['variants'])==1
variant=json.loads(json.dumps(water))
variant['pronunciation']['ipa']=water['pronunciation']['variants'][0]['ipa']
res=audit([variant],d,l)
print(json.dumps({'scope':'water proposed variant only; nonmatch does not disprove dialect variant','variantMatch':res['rows'][0],'elapsedMs':res['elapsedMs']},ensure_ascii=False))
