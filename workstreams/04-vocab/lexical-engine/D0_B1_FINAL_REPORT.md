# ADR-028 D0-B1 — 제한적 실제 원천 확인 종료 보고
2026-12-04 KST | L00-2 → 00-3 | **INCOMPLETE**; CMUdict fixed bytes/license and 10/10 row locator verification PASS.

## 1. 승인 및 범위
DECISION_LOG a183d7ae34a9a6e685980fd78e466850d2163e20 (blob da0007c4a05e01cd1d26d6d8971889257195d102) 확인. docs/knowledge-management는 해당 승인 대비 MASTER_HANDOVER만 추가 변경(1 commit ahead). D0-B0 HEAD baed933a9869bc46d5aa74dbe226c9bef14b5ed3 일치. main/ADR027/L00/D0-R/L01 지정 동결 ref 각각 identical 확인. 신규 feature/lexical-engine-adr028-d0-b1를 기준 SHA에서 생성. 신규 manifest commit 485c1b5563ee4dedc21c29d37232cd785236add9. 우선 6/8, 원 표본30/35 및 catalog500/616, registry163 보존. B1은 권리/locator 확인만 승인; 실제 QC·참고 정답·AI 전송 미승인.

## 2. 실제 실행
| 원천 | 상한 | 결과 | 근거 |
|---|---:|---|---|
| Wiktionary fixed oldid | 6 pages | 0 NOT RUN | 허가된 비모델 열람 환경/인간 검수자 확인 불가; HTTP 0, 원문 접근 없음 |
| WordNet3.0 | 37 candidates | 0 NOT RUN | 현 로컬 지정 데이터/일반 NLTK 경로에서 고정 bytes 미발견; 과거 archive pin 보존 |
| CMUdict | 10 variants | 10/10 PASS (locator only) | 기존 설치 파일의 고정 hash와 license 일치 |
| independent human audio | 미승인 | 0 HOLD | 파일 취득·Commons 재시도 없음 |

로컬 환경의 cmudict 1.1.3 설치 파일 cmudict.dict (3,618,488 bytes). 실제 SHA256 81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22, C3 기존 pin과 동일. revision 74790861f652b15e4ac49015a90074ad62a27690. 공식 [pinned LICENSE](https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/LICENSE)만 GitHub로 열람; 공식 blob 81a0ae8ec00962d2ccce9f93c1dcb17d3cb57abb, 로컬 LICENSE의 Git blob SHA1 독립 계산 일치. CMU copyright 1993–2015; BSD형 2조건, 소스 재배포 시 저작권/조건/면책 유지 및 바이너리 배포 시 동봉자료 재현. 내부 locator 확인 허용과 AI/실제 lexical use/배포 승인 구분.
로컬 Python으로 파일 hash 및 license hash 계산 뒤, 첫 whitespace token만 비교하는 스트리밍 방식으로 정확 표제어 및 명시적 variant key 확인. 1-based 물리적 행번호와 variant ordinal만 출력; phoneme/IPA string, source prose, raw payload 출력·저장·AI 입력 없음. 각 표제어 cap 및 총10건 확인. 로컬 권리/locator 처리로 선택한 방식이며, 전체 파일 hash 계산 및 키 스캔은 해당 원본의 정확성 확인을 위한 기계적 처리일 뿐 모든 어휘 의미/발음 열람이 아님.

| Headword | oldid (기존) | WordNet 후보 | CMU 행번호 (실제) |
|---|---:|---:|---|
| meeting | 96102164 | 6 | 77476 |
| contribute | 95630985 | 4 | 25038 |
| conduct | 95591196 | 2 / 6 | 24237, 24238 |
| present | 95938053 | 3 / 13 | 95237, 95238, 95239 |
| goods | 93697608 | 0 | 49324 |
| bankruptcy | 90812125 | 3 | 8436, 8437 |
CMU 6 heads/10 records; 공유 headword variants의 POS별 발음 연결 미확정. WordNet 역사 후보37 (goods0), actual0; 정확 synset locator0. Wiktionary 기존 page-level metadata 6건 유지, exact sense locator0/8. 제공자 SHA1 재계산하지 않음. 개별 entry license/author/exception/lineage 미확정. 일반 권리 조사는 반복하지 않음.

## 3. 남은 권리 및 독립성 공백
CMU 내부 확인은 제한적 B1 승인 내 실행 완료; 실제 lexical use 0, derivative/app/AI/third-party 모두 미승인. 동일 CMU 계보의 IPA 및 변환 자료는 독립 근거 아님. WordNet/OEWN 동일 계보와 Wiktionary 개별 upstream 확인 미실시. 기존 C2/B0 권리 조건 유지; 실제 Wiktionary/WordNet 항목 권리 UNKNOWN. 일반 2 slots primary+independent crosscheck 필요, 강화6 slots 독립 direct lexical 2개 및 exact context 필요; 현재 승인된 exact source/context 0. 독립 인간 음성0. 실제 의미/발음/IPA 판정, reference, human review 모두 NOT RUN. 0/8 priority 및 0/35 full comparable.

## 4. 후속 최소 이용 제안 및 대체 전략 1개
Request B 나머지 승인 요청은 별도: 정확히 확인한 CMU 10행만 실제 발음 검수용으로 제한. 로컬/인간 열람 우선; AI가 필요하면 named recipient/service, retention/training/third-party transfer, notice 및 정확 field 범위를 별도 심사·승인 후에만 전송. 앱 배포/파생물 공개 요청 아님. Wiktionary/WordNet의 현 차단을 그대로 보고하며 동일 환경 실험 반복 금지.
대체안: 기존 등록 Merriam-Webster/Collins 후보를 시작점으로 독립적인 두 출판사 정확 항목의 제한적 열람/검수 계약 확보(존재·계보·권리는 미확정), 기존 C4 공공/업무 문서 후보에서 정확 문맥 자료의 개별 권리/계보 확인, 별도 동의·계약을 갖춘 미국식 인간 녹음 확보를 하나의 제한적 검수 패킷으로 묶는다. 총괄 별도 승인/예산/담당자 지정 전에는 조사·연락·구매·취득 없음. 독립 음성 및 문맥의 기존 상한은 충분성 보장 아님. 필수 근거가 부족하면 HOLD/INCOMPLETE 유지, 고정 표본이나 품질 기준 변경 없음.

## 5. 종료 및 한계
신규 metadata JSON/report만 등록. 현재 로컬에서 고정 WordNet을 찾지 못한 것은 다른 환경 또는 과거 사본의 부재 증명이 아님. Wiktionary는 환경 미확인으로 0회, 접근 실패로 기록하지 않음. 원천을 AI에 전달하지 않고 확인 가능한 CMU 위치까지만 진행한 것은 L00-2의 승인 범위 내 구현 선택이다. 법률 인증이나 발음 정확성 인증 아님. 신규 데이터셋/음성 취득, revision 재조회, Commons, 원문 공개 저장, 실제 reference/QC, CI/실행코드/B2 변경·재실행, ID·운영 통합 없음. D0-R CI47127223720 FAILURE 및 L01 CI47120531893 SUCCESS/735 집계 역사 보존. Request B 잔여/C HOLD, D/E NOT RUN 미승인, F–H 미승인, adoption HOLD, V3.4.1 운영/V3.5.0 HOLD. 총괄 판정 요청.
