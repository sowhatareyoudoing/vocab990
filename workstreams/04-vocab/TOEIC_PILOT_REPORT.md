# TOEIC Specialized Edition — 1차 시범 실행 보고
2026-12-02 KST / staging only / base candidate100-v0.2.0 blob aa90b47452df03b44c861e0221971715cec45bc8
사용자 승인 및 TOEIC_SENSE_EVIDENCE_SPEC v0.2에 따라 기존 후보 보존, 독립 sidecar 제작. 기존 100개/104 senses 및 ID 변경 없음. 영구 신규 ID 발급 없음.

## 결과
- 기존 100개/104 sense ID 및 품사/의미 기준 편집 누락 가능성 점검표 100행. 외부 검수 전수 완료 아님. 시범 링크 13개, 나머지 87개 외부 검수 미실시.
- 시범 17 표제어 (기존 13, 신규 후보 4) / 18 의미·문맥 제안. T 6, W2 0, W1 5, D 6, U 1. grade는 관찰 근거 수준, 학습 우선순위/실제 빈도와 별개. 모든 제안 review-needed, priority pending. operate/cover/meet 등 근거가 직접 확인한 문맥과 확장 예문 의미 범위의 차이는 별도 검토 필요. 기존 의미와 중복 가능하면 통합 또는 문맥 확장 검토, 임의 split 금지.
- ETS Form ST-05 (2016 copyright), PDF 인쇄 p.5/7/8/13/15/17 페이지 이미지 및 본문 직접 확인. 선택지/질문/지문 구분. issue 환불 지급, refund 동사, operate 사업 운영, request 동사, meet 기한/요건 충족, cover 보증 적용 관찰. 전체 시험 빈도나 정답 여부로 일반화 금지. 지문/선택지 원문 복제 없음, locator만 저장.
- NGSL/TSL 1.2 공식 페이지, CC BY-SA 4.0 및 공식 CSV 주소 확인. 웹 도구 CSV 미지원, 로컬 DNS 실패. 파일 다운로드/해시/랭크 확인 미실시. 사전/기관 문서 URL, 실제 확인 범위 기록. 코퍼스 빈도 미측정.
- 개인 보조 파일은 CDFV2 암호화 확인. 복호화 패키지 설치 실패. 본문 재열람/대조 not-run. 암호/파일/복호화 데이터 공개 저장소에 기록하지 않음.

## 산출물
toeic-sense-pilot-v01.json, toeic-gap-screen-v01.json, validate-toeic-pilot.cjs, validate-toeic-pilot.test.cjs. 기존 candidate와 검증기 보존. 승인된 branch-only QA workflow에 검증 단계만 추가; 기존 공용 CI 변경 없음. 출처 범위/근거 등급 일치, ID, 100개 점검표 완전성, 허위 빈도/순위/검수 주장 방어. 자동화는 출처 원문의 진위 및 언어학적 정확성을 보증하지 않음.

## 실제 CI
검증 SHA 4500f7dd61e894da9e67c3678317aa1397464990, GitHub Actions run 46687211072, job 142784370598, completed/success. Node v22.16.0, baseline 13/13 + v02 40/40 + pilot 15/15 = 68/68 PASS. pilot CLI proposals 18/screened 100/errors []; 4,000개 기존 합성 fixture 재시험 성공. --release 예상 거부. 이번에 새로운 4,000개 의미별 자료 시험을 시행한 것은 아님.

## 다음
독립 근거 수집 87개 및 기존 의미 전수 정밀 검수, 시범 보완, 공식 자료 파일 접근/사용 권한 및 개인 참고 자료 접근 문제 해소. 이후 별도 staging revision JSON/CSV 및 sense manifest, 03번과 학습 카드 ID 협의. 독립 검수 미완료/운영 HOLD. 500개 신규 단계 총괄 승인 전 금지.
