# ADR-028 Phase C4 최종 보고 및 Phase C 종합 인계
2026-12-03 KST | L00 → 00-2 총괄 | lexical-engine v0.1.0-alpha.1
판정 제안: C4 COMPLETE WITH HOLD (사전등록·평가 계약·제한적 원천 조사 범위). Phase C 조사/계획 종료 승인 요청; 실제 언어 검수, 권리 인증, 신규 엔진 채택 및 운영/출시 승인 아님.

## 1. 기준 및 산출물
C3 승인 HEAD 834e7388934e74941b3f6c9499c2a72d5a97aac1 착수 전 일치 확인. C1/C2/C3 COMPLETE WITH HOLD 승인 유지, Phase B COMPLETE/PASS 기술 시제품, 실행 SHA 53bc4b47ff9e341a1119774e1cce70a450bc505b, CI47075645572 SUCCESS(역사 승인; 재실행 없음).
| 산출물 | 커밋 |
|---|---|
| c4-pilot-preregistration-v1.json | 8b4713d7275a414506375ed7048c703fe2a207f6 |
| C4_PILOT_EVALUATION_CONTRACT.md | 481ba3416bcd8c7b5334eecee7b3abd487d86006 |
| C4_INDEPENDENT_SOURCE_REVIEW.md | 447aead394cf5ffd55384fdb2e2bd964584d323f |
고정 표본 JSON blob b2f96f420a3a7f4c8f303a69249b93a79de35934. 평가 시작 전 commit으로 동결. 본 보고서는 실제 비교 결과를 포함하지 않는다.

## 2. 표본 30개 / 35 slots 동결
| 층 | 첫100 5개 | 나머지400 5개 | slots |
|---|---|---|---:|
| 일반 | meeting, submit, confirm, attend, deliver | contribute, expertise, feedback, franchise, interview | 10 |
| 다의어·발음 후보 | request, notice, purchase, discount, refund | director, appropriate, address, conduct, present | 15 |
| 전문·미해결 | approve, receipt, mandatory, reimburse, allocate | goods, retail, despite, bankruptcy, insurance | 10 |
각 층 10개, 두 cohort 각각15개. B2 classes 6 SYNTHETIC_ONLY /15 HISTORICAL_LINK_NOT_ADMITTED /14 NO_DIRECT_LINK slots. 현재 prior grades T8/U26/W1 1; proposal IDs pilot-012/011/001/006 별도 참조, 새 슬롯/ID 아님. Legacy 8개 기존 ID 그대로. WordNet POS gap 3 모두 포함. Manifest의 각 wordId/headword 및 전체 sibling slot ID를 pinned catalog 및 queue와 readback 대조: 30 unique words,35 unique slots, 6 strata/cohort cells 각5, 모든 HOLD, 실제 review NOT_RUN. 
재현 절차: manifest inputs blob 고정, 원 catalog existing/new와 C3 map·queue·disposition join, B3 코드의 finance/legal/posPron screening set 및 EN/KO regex를 읽어 C4 selection proxy 적용. 기존 sense 및 staging original general/target 필드(일부 일반 초안은 실제 slot이 아닐 수 있음)와 연결 proposal의 기존 gloss/collocation/example metadata에서 domain cue만 추출; 원문 학습 필드 출력/평가 안 함. Proposal parent는 existingWordId, null이면 NFKC trim lowercase headword match. IPA variant flags는 기존 ipa.variants/ipa.cmu.variants와 lookup CMU variant count 별도. MultiPOS uses current slots and proposal POS. Prior min priority와 ASCII wordId tie-break. 단계별 필터/정렬·선택 순서 및 pool counts JSON에 동결, ordinary→poly→specialist, 각 first100→staging, 이전 선정 제외. 
선정은 L00의 결정론적 목적 표본 설계이며 사용자 지정 개별 단어가 아니고 무작위/모집단 대표성 아님. B2 모든 6개와 WordNet gap 3개 포함하도록 우선순위를 두고, 역사적 우선순위 tie-break 사용. C4 screening proxy는 B3 runtime tier 재실행이나 언어 판정과 다름. Ordinary는 해당 metadata flag 부재로 선정된 대조층이며 franchise 등 전문적 의미가 있을 수 있다; 실제 강한 위험 기준 발견 시 ADR027 높은 기준 적용, 표본 교체·기준 완화 금지. Poly/전문 위험 overlap을 허용하되 층별 headword 중복 없음. 선정 결과와 전체 sibling parity 확인; 독립 재현 실행/선정 프로그램 CI NOT RUN. 코드 파일 추가/수정 없음.

## 3. 평가 계약 사전 확정
동일 표본·동일 승인 원천·동일 필드·동일 평가 기준, 기존 역사 기록의 matched/unmatched와 신규 prospective 실측 구분. 새 방식은 읽기 전용 B3/B4이며 B2 6개도 fixture-only. 29개 sample slots B2 미지원. 별도 독립 reference를 실제 평가 전에 D에서 동결해야 한다; C4에서 정답/평가 결과를 작성하지 않았다. 비교 불가능/권리 부족/독립 평가 미확보 INCOMPLETE. Prospective order counterbalanced 15/15, same model/settings where possible, separate editor/reviewer, blinded outputs when feasible, same-AI limitations and actual human NOT_RUN explicitly. 
Word unit30: US IPA/stress/variants; slot unit35: exact sense/POS/grammar/collocation/example/Korean translation/context/source/rights. Field severity CRITICAL/MAJOR/MINOR and outcomes PASS/FAIL/HOLD/NOT_RUN/INCOMPLETE/N/A. Active time/automation time/wall time separate, steps by role, tools attempts/success/fail, payload UTF-8 bytes proxy, retries/interruptions/recovery, matched denominators/missingness and affected fields. All measurements null/NOT_RUN; historical CI timing not substituted. Critical identity/provenance/rights/data loss/release bypass/linguistic error zero required in evaluated output, no relaxed ADR027, comparable independent assessment and demonstrably reduced effort required; otherwise INCOMPLETE or FAIL/HOLD, no automatic adoption. No actual frequency/rank/coverage metrics.

## 4. 요청 A/B/C 처리
A conditional metadata use: freeze 후 pinned catalog500-lexical-results.json lookup metadata의 30 words/35 slots candidate count parity true. WordNet 3.0 POS candidate 32/35; CMUdict fixed 74790861f652b15e4ac49015a90074ad62a27690 candidate35/35. Historical archive/dict SHA and C2 notices verified against prior stored metadata; raw data file possession/hash re-computation NOT RUN. Candidate counts only, no new raw data acquisition/external transfer. C2 global 163 HOLD 유지, actual review requires D.
B bounded official-policy/lineage investigation: English Wiktionary text CC BY-SA4.0/GFDL and mixed upstream exceptions, GCIDE 0.54 (Webster+WordNet; GPL3+ official index, full license access failed), Moby Pronunciator II (author PD grant indicated, Korea and upstream unknown), Wiktionary/Commons independent human audio candidates (per-file license/region/lineage unknown). Official policy URLs/access status in source review. No exact entry/body/recording confirmation, no independent source cleared. 7 relevant historical linked ledgers metadata-only projections, 20 word rows matched; current-link contexts 14 URL occurrences +4 distinct v0521 additional context URLs, all HOLD. Official government/agency policies bounded check (existing C1 plus new NYC/MI/ITA policy); some document-specific terms/access/lineage remain unknown. No full source data acquisition, no bulk document texts. 
C remains deferred: L01 read-only resolver/binding/validator/packet implementation and CI not approved. Recommend separate technical approval before actual new arm requires missing interface; preserve B2 unchanged. New source use (entry exact oldid, licence notice/rights, lineage, no AI transfer unless separately approved) requires specific pilot permission. No data downloads/paid APIs/inquiries/operational change.

## 5. Phase C 종합 및 인계
C1 (49d05c3) official rights investigation COMPLETE WITH HOLD; C2 (1e0e8cc) registry163/163 HOLD; C3 (834e738) all500/616 metadata map, B2 6/167/443; C4 this report. Existing ADR027 548/548 offline regression and B7 133/133 etc historical records retained; no repeated test. All previous data/IDs/grades/rights and failures intact. C4 metadata prereg/contract/policy investigation complete within scope; source rights gaps and actual evaluation remain HOLD/NOT_RUN. No code/CI changes, actual lexical QC, new permanent IDs, dataset download, external source data transfer, paid API or deployment. 
Next: 00-2 approve C4 and Phase C closure, separately determine Phase D scope/reference freeze and Request C technical approval. If no matched lawful evidence or independent reference, record INCOMPLETE and do not adopt. Phase D/E NOT RUN, F–H unapproved. 
