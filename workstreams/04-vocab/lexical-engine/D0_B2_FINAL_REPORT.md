# ADR-028 D0-B2 — 통합 제한 검증 최종 보고
2026-12-04 KST | L00-2 → 00-3 | **INCOMPLETE** (세 승인 작업의 기술 결과 부분 PASS, 실제 평가 미준비)

## 1. 승인 및 실행
DECISION_LOG 2581c6adeb24c5f0bfbbe5feaf14dddc23bd21ed (blob 88ddd7fbe6dbefc9f5d47e57ba2945276db4ec23) 확인. docs/knowledge-management 승인 대비 MASTER_HANDOVER만 추가 변경. B1 HEAD ff04d7433d5b1dcd47824f70037a3b0c7429ec00 및 main/ADR027/L00/D0-R/B0/L01 동결 refs identical 확인. 신규 feature/lexical-engine-adr028-d0-b2. Metadata commit 17b7211861831ac049dd359466182e3d39629ea8. 고정 500/616, registry163, C4 30/35, 우선6/8 유지.
공식 WordNet 라이선스 및 NLTK pinned index (550b6625..., blob 65370112729759a945832b368c6411da7a657c87) 확인. NLTK 일반 페이지 도구 접근 불가였으나 공식 고정 index 확인 완료. Wikimedia ToU §7, CC BY-SA4.0, API 접근/사용/etiquette/revisions, GitHub Actions 정책 확인. 정책 문서 URL 및 적용 조건 JSON에 기록. 공통 권리와 개별 예외/독립성 구분.
B/C 원천 인터페이스 진단은 동일 일회성 격리 runner로 선택. 전용 script commit d940cc7bd11485cbd69489a09b2e1ed480915d05 (blob ad9ce65d7ecc6eedf5e654ec61907668ce635d79), execution b2a427febd9815c3a4aa70675c7248b1671ede8d; [CI47145772676](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47145772676), job144393254155 attempt1 SUCCESS. Pinned checkout, contents read, persist-credentials false, exact branch/path, preflight pin check. Public repo associated test, no paid API/secret, serial requests, UA with project issue URL, maxlag5, timeout/caps, no retry/redirect/proxy/fallback. Original sanitized D0_B2_RESULT line parsed; first parsing attempt offset error, corrected by reading same saved job log, no source request or CI replay. No legacy tests.

## 2. 실제 결과
| Lane | 실제 처리 | 결과 |
|---|---|---|
| A CMU | 10/10 rows | PASS_STRUCTURE_ONLY |
| A IPA | 0/8 slots | NOT RUN |
| B WordNet | 1/1 archive, 37/37 records | PASS_CANDIDATE_LOCATORS |
| C Wiktionary | 6/6 fixed revisions, 11 POS sections, 58 top-level definition line candidates | COMPLETE WITH HOLD |
| 독립 직접/문맥/인간 음성 | 0 approved | HOLD |
| 실제 비교 | 0/35 | INCOMPLETE |

A: local cmudict1.1.3 3,618,488 bytes SHA256 81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22, LICENSE Git blob 81a0ae8ec00962d2ccce9f93c1dcb17d3cb57abb matches B1. 39 base ARPAbet inventory (15 vowels/24 consonants), vowel stress syntax 0/1/2, consonants no stress suffix; all 10 rows one primary, zero secondary, each expected number of vowels and distinct variants. Pairwise checks 5, conduct stress-only, present segment+stress differences (one pair segment-only), bankruptcy segment-only. Raw phonemes not output. No mapping of variant order to POS. IPA comparison NOT RUN: no applicable explicit conversion+local frozen IPA input confirmed; targeted default branch code search no hits, checked local catalog paths absent. Not proof no mapping exists. Rule/implementation choice by L00-2; structure PASS not language certification.
B: one archive GET HTTP200, 10,775,600 bytes, SHA256 cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59 exact. Archive paths/count/size/symlink/encryption checked; license notice present and SHA256 7731175a77952e259390b496fab905e57118b8d19ad3a8383c67eee724ff443f. In-memory archive with LICENSE only during isolated processing, no persistent source artifact (including license copy) retained. 37 actual POS/lemma offsets, 7/8 positive; goods0 retained. No gloss output; target sense correspondence not asserted. WordNet/OEWN same lineage; independent source not certified.
C: six sequential HTTP200, exact page/revision/timestamp/provider hash checked against B1; provider SHA1 not locally recomputed. 11 English relevant noun/verb heading positions and 58 heuristic top-level definition line candidates (raw wikitext line numbers, not rendered anchors), 8/8 target POS candidates; zero exact target slot sense mappings. No positive imported-marker matches in inspected POS sections only; no evidence of independent authorship or absence of import. Exact license exceptions/attribution/upstream unknown. No body/audio/raw response/phoneme/personal author data in result. No Commons or revision rediscovery.

| Headword | CMU rows | WordNet actual POS candidate counts | Wiki candidate heading lines / definition lines |
|---|---|---|---|
| meeting | 77476 | 6 | 15 / 7 |
| contribute | 25038 | 4 | 18 / 1 |
| conduct | 24237, 24238 | 2 / 6 | 17, 128 / 14 |
| present | 95237, 95238, 95239 | 3 / 13 | 268, 378, 403, 601 / 26 |
| goods | 49324 | 0 | 8, 13 / 8 |
| bankruptcy | 8436, 8437 | 3 | 15 / 2 |
All exact synset offsets and definition candidate line indices stored in JSON. No sense-level rights promotion. 0/8 actual lexical ready, 0/35 comparison.

## 3. 단일 후속 전략 — 준비 단계 세분화 종료
기존 Merriam-Webster/Collins 후보를 시작점으로 서로 다른 편집 원천 및 명시적인 제한 열람/검수 라이선스를 확인하고, 기존 C4 공공기관·업무 문서 후보에서 강화 6슬롯 정확 문맥, 별도 권리 계약 및 동의가 있는 미국식 인간 발음 자료를 하나의 독립 검수 패킷으로 구성한다. WordNet/CMU/Wiki locator는 보조 근거이며 독립성/품질 기준 완화 없음. 실제 계약·외부 연락·구매·녹음 의뢰 없음.
필요 환경: 접근제어 로컬/비모델 자료 열람, 고정 원본 및 저작권 고지 보관, 승인된 경우에만 수신 AI 환경·보존/훈련/전송 범위 확정. 인력 계획: 권리/계보 담당2–3h, 전문 편집4–5h, 별도 독립 인간 검수4–5h, 인간 녹음 및 QA2–3h (총12–16 person-hours, 계획 가정). 예산 시나리오: 가정 시간당 50,000원 × 12–16h = 600,000–800,000원 인건비; 시장 단가나 실제 견적 아님. 사전 라이선스/녹음 사용권 추가 비용 UNKNOWN, 서면 견적/별도 상한 승인 필요. B2 신규 지출 없음. 총괄의 통합 의사결정 1회 요청; 근거/인력/예산 미확보 시 INCOMPLETE 유지, 준비 단계 반복하지 않음.

## 4. 종료
3개 lane의 기술 작업 완료/부분 결과와 실제 언어 평가 미준비를 분리. 신규 전용 script/workflow와 JSON/report만. 기존 runtime/B2/공통 CI 변경 없음, 재시험/재요청 없음, 실제 참고 정답/언어 QC/독립 인간 검수/등급/영구 ID/배포 없음. 실제 원천 이용 B 잔여/C HOLD, D/E NOT RUN 미승인, F–H 미승인, adoption HOLD. D0-R CI47127223720 FAILURE 및 L01 CI47120531893 SUCCESS/735 집계 역사 보존. V3.4.1 운영/V3.5.0 HOLD. 총괄 판정 요청.
