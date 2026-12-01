# VOCAB 990 — Catalog 100 TOEIC Specialized Edition v0.3.0 총괄 보고서

보고일: 2026-12-02 (KST) / 보고 대상: 00. 개발 총괄 및 로드맵 / 담당: 04. TOEIC 단어 데이터베이스

## 1. 결론 및 승인 요청 범위
기존 100 표제어/104 의미 데이터의 본문 보존 및 외부 근거 확장과 별도 추가 의미 제안 25개, 구조 검증과 브랜치 전용 실제 CI 완료. 운영 배포 승인 요청이 아니라 개정 후보의 독립 검증 및 다음 단계 검토 요청이다. 인간 언어 검수 0개, 운영 통합 HOLD, 영구 ID 신규 발급 없음. Catalog 500 착수하지 않음.

## 2. 산출물 및 데이터 상태
- catalog-candidate-v03.json (blob 1de084f614e638bb7d814d0c0ef9e77ebd33d75f), catalog-candidate-v03.csv (blob 979dcbf43462e93e352b51d414bd210916a6fa16), catalog-manifest-v03.json (blob dfb8603492fef73b704352ae13db9eae67f78938).
- candidate100-v0.3.0, staging catalogSchemaVersion 3 (운영 schema2 변경 아님).
- 기준 candidate100-v0.2.0 blob aa90b47452df03b44c861e0221971715cec45bc8; pilot blob 6ce9202502ced2992347f3ca247677769d345b13; gap blob 85cba65904fa31c14718480c3b80ac8153493db0.
- 100/100 기존 표제어와 104/104 기존 의미에 최소 한 건의 full-body 출처 기록 연결. 기존 시범 외 87/87 표제어에 연결. 98/100은 ETS 또는 업무 문맥, 나머지 2개(rectify, replacement)는 사전 근거만 연결. 데이터 기록과 편집 관찰 범위의 집계이며 출처 해석 독립 검수/모든 필드 검증 완료를 뜻하지 않는다.
- 제안 25개(기존 표제어 관련 19, 신규 후보 4개 표제어에 6개). prior pilot 18개 보존, 7개 추가. 19개 제안에 현재 full-body 근거, 6개는 현재 근거 배열 비어 있음(promotion, contract, provision, balance, discount, issue의 발급/발행 용법). 기존 pilot 증거는 evidenceHistory로 보존하되 자동으로 현재 검증 등급에 반영하지 않음.
- 현재 근거 기록 143건, URL 39개. ETS 43건(지문14, 스크립트13, 선택지13, 질문3), 업무80, 사전17, 부분 발췌1, 관련 형태1, 관련 의미1. 한 문서의 여러 관찰은 독립 문서 개수나 시험 빈도가 아님.
- 기존 의미 104개 등급 T29/W2 0/W1 7/D2/U66. 제안 25개 T12/W2 0/W1 4/D0/U9. U는 사전 본문 재확인 등 등급 요건이 미충족된 경우이며 근거가 전혀 없다는 뜻은 아님. 모든 priority pending, qc review-needed, 실제 TOEIC 빈도와 목록 순위 null.
- 사례: replacement 후임자, performance 공연, delay 동사, invoice 동사, appointment 임명, deposit 입금, cover for 업무 대행. 기존 operate/cover/benefit 제안은 근거 문맥과 의미 범위의 차이를 줄이도록 편집. 의미 분할·병합 및 최종 발음/번역/패러프레이즈는 검수 필요.
- ETS Form ST-05 PDF 공개 샘플 및 스크립트 페이지 이미지/본문 관찰. 공식 단일 시험지의 관찰은 대표적 출제 빈도/정답의 증거가 아님. 기관 문서 예: Michigan Attorney General 반품 안내, City of Redlands 시설 예약 안내, OSHA 1926.1427(a)(1), SBA 사업 안내, CFPB Regulation Z, FAR. 사전 Collins receipt 및 American Heritage deposit/operate 등. 상세 URL/위치/역할/조회일은 JSON의 각 근거 레코드 참조. 출처 원문을 그대로 수록하지 않고 독자 설명 및 예문 작성.
- 한계: 일부 법률·조달 문서 편중; 근거 문맥과 학습 의미 대응의 정확성에 대한 별도 검수 필요. 출처 URL 접근과 기록 존재를 자동 검증이 보증하는 것은 아님. NGSL/TSL CSV 미확보(기존 조회 제약 기록 유지), 실제 membership/rank 및 코퍼스 분모 없음. 암호화 참고 파일은 존재 확인, 복호화 라이브러리 부재로 본문 대조 미실시. 원본/암호/복호화 데이터 공개 저장소 등록 없음. 라이선스 검토 전 목록 재배포 금지.

## 3. 실제 코드 및 시험
- validate-toeic-v03.cjs, validate-toeic-v03.test.cjs, benchmark-toeic-v03.cjs. 기존 v02/시범 validator 보존. 승인된 브랜치 한정 QA에 단계 추가.
- GitHub Actions run 46689724046 / job 142793455407 / 검증 SHA cc92e77aa6d360fce8611a2f9d495291facaffaa / completed success. Node v22.16.0. 기존 13+40+15 및 신규 23 = 91/91 PASS, 신규 실패/취소/스킵 0. v03 CLI errors []; release gate 예상 거부. JSON·CSV 의미행 정합성(기존 104+제안25=129행), 원본 및 legacy/sense ID 보존, 배열 재정렬, manifest 및 hash, 근거 등급 부풀리기, 미확인 빈도, 출처 URL/role, 중복 제안, 기존 pilot 증거 변조 등 회귀 검사.
- 기존 4000개 합성 fixture 재시험 성공. v03 근거·CSV 처리층 4000개 표제어/4160 의미 합성 반복 fixture, 3회 예열+10회 측정: 근거 검증 중앙값 13.616671ms/최대 15.083562ms, CSV 생성+정합 중앙값 217.3204775ms/최대 230.556469ms, CSV 3,918,828 bytes, RSS 중앙값 389,070,848 bytes/최대 389,591,040 bytes. 기존 실제 근거를 반복한 합성 fixture로 신규 실제 어휘나 full v03 identity validation 4000개 시험이 아님. Node 호스트 결과; iPhone/PWA 미시험.
- 운영 파일, 운영 schema2, 사용자 상태/기록, main 병합/배포 없음. 기존 04 작업 기준 SHA a67bad2a9943d1dc65ec26f1c1444a2bf1786e49 대비 변경 허용 범위 외 0개. 확인 시 main e19e4a8e3b5300d8e8853c403e32cb64c379b3dc 대비 45 ahead/17 behind (보고서 커밋 전). 통합 시 최신 main 기준 재검증 필요.

## 4. 03/05 통합 명세 제안 (아직 합의·구현 아님)
기존 wordId와 senseId 및 legacyId 계약 고정. 학습 기록은 표제어 ID와 의미 카드 ID의 계약을 분리; 현재 학습 이벤트 및 복습 기록 그대로 유지. 제안 ID는 staging 전용; 승인 후 중앙 ledger에서 영구 sense ID 발급, 품사/발음 차이는 의미 단위 필드로 관리. 기존 의미를 재해석하거나 신규 의미에 기존 기억 상태를 자동 상속하지 않음. 기존 카드 기록은 매핑/마이그레이션 검증 전 변경 금지. 03 FSRS와 05 visual 참조 호환성 별도 확인. v03 후보 스키마와 운영 데이터 스키마 버전은 독립. 학습 기록 백업/복구 및 구버전 writer 차단 정책은 통합 단계에서 검증.

## 5. 총괄 결정 요청
1. v03의 100개 근거 연결 및 91개 자동화 시험 결과를 독립 재실행으로 검토.
2. 언어적 정확성 및 TOEIC 적합성 독립 검수 체계 확정. 우선 25개 제안의 중복/분할·사전 교차 대조·발음·연어·번역·패러프레이징 검수. 현재 U 등급부터 보완하고 공식 코퍼스 및 목록 통계 접근·라이선스 검토.
3. 03/05와 ID 및 카드/기록 계약 검토 후 별도 승인. Catalog 500 확장 여부는 그 이후 총괄 결정. 이번에는 운영 적용/신규 영구 ID 발급을 요청하지 않는다.

CI: https://github.com/sowhatareyoudoing/vocab990/actions/runs/46689724046
