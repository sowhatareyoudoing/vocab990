# ADR-028 D0-A — 제한적 원천 메타데이터 조회 최종 보고
2026-12-03 KST | L00 → 00-3 총괄
판정: INCOMPLETE. 승인된 범위의 공식 메타데이터 접근 시도는 수행했으나 정확한 원천을 확보하지 못해 중단한다. 실제 평가 및 채택 승인 아님.

## 1. 기준
DECISION_LOG.md at e692235f3669e8a7b05b26541f3f9f027a684399 (blob 83c72569cc5f0ac62fc2ed54998369a8377496cf) D0-A 결정 확인. 시작 branch HEAD e212bf6d32b55b819d598fff2f2ff56e3f9ea43c 일치. C1–C4 및 D0 COMPLETE WITH HOLD 유지. L01 별도 branch CI47120531893 5/5 SUCCESS는 총괄 승인 기록에 근거; 재실행/독립 로그 감사 없음. C4 30 words/35 slots 고정 blob b2f96f420a3a7f4c8f303a69249b93a79de35934, 6 words/8 slots priority tranche unchanged. D0-A only; B/C HOLD.

## 2. 실제 접근 결과 및 중단
| 원천 | 승인 상한 | 실제 시도 | 정확 메타데이터 확보 |
|---|---|---|---|
| English Wiktionary | 2 batches | 2 batches, 15 titles each | 0/30 |
| Commons | 6 words x 1 + 1 aggregate retry for transient errors only | meeting 1, remaining 5 NOT RUN | 0 files |
Wiktionary official action=query prop=revisions rvprop=ids/timestamp/sha1, no content request. Both returned Internal Error / URL is not accessible via this tool. Commons official generator search file namespace, meeting title/audio candidate filter, imageinfo timestamp/sha1/user/limited extmetadata (license/artist/credit/attribution) plus page revision ids/timestamp/sha1, no binary or page body requested. Same tool access failure. HTTP status/provider response unavailable; cannot determine whether remote server blocked or underlying service is transient. Stop rule applied: no retry (transience not established), no alternative endpoint, direct page scraping, broad search or bypass. contribute, conduct, present, goods, bankruptcy NOT_RUN_STOP_RULE. Does not prove entries/files absent. Only public headword strings supplied to official URLs via available read-only tool; no internal IDs, original dataset or protected body/audio sent externally. No separate authorized client available for these requests in this attempt.

## 3. Metadata and rights
d0-a-source-metadata-v1.json commit 1719cd047f66421206cfbffa7423f0783fef5433, blob bd2393400c8d8f9e8255acabf0d38d348a24b4fd. Exact request URLs, attempt results and stop reasons retained; 30 wordIds and all35 slotIds match frozen manifest on readback; six Commons titles/8 slots, all UNKNOWN independence and HOLD. Candidate Wiktionary English section URLs are unverified pointers, not exact sense locators. Page/revision IDs, timestamps, provider hashes, original authors, licenses, lineage and actual evidence versions null; Commons file/description revisions, creator, accent, license null. Requested SHA1 revision hash and separate file-binary SHA1 distinguish provider hash scopes, not verified local SHA256. No exact locator or hash assertion.
C4/D0 official license policy references retained, no repeated policy search. Wiktionary general CC BY-SA conditions do not clear individual entry, imported lineage, AI input/transfer or distribution. Commons file-level rights cannot be inferred from host. All four use permissions and AI input/transfer UNKNOWN; project actual use NOT_APPROVED; no source admitted. WordNet/CMU existing metadata-only conditions unchanged. Same lineage not independent. 0/35 actual lexical comparable slots, reference NOT RUN.

## 4. 종료 및 후속 결정
D0-A INCOMPLETE, stop further searches per approval. B/C HOLD, actual D and E NOT RUN/unapproved, F–H unapproved, adoption HOLD. Recommend coordinator decide whether to obtain separately authorized compliant access environment or alternative licensed evidence strategy; no additional investigation requested/executed here. No dataset downloads, dictionary body/audio acquisition, linguistic review, reference answer, rights promotion, code edit, CI run, ID issue, operating data or branch merge. New metadata and report only. Existing frozen data, C2 registry, B2, ADR027 and L01 outputs unchanged.
