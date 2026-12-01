# ADR-009 — VOC-01/02 결과 보고 (04 → 00/03)
2026-12-01 KST · candidate100-v0.1.0 · staging only, 운영 반영 금지.

## 결과
- 기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84, 작업 브랜치 feature/vocab-01-02. index.html 원본 blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc. TASK.md, VOCAB_SCHEMA.md, DATA_SAFETY_SPEC.md 및 실제 24행/연어 번역 조회 완료. 실행 계약 schema2/legacy24-v1 유지.
- 기존 24개 편집 검토 및 원문 보존, 신규 76개 직접 작성, 표제어 100개/의미 104개. 후보 ID v000025~v000100은 잠정 예약뿐이며 실제 발급 아님. 기존 v000001~v000024 ID/표제어/순서 그대로. 편집 난이도 basic 35, intermediate 38, advanced 27. 단어별 출제 빈도 미확인(null).
- 외부 독립 완전 검증 0/100, review-needed 100/100. Cambridge 본문 403, 검색 발췌 일부 확인; 모든 미확인 출처는 lookup-pending. 검수 완료/운영 투입 가능으로 간주하지 않는다. 원본 예문 권리 출처 미확인, 신규 예문/번역 직접 작성. 뜻별 외부 검증, 발음 변이 및 독립 검수는 남음.
- 편집 제안: purchase 품사별 예문, inventory 두 의미 분리, waive/adhere 의미 분리, reimburse 실비 환급 의미, mitigate helps 반영, commensurate 미국식 발음 후보/변이 보존, prerequisite 선행 의미. 기존 학습 의미 변경 여부는 03/00 승인 전 미반영.

## 결과물
| 파일 | 역할 |
|---|---|
| catalog-candidate.json | 100개 staging canonical 데이터 |
| catalog-candidate.csv | 104개 의미 행 파생 검토표 |
| legacy-original.json | 기존 24개 원본 행 및 collKo |
| legacy-review-diff.json | 24개 원문/수정 후보/추가 의미 |
| VOCAB_QC.md | 검수 상태/출처/난이도 |
| validate.cjs | 독립 구조·ID·참조·release gate 검증 |
| validate.test.cjs | 정상 및 오류 주입 13개 |
| validation-results.json | 최초 V8 검증 결과 |
| INTEGRATION_CONTRACT.md | 4,000개 확장/03·00 이관 계약 |
| REPORT.md | 본 보고서 |

## 검증
- 산출물 기준 커밋 55e846d506133cc15c68a79cd55b4c932d146c29. JSON blob 1aae9a90183f504eedacba11fd3773b1321b1870, CSV blob fa2d5c361f718e613f8219c2de2a6200ea523da1, validator blob 147636f019b759a02bc2b705cf316fb75558374e, test blob ba74c3952c1b273dbb644602400045fea9cf892f.
- 최초 V8 isolate 시험 13/13 PASS, 오류 0. GitHub에서 위 저장 파일을 재조회해 실제 저장된 validator/test source를 CommonJS require 모의 래퍼로 실행, 13/13 PASS, exitCode=0 재확인. Node 실제 CLI/filesystem/CI NOT RUN. 정상 staging, duplicate ID, 정규화 표제어 중복, legacy 매핑, 빈 번역, 누락 출처, 잘못된 sense ref, 빈도 단정, 개수, release gate, 잘못된 URL, 빈 IPA, 잘못된 visual ref. release gate는 100개 전부 차단 확인. 이 시험은 언어학적 정확성/출처 진위 증명이 아니다. JSON duplicate property/적대적 입력 전체 검증, 4,000개 성능, 기존 전체 68개, 브라우저 및 실제 iPhone NOT RUN; validator는 staging 품질 점검이지 운영 입력 파서가 아님.
- GitHub main...feature compare (산출물 기준) 10 ahead/0 behind, 변경 10개는 TASK 포함 전부 workstreams/04-vocab/ 내부 신규 파일. 운영 실행 파일 5개 변경 없음, 공통 문서/CI 변경 없음, main 병합/배포 없음. 실제 사용자 데이터/운영 origin 접근 없음.
- 재현 명령 (저장소 checkout 후): node workstreams/04-vocab/validate.cjs; node workstreams/04-vocab/validate.test.cjs; node workstreams/04-vocab/validate.cjs --release (현 후보는 실패해야 정상). 실제 Node 실행은 별도 기록 필요.

## 통합 계약 및 다음 게이트
INTEGRATION_CONTRACT.md 참조. 03은 후보 ID를 실제 발급으로 간주하지 말고, 00은 의미별 출처/IPA/번역 독립 검수 및 권리 확인 완료 전 통합 금지. 기존 학습 상태 schema2/legacy24-v1, 저장 키 및 기존 ID 유지. 실제 4,000개 확장 성능과 catalog migration/backup/rollback 시험은 별도 승인 후. 05 신규 그림 대기 불필요.
본 보고서 자신의 커밋 SHA는 Git 이력 참조(자기 참조 불가).
