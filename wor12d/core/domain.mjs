// WOR12D foundation spike v0.1 — pure domain helpers; not a storage or FSRS implementation.
function requireThat(ok, reason) { if (!ok) throw new Error(reason); }

function record(value, keys) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null) &&
    Reflect.ownKeys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value,key) && Object.getOwnPropertyDescriptor(value,key)?.enumerable && Object.hasOwn(Object.getOwnPropertyDescriptor(value,key),"value"));
}

function isId(value, prefix) {
  return typeof value === "string" && value.length === prefix.length + 17 && value.startsWith(prefix + "_") && /^[0-9a-f]{16}$/.test(value.slice(prefix.length + 1));
}

function buildCatalog(cards) {
  requireThat(Array.isArray(cards), "catalog-not-array");
  const byId = new Map(), senses = new Map(), tasks = new Set();
  for (const c of cards) {
    requireThat(record(c,["lexemeId","senseId","cardId","promptKind","contentRevision"]), "card-shape");
    requireThat(isId(c.lexemeId,"lex") && isId(c.senseId,"sen") && isId(c.cardId,"crd"), "card-id");
    requireThat(["recognition","production"].includes(c.promptKind), "prompt-kind");
    requireThat(Number.isSafeInteger(c.contentRevision) && c.contentRevision > 0, "content-revision");
    requireThat(!byId.has(c.cardId), "duplicate-card");
    requireThat(!senses.has(c.senseId) || senses.get(c.senseId) === c.lexemeId, "sense-lexeme-conflict");
    const task = c.senseId + ":" + c.promptKind;
    requireThat(!tasks.has(task), "duplicate-task");
    tasks.add(task); senses.set(c.senseId,c.lexemeId); byId.set(c.cardId,Object.freeze({...c}));
  }
  return byId;
}

function validateRecall(event, catalog) {
  requireThat(record(event,["eventId","cardId","contentRevision","occurredAtMs","grade"]), "event-shape");
  requireThat(isId(event.eventId,"evt") && isId(event.cardId,"crd"), "event-id");
  const card = catalog.get(event.cardId);
  requireThat(card !== undefined, "unknown-card");
  requireThat(event.contentRevision === card.contentRevision, "stale-content-revision");
  requireThat(Number.isSafeInteger(event.occurredAtMs) && event.occurredAtMs >= 0 && event.occurredAtMs <= 8640000000000000, "event-time");
  requireThat(event.grade === "again" || event.grade === "good", "event-grade");
  return Object.freeze({eventId:event.eventId,cardId:event.cardId,contentRevision:event.contentRevision,occurredAtMs:event.occurredAtMs,grade:event.grade});
}

function stageRecall(journal, event, catalog) {
  requireThat(Array.isArray(journal), "journal-not-array");
  const next = validateRecall(event,catalog);
  // journal is a previously verified immutable projection; persistence must
  // enforce uniqueness and commit atomically. Never use this as a DB lock.
  const previous = journal.find(e => e.eventId === next.eventId);
  if (previous) {
    requireThat(Object.keys(next).every(k=>previous[k]===next[k]),"event-id-conflict");
    return {status:"duplicate",journal};
  }
  return {status:"staged",journal:Object.freeze([...journal,next])};
}

export {buildCatalog,validateRecall,stageRecall};
