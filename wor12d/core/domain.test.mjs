import {buildCatalog,stageRecall} from "./domain.mjs";

function runChecks(api) {
  const {buildCatalog,stageRecall}=api;
  const c={lexemeId:"lex_0000000000000001",senseId:"sen_0000000000000001",cardId:"crd_0000000000000001",promptKind:"recognition",contentRevision:1};
  const e={eventId:"evt_0000000000000001",cardId:c.cardId,contentRevision:1,occurredAtMs:1,grade:"good"};
  const catalog=buildCatalog([c]);
  const empty=Object.freeze([]);
  const staged=stageRecall(empty,e,catalog);
  const checks=[];
  function check(name, test) { if (!test()) throw new Error("test failed: "+name); checks.push(name); }
  function rejects(action, expected) {try {action();return false;} catch(err){return err.message===expected;}}
  check("valid catalog",()=>catalog.size===1);
  check("separate recognition and production",()=>buildCatalog([c,{...c,cardId:"crd_0000000000000002",promptKind:"production"}]).size===2);
  check("duplicate card",()=>rejects(()=>buildCatalog([c,c]),"duplicate-card"));
  check("duplicate task",()=>rejects(()=>buildCatalog([c,{...c,cardId:"crd_0000000000000002"}]),"duplicate-task"));
  check("sense owner conflict",()=>rejects(()=>buildCatalog([c,{...c,cardId:"crd_0000000000000002",lexemeId:"lex_0000000000000002",promptKind:"production"}]),"sense-lexeme-conflict"));
  check("invalid identifier",()=>rejects(()=>buildCatalog([{...c,cardId:"v000001"}]),"card-id"));
  check("legacy field rejected",()=>rejects(()=>buildCatalog([{...c,target:990}]),"card-shape"));
  check("new recall staged without modifying old journal",()=>staged.status==="staged"&&staged.journal.length===1&&empty.length===0);
  check("immutable stored copy",()=>Object.isFrozen(staged.journal[0])&&staged.journal[0]!==e);
  check("retry is idempotent",()=>{const x=stageRecall(staged.journal,{...e},catalog);return x.status==="duplicate"&&x.journal===staged.journal;});
  check("conflicting retry rejected",()=>rejects(()=>stageRecall(staged.journal,{...e,grade:"again"},catalog),"event-id-conflict"));
  check("unknown card",()=>rejects(()=>stageRecall(empty,{...e,cardId:"crd_0000000000000009"},catalog),"unknown-card"));
  check("stale revision",()=>rejects(()=>stageRecall(empty,{...e,contentRevision:2},catalog),"stale-content-revision"));
  check("invalid grade",()=>rejects(()=>stageRecall(empty,{...e,grade:"known"},catalog),"event-grade"));
  check("invalid time",()=>rejects(()=>stageRecall(empty,{...e,occurredAtMs:NaN},catalog),"event-time"));
  check("ungraded exposure not recall",()=>rejects(()=>stageRecall(empty,{...e,grade:"seen"},catalog),"event-grade"));
  check("extra fields rejected",()=>rejects(()=>stageRecall(empty,{...e,score:990},catalog),"event-shape"));
  check("again grade accepted",()=>stageRecall(empty,{...e,grade:"again"},catalog).journal[0].grade==="again");
  return checks;
}

const checks=runChecks({buildCatalog,stageRecall});
console.log(`PASS ${checks.length}/${checks.length}`, checks);
