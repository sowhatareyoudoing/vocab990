# ADR-028 P1 Production Pilot — 종료 보고
2026-12-04 KST | L00-2 → 00-3 | **INCOMPLETE** (actual original draft production 8/8 each arm; exploratory process only; formal language comparison NOT RUN)

## 1. 승인 및 변경 범위
DECISION_LOG 8922648db1579d1a5fbfb056435b078051f0128e blob 148226539f0ac502b1c84e66dde4d3f0e2727710 확인. 신규 feature/lexical-engine-adr028-production-pilot from 7e67e71f607f624bbbe502e66cf41e413e05ce8d. C4 b2f96f420a3a7f4c8f303a69249b93a79de35934, catalog500 b1f3f5904f9655f8299f69a2f3e6c3f6f717267e, D0-B2 b8a41dc61a856a371f557251761ad37789921654. 500/616, 30/35, priority6/8, IDs/POS/prior grades 보존. main/ADR027/L00/L01/D0-R/B0/B1/B2 동결 HEAD 모두 identical 확인. D0 종료 유지. 기존 B2 SYNTHETIC_ONLY/기존 코드·CI 변경 없음. P1 draft-only sidecars, no new permanent ID or release materialization. 
Draft commit ef8aa2f9718c83909a4145ecb10d4736f68cfe97, blob a263dc4afea01a52e5cf451258b4f311c8e37bf3; review commit 362efb005bb7c4cfa8d2cbbe6b813a77bd22d89a, blob a547e006fe87da4b30dd87ec494542742bb73a96. 실제 두 arm 원본 초안 및 별도 검수 의견 보존. Same session, same AI, no independent human, no independent frozen reference.

## 2. 실제 생산 및 검수
| Slot | POS | 초안 의미 | IPA 초안의 CMU 대조 |
|---|---|---|---|
| v000031:s01 | noun | 회의 | MATCH |
| c500-b02-036:t | verb | 기여하다; 기부하다 | MATCH |
| c500-b01-009:g | noun | 행동; 행실 | MATCH |
| c500-b01-009:t | verb | 실시하다; 수행하다 | NO_EXACT_MATCH |
| c500-b01-014:g | noun | 선물 | MATCH |
| c500-b01-014:t | verb | 제시하다; 발표하다 | NO_EXACT_MATCH |
| c500-b03-078:t | noun | 상품; 물품 | MATCH |
| c500-b03-002:t | noun | 파산(법적 절차 또는 상태) | MATCH |
두 arm 각각 8슬롯/57 of64 populated fields (7 variant lists null, not confirmed absent), 16 en/ko collocations, 10 en/ko original examples, grammar 2 items per slot. Meaning scope frozen; original meaning/grade retained separately. Both shape PASS only, all128 field findings HOLD, formal QC0, human0, reference0. 
AI second pass recorded OLD 43 no issue identified/6 provisional mechanical match/12 uncertain/3 revision suggestions (2 slots); NEW 40/6/12/6 (3 slots). Suggestions are not verified error counts, no revisions applied. Concrete suggestions: meeting translations more concise; conduct noun professional conduct Korean and ambiguous client visits, handbook wording; goods warehouse as agent in NEW example/translation; bankruptcy legal sense and countability uncertainty. No language quality advantage inferred. No simulated second independent AI or human.
 
## 3. 실제 원천 및 권리
Targeted CMU local comparison rechecked exact dictionary SHA256 81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22, license blob 81a0ae8ec00962d2ccce9f93c1dcb17d3cb57abb. Local read 10 unique pinned rows. Authored IPA candidates encoded using explicit narrow ARPAbet mapping (not validated general converter). 9 unique candidate checks shared across both arms: 6 match, 3 no exact match; 6/8 main candidates match, conduct verb and present verb main/alternate no exact match under chosen mapping. No source phoneme strings output; no arbitrary order-to-POS mapping or corrected value inferred. Mechanical match is not IPA/variant/POS or independent audio certification. Both drafts retain same predeclared IPA candidates. All actual-use, independent and distribution rights HOLD; retained CMU license conditions. WordNet reacquisition0 (no persistent archive, not needed for original draft alone); Wiktionary requests0 (no authorized local body access; new runner not authorized); independent dictionary/context/audio new lookups0 (actual use not admitted and no reference; not proof no lawful free route). Existing 37 WordNet offsets, 6 revision pins and 58 definition candidate lines preserved. Independent sources/context/human audio0, exact target sense0. No external source body AI transfer, publication, new dataset or purchase.

## 4. Exploratory process comparison
| Metric | OLD manual scope + AI | NEW C4 artifact projection + AI |
|---|---:|---:|
| Draft slot records | 8 | 8 |
| Review slot records | 8 | 8 |
| Scope payload compact UTF8 bytes | 563 | 563 |
| Draft records compact UTF8 bytes | 8801 | 9132 |
| Populated field count | 57/64 | 57/64 |
| Null variant lists | 7 | 7 |
| AI second-pass revision suggestions | 3 | 6 |
| Applied revisions / re-review passes | 0 / 0 | 0 / 0 |
| Per-arm actual active/wall seconds, manual step count, tool calls | NOT MEASURED | NOT MEASURED |
Same allowed scope parity PASS. Declared counterbalance first arm per C4 cell/rank (meeting OLD, contribute NEW, conduct OLD, present NEW, goods NEW, bankruptcy OLD) followed in authored record sequence; not independently isolated or timed. Same AI same conversation, carryover possible, no separate contexts/blind/equal timed budget, no historical time inferred. Measured shared initial 2 repo fetch calls wall601ms, readback 2 calls609ms, new deterministic selection1ms, combined shape validation1ms, review finding assembly1ms, common local CMU comparison0.019696s (includes parsing/comparison after pin checks, not complete work duration). Scope/input and output bytes are compact JSON payload sizes not actual tokens/network bill. Difference NEW +331 output bytes, no speed/quality/cost inference. Draft and review completed action records counted, not instrumented manual step counts. Additional shared preflight/registration calls not attributed to individual arms. 
B3/B4 actual CLI NOT RUN: local repo/required pinned genesis/dependencies unavailable; no new remote workflow authorized. New arm reuses actual frozen C4 metadata artifact and a deterministic read-only catalog projection, not full engine execution. B2 actual ingestion prohibited; no relabeling or bypass. Separate minimal deterministic actual sidecar structure/ID/field/translation/HOLD checks pass; original C4 30/35 and all ADR027 gates unchanged. Formal D/E NOT RUN. Actual comparison0/35. No regression/CI rerun.

## 5. 병목 및 단일 제한적 개선 제안
Actual draft writing is possible without independent evidence; it is not evidence-certified production. P1 demonstrates two complete draft sets and traceable findings, not end-to-end engine efficiency or accuracy. Primary blockers: (i) B2 actual draft apply unsupported and local read-only CLI environment absent; (ii) no authorized independent exact target reference/context/audio; (iii) no separable timed authoring/review context. 
If separately approved, one isolated draft-only read-only runner/adapter for selected frozen IDs, authorized packet projection and instrumented counters; no authoritative ledger/B2/production write, no existing contract changes. Need actual local pinned source/genesis access, separate matched timed authoring/review contexts and independent reference author; reference and evaluation rubric frozen before any formal assessment. Field-specific no-cost lawful evidence route for conduct/present verb pronunciation, goods plural, bankruptcy legal sense/countability; use registered candidates only under verified rights. If insufficient, keep HOLD rather than repeat D0. Do not require user exhaustive review. No new code, runner, acquisition or external contact approved or performed in P1.

## 6. 종료
P1 **INCOMPLETE**, draft sidecar preserved; scope limited to 6 heads/8 slots, actual quality comparable0/35. No release-ready, independent human or new grade. Request B remaining/C HOLD; formal D/E NOT RUN, F–H unapproved, adoption HOLD. L01/ADR027/D0 frozen, existing V3.5 work separate. No expansion, purchases, new IDs or operating integration. Request coordinator decision on P1 close and bounded practical follow-up; no auto repeat or enlargement.
