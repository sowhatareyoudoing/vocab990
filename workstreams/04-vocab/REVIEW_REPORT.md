# ADR-009 후속 검수 보고 — candidate100-v0.2.0
2026-12-01 KST / feature/vocab-01-02 / staging only

## 근거와 범위
REVIEW_TASK.md(176490c3b2efc69f5dc254d757edd662e6c2d010) 확인. 기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84. 기존 v0.1.0 및 원본 24개 보존. 후보 100개(기존 24+신규 76), 104 senses, 전부 기존 word/sense ID 유지. 신규 실데이터 500개 이상 제작 및 운영 통합 미실시.
- American Heritage Dictionary 본문 70개, Collins 본문 33개, 중복 3개, 합집합 100개. 각 의미/품사 출처 URL·확인일·근거 범위는 linguistic-review-v02.json 및 후보 JSON에 기록. retrieved dictionary text 기준이며 모든 발음/연어/예문/번역의 외부 검증을 의미하지 않음. CMU Python package 1.1.3 로컬 headword lookup 100개; upstream 사전 커밋 SHA 및 모든 ARPAbet 변이의 정확한 IPA 변환 미확정. Cambridge 403 이전 기록 보존, 재시도/우회 없음.
- AI 편집 검토 100개. 기존 24개 주 예문 재작성, 일부 의미·연어·번역·IPA 보정. 예: reimburse 사람 for 비용, contingent upon, revenue 매출액과 이익 구분, replacement 독자 예문. inventory/commensurate/implement 등 발음 변이와 품사별 발음 추가 확인 필요. 기존 예문의 원문/권리 불명확 기록 보존. 새 문장 직접 작성. 전수 독립 인간 검수 없음; verified 0, review-needed 100. 직접 확인은 출처 단위 상태이며 단어 전체 검증 완료가 아님. 두 사전 모두 대조한 단어 3개뿐. 용례 코퍼스 전수 확인 미실시. 실제 빈도/점수/CEFR 근거 없으므로 주장하지 않음.
- catalogSchemaVersion=2는 후보 전용이며 운영 schema2/legacy24-v1과 별개. 03번 참고용, 실제 ID 발급 승인 아님.

## 산출물
catalog-candidate-v02.json / .csv, catalog-manifest-v02.json, linguistic-review-v02.json, validate-v02.cjs, validate-v02.test.cjs, benchmark-v02.cjs, 본 보고서. 승인된 .github/workflows/vocab-candidate-qa.yml 신규 1개: 해당 branch push 전용, contents:read, 배포 없음. 기존 baseline 파일 수정 없음.

## 실제 CI
검증 대상 코드/데이터 SHA 2f5f7204390b38d62a7db9253e8e0d8c325e5c6c. GitHub Actions run 46663223311, job 142698113713, completed/success; 원본 로그 직접 확인. Node v22.16.0. baseline 13/13 + 신규 40/40, 총 53/53 PASS, 신규 fail/cancelled/skipped 0. CLI staging errors [], CSV 정합. --release는 release/QC evidence 오류로 예상 거부. 기존 100 ID/sense 보존, 배열/의미 순서 독립, 추가·retired, 중복/escaped property/잘못된 type/출처/권리/발음/CSV/ID suffix 검사. 검증기는 fail-fast 구조 검사; 중앙 manifest 자체의 진위, 실제 언어 정확성 및 인간 검수 진위는 증명하지 못함. 합성 신규 ID 실제 할당 아님.
초기 CI 46662346430 (18d412a22d3e5570dcb39657cdfee87dce2b165a) baseline 13+신규 37 PASS; 최종 위 run으로 대체. checkout/setup-node v4 runner Node20 deprecation 경고(실제 runner 강제 Node24); 시험 Node22.16.0은 확인. 로컬 git DNS 제한; 실제 CLI는 CI에서 실행. 일괄 커밋 조회 형식 오류 후 순차 커밋으로 완료.

## 4,000개 성능 (최종 CI 원본 로그)
legacy 24 + 합성 3976, 4004 senses, JSON 7268955 bytes, CSV 1887828 bytes. Ubuntu runner AMD EPYC 7763, logical CPU 4, RAM 16759427072 bytes, Node22.16.0. warmup 3, repeats 10, --expose-gc. 중앙값 / 최대 관측:
- JSON strict parse 189.8013705 / 192.583512 ms
- validate 32.746989 / 63.130897 ms
- CSV parity 107.3544165 / 117.500585 ms
- heap delta 59764480 / 60193960 bytes
- RSS snapshot 247859200 / 248033280 bytes
합성 release 거부 assertion PASS. 메모리 수치는 호출 전후 snapshot 차이/RSS이며 peak 측정 아님. CI 호스트 결과로 iPhone/PWA 속도 보장 불가. 운영 4,000개 언어 DB 구축 의미 아님.

## 통합 HOLD
기준 main 대비 변경 경로는 담당 디렉터리와 허용 QA workflow뿐임을 GitHub compare로 확인. main 병합/배포, 운영 실행 파일 및 영구 ID 변경 없음. 독립 언어 검수, 발음/용례 추가 확인, 총괄 승인 및 실제 기기 검증 전 운영 반영 금지.
