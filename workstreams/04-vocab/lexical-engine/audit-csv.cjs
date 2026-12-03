'use strict';
// ADR-028 5-D: CSV field parity with migrated JSON snapshots.
const fs=require('node:fs'),path=require('node:path'),a=require('node:assert/strict');
const dir=path.resolve(__dirname,'..');
function parse(s,eol){
 const rows=[];let row=[],i=0;
 while(i<s.length){
  a.equal(s[i++],'"');let v='',closed=false;
  while(i<s.length){const ch=s[i++];if(ch==='"'){if(s[i]==='"'){i++;v+='"';}else{closed=true;break;}}else v+=ch;}
  a.ok(closed);row.push(v);
  if(s[i]===','){i++;continue;}
  a.equal(s.slice(i,i+eol.length),eol);i+=eol.length;rows.push(row);row=[];
 }
 a.equal(row.length,0);return rows;
}
const safe=v=>/^[\t\r\n ]*[=+\-@]/.test(String(v))?"'"+v:String(v);
function audit(file){
 const events=fs.readFileSync(file,'utf8').trimEnd().split('\n').map(JSON.parse);
 const snapshot=n=>{const x=events.filter(e=>e.type==='source-snapshot'&&e.key===n);a.equal(x.length,1);return x[0].payload.original;};
 const c=snapshot('catalog500.json'),d=snapshot('release-adr027/catalog500-disposition-v0521.json');
 const rows=[['recordType','wordId','senseKey','headword','pos','meaningKo','collocationEn','collocationKo','exampleEn','exampleKo','qc','grade','usageRelation']];
 for(const w of c.existingEntries)for(const s of w.senses)rows.push(['existing',w.id,s.id,w.headword,s.pos,s.meaningKo,...['en','ko'].map(k=>JSON.stringify(s.collocations.map(x=>x[k]))),...['en','ko'].map(k=>JSON.stringify(s.examples.map(x=>x[k]))),w.qc.status,s.toeic.grade,'baseline-preserved']);
 for(const w of c.newEntries){
  if(w.general)rows.push(['general',w.temporaryId,w.temporaryId+':g',w.headword,w.general.pos,w.general.meaningKo,'','','','','review-needed','U',w.usageRelation]);
  const s=w.target;rows.push(['target',w.temporaryId,w.temporaryId+':t',w.headword,s.pos,s.meaningKo,s.collocation.en,s.collocation.ko,s.example.en,s.example.ko,w.qc,w.grade,w.usageRelation]);
 }
 for(const p of c.existingProposals)rows.push(['proposal',p.existingWordId??'',p.proposalId,p.headword,p.pos,p.meaningKo,p.collocation.en,p.collocation.ko,p.example.en,p.example.ko,p.qc,p.grade,'prior-proposal-not-approved']);
 const rd=[['id','headword','senseId','pos','priorGrade','directFollowupLinked','editorialPass','reviewerPass','disposition','releaseReady']];
 for(const r of d.rows)for(const s of r.senses)rd.push([r.id,r.word,s.id,s.pos,s.priorGrade,s.directFollowupLinked,r.editorialPass,r.reviewerPass,r.disposition,r.releaseReady]);
 function check(name,expected,eol,norm){const actual=parse(fs.readFileSync(path.join(dir,name),'utf8'),eol);a.equal(actual.length,expected.length,name);for(let i=0;i<expected.length;i++)a.deepEqual(actual[i],expected[i].map(norm),name+' row '+i);return actual.length-1;}
 const catalogRows=check('catalog500.csv',rows,'\r\n',safe),dispositionRows=check('release-adr027/catalog500-disposition-v0521.csv',rd,'\n',String);
 a.equal(dispositionRows,616);
 return {status:'PASS',catalogRows,catalogColumns:13,dispositionRows,dispositionColumns:10,scope:'All projected CSV fields and row order against migrated JSON snapshots; no lexical certification'};
}
module.exports={audit,parse};
if(require.main===module){try{console.log(JSON.stringify(audit(process.argv[2])));}catch(e){console.error(e.message);process.exitCode=1;}}
