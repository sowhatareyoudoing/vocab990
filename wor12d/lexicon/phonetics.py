import hashlib, json, pathlib, re, sys, time
DICT_SHA='81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22'
LICENSE_SHA='bd4ce8e44170a5f9f481310ca85c51de3c4f851a65e679b40e603b143bd3542a'
MAP=dict(zip('AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(),'ɑ æ ʌ ɔ aʊ aɪ b tʃ d ð ɛ ɝ eɪ f ɡ h ɪ i dʒ k l m n ŋ oʊ ɔɪ p r s ʃ t θ ʊ u v w j z ʒ'.split()))
VOWEL=re.compile('aɪ|aʊ|eɪ|oʊ|ɔɪ|[ɑæʌɔɛɝɚəɪiʊu]')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def normalize(s):return s.strip('/').replace('ɜːr','ɝ').replace('ər','ɚ').replace('ː','').replace('ɹ','r').replace('g','ɡ').replace('e','ɛ').replace('ɛɪ','eɪ')
def stress(s):
 marks=[]; last=0
 for m in VOWEL.finditer(s):
  prefix=s[last:m.start()]; marks.append('1' if 'ˈ' in prefix else '2' if 'ˌ' in prefix else '0');last=m.end()
 if len(marks)==1 and marks[0]=='0':marks[0]='1'
 return ''.join(marks)
def audit(rows,dict_path,license_path):
 start=time.perf_counter()
 if sha(dict_path)!=DICT_SHA or sha(license_path)!=LICENSE_SHA:raise ValueError('CMU source hash mismatch')
 wanted={r['headword'] for r in rows}; entries={w:[] for w in wanted}
 for i,line in enumerate(dict_path.read_text(encoding='utf8').splitlines(),1):
  parts=line.split()
  if not parts:continue
  word=re.sub(r'\(\d+\)$','',parts[0])
  if word not in wanted:continue
  phones=parts[1:]; seg=[]; st=[]
  for p in phones:
   if p.startswith('#'):break
   m=re.fullmatch(r'([A-Z]+)([012])?',p)
   if not m or m[1] not in MAP:raise ValueError('unrecognized phone')
   key,digit=m.groups();seg.append('ə' if key=='AH' and digit=='0' else 'ɚ' if key=='ER' and digit=='0' else MAP[key])
   if digit is not None:st.append(digit)
  entries[word].append((i,''.join(seg),''.join(st)))
 out=[]
 for r in rows:
  ipa=normalize(r['pronunciation']['ipa']); ss=stress(ipa); segments=ipa.replace('ˈ','').replace('ˌ','')
  es=entries[r['headword']]; out.append(dict(id=r['candidateSenseId'],headword=r['headword'],lineNumbers=[e[0] for e in es],segmentMatch=any(e[1]==segments for e in es),primaryStressMatch=any([i for i,x in enumerate(e[2]) if x=='1']==[i for i,x in enumerate(ss) if x=='1'] and len(e[2])==len(ss) for e in es),fullStressMatch=any(e[2]==ss for e in es),jointMatch=any(e[1]==segments and e[2]==ss for e in es),variants='UNKNOWN',posSpecific='NOT_RUN'))
 return {'source':{'version':'cmudict 1.1.3','sha256':DICT_SHA,'licenseSha256':LICENSE_SHA},'scope':'mechanical candidate comparison, not linguistic certification','rows':out,'elapsedMs':round((time.perf_counter()-start)*1000,2)}
if __name__=='__main__':
 batch=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf8')); result=audit(batch['rows'],pathlib.Path(sys.argv[2]),pathlib.Path(sys.argv[3])); expected=json.loads(pathlib.Path(sys.argv[4]).read_text(encoding='utf8'))
 if result['source']!=expected['source'] or result['rows']!=expected['rows']:raise ValueError('observations changed')
 print(json.dumps({'slots':len(result['rows']),'segmentMatches':sum(x['segmentMatch'] for x in result['rows']),'jointMatches':sum(x['jointMatch'] for x in result['rows']),'elapsedMs':result['elapsedMs']},ensure_ascii=False))
