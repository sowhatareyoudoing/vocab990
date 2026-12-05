# Source metadata and lexical candidate locators only; no glossary text exported.
import gzip,hashlib,json,pathlib,sys,time,xml.etree.ElementTree as ET
start=time.perf_counter()
def verify(path,expected,kind):
 b=pathlib.Path(path).read_bytes()
 actual=hashlib.sha256(b).hexdigest() if kind=='sha256' else hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()
 if actual!=expected:raise ValueError(kind+' mismatch: '+pathlib.Path(path).name)
 return b
asset=verify(sys.argv[1],'9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe','sha256')
if len(asset)!=11363503:raise ValueError('archive length')
verify(sys.argv[2],'fe4d1dce8109caa7016fca97f48e49a9ced36ad4','git')
verify(sys.argv[3],'cecbc6cf2dcb20ffbcba84319affc1ed0c6dca6f','git')
batch=json.loads(verify(sys.argv[4],'737a691d62f7857247cd87c0b4bfbee1d5c05383','git'))
# Predeclared broad concept cues; not an independent reference answer.
cues={
'confirm':['evidence','truth','verify'],'attend':['present','go to'],'deliver':['destination','bring','deliver'],
'reservation':['reserve','reserved','booking'],'customer':['goods','services','pay'],'meeting':['gathering','assembly'],
'submit':['hand over','present','submit'],'deadline':['time','completed'],'water':['liquid','hydrogen'],
'open':['open'],'book:n':['written','pages','bound'],'book:v':['reserve','advance'],'help':['assistance','help','service']}
pos={'noun':'n','verb':'v'}
wanted={(r['headword'],pos[r['pos']]) for r in batch['rows']}
entries={k:[] for k in wanted}
defs={}
with gzip.open(sys.argv[1],'rb') as file:
 for event,e in ET.iterparse(file,events=('end',)):
  tag=e.tag.rsplit('}',1)[-1]
  if tag=='LexicalEntry':
   lemma=next((x for x in e if x.tag.rsplit('}',1)[-1]=='Lemma'),None)
   if lemma is not None:
    key=(lemma.attrib.get('writtenForm'),lemma.attrib.get('partOfSpeech'))
    if key in entries:
     entries[key].extend((x.attrib['id'],x.attrib['synset']) for x in e if x.tag.rsplit('}',1)[-1]=='Sense')
   e.clear()
  elif tag=='Synset':
   defs[e.attrib['id']]=' '.join(''.join(x.itertext()) for x in e if x.tag.rsplit('}',1)[-1]=='Definition').lower()
   e.clear()
  elif tag=='Lexicon':
   if e.attrib.get('version')!='2025':raise ValueError('lexicon version')
rows=[]
for r in batch['rows']:
 word=r['headword']; p=pos[r['pos']]; es=entries[(word,p)]
 if any(syn not in defs for _,syn in es):raise ValueError('unresolved synset reference')
 key=word+':'+p if word=='book' else word
 hits=[{'senseId':sid,'synsetId':syn} for sid,syn in es if any(c in defs[syn] for c in cues[key])]
 rows.append({'id':r['candidateSenseId'],'posCandidateCount':len(es),'cueCandidateLocators':hits,'exactSense':'HOLD'})
print(json.dumps({'source':'OEWN 2025, Princeton WordNet and Open English WordNet team, CC BY 4.0 and Princeton license','assetSHA256':hashlib.sha256(asset).hexdigest(),'rows':rows,'elapsedMs':round((time.perf_counter()-start)*1000,2),'scope':'candidate locators only; no definitions exported, no exact-sense certification'},ensure_ascii=False))
