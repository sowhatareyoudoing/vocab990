# TOEIC sense evidence protocol v0.1 — 설계 및 시범 근거
2026-12-02 KST / staging-only / 총괄 통합 승인 전 운영 변경 금지
기준: REVIEW_TASK.md, candidate100-v0.2.0 (blob aa90b47452df03b44c861e0221971715cec45bc8).
목표는 약 4,000개 표제어, 각 표제어의 TOEIC 관련 의미·품사·연어·문맥상 패러프레이즈 학습. 단어 수/의미 수와 시험 점수 보장 금지.

## 1. 선정 근거
- ETS L&R format: https://www.ets.org/toeic/about/listening-reading.html (본문 확인 2026-12-02). 업무 영어 및 Part 1~7 범위 기준. ETS 공개 샘플 https://www.ets.org/toeic/test-takers/prepare.html 은 향후 관찰 자료. 실제 전체 시험 corpus 확보하지 못함. 비공개 복원 문제, 유출 자료, 저작권 침해 자료 사용 금지.
- NGSL 1.2 https://www.newgeneralservicelist.com/new-general-service-list (본문 확인): 2,809개; TSL 1.2 https://www.newgeneralservicelist.com/toeic-service-list (본문 확인): 1,250개. TSL 연구진은 약 150만 토큰 준비자료 corpus 기반, 결합 98.5% coverage 보고. 실제 시험 전체 빈도/의미 비율/점수 아님. 두 목록의 집계 단위와 프로젝트 headword mapping 검토; 합계 4,059를 그대로 복제하지 않음. 공식 통계 파일 다운로드/해시/정규화 및 개별 단어 membership 확인은 아직 미실시.
- 두 목록 CC BY-SA 4.0 (공식 페이지 license 확인). 재배포/개작에 따른 attribution, license, 변경 표시 및 share-alike 적용 범위 검토 전 목록 자체 import/publish 금지. 출처만 참조; 독자적 예문/정의·번역. 공개 열람은 재배포 권한 아님.
- JACET Journal 64 (2020) https://www.jstage.jst.go.jp/article/jacetjournal/64/0/64_79/_article (초록 확인): 시험 어휘 커버리지 연구; word family 기준을 headword/sense와 혼용 금지.
- English Vocabulary Profile 방법론 https://www.cambridge.org/core/journals/english-profile-journal/article/a1b2-vocabulary-insights-and-issues-arising-from-the-english-profile-wordlists-project/E57847F6C5574124B2354F9BEEC005FA (본문 §4 확인): concordance 수작업 의미 분류 선례. TOEIC 빈도 근거는 아님.
- COCA https://www.english-corpora.org/coca/help/tour.asp (검색 발췌 확인): 장르/연어/KWIC 조회 후보, 실제 검색 및 이용조건 검토 전 집계 금지. 업무 코퍼스와 일반 코퍼스를 분리. 정부/기관 공개 HTML의 실제 용례 보조, 수집 편향/중복 고려.

## 2. 표제어 vs 의미
표제어 후보: versioned NGSL/TSL membership, rank (원 자료 단위), ETS 공개 자료 관찰, 실제 업무/일상 문맥, coverage gap, 기존 ID 유지. 목록에 없다고 자동 제외하거나 빈도 점수 조작 금지. 4,000개 목표는 편집 목표.
의미: 기존 sense ID 고정. 새로운 sense는 뜻 또는 품사/문형이 실질적으로 다를 때 추가. 단순 한국어 동의어는 분리하지 않음. 품사별 발음, countability, transitivity, pattern, collocations 1~3, 독자 예문/번역, context-specific paraphrases, contrast, domain, pedagogical part tags. 일반 의미 누락 금지(관련성에 따라 보존/후순위). 카드 식별자는 03번과 협의, 운영 변경 없음.

## 3. 근거 등급 (프로젝트 자체 제안, 검증된 시험 난이도 지표 아님)
- T: ETS 공식 공개 문항/지문에서 해당 sense 직접 관찰. material ID/version, part, locator, POS, sense, 문항/선택지/지문/안내 구분, 날짜 기록. 1건도 출제 빈도 단정 금지.
- W2: 의미가 사전 본문에서 확인되며 서로 독립적인 업무/일상 문서 2개 이상에서 해당 용법 확인. 같은 원문/기관 복제본 중복 제거. 또는 라이선스 적합 corpus의 복수 독립 문서 확인.
- W1: 위 문서 1개만 확인 + 사전 본문 확인.
- D: 사전 본문만 확인. 검색 발췌는 별도 partial.
- U: 확인 불충분. 출처 URL만 있는 경우 U. 우선순위 미결정.
각 근거 record는 URL, 제목, publisher, sourceVersion, accessed, accessStatus(full-body/abstract/excerpt/unavailable/not-run), locator, field/sense, evidenceType, 짧은 독자 설명, licenseStatus, documentGroup 기록. 실제 원문 인용/저장은 권리 범위 내 최소화. 생성 예문은 evidence 아님.
priority는 근거 등급과 별개. T/W2 중 ETS 범위 적합한 의미 core 후보, W1은 supported candidate, D/U는 pending. T도 1회 관찰만으로 자동 최고 우선순위 부여 금지. 일반 의미 배제 금지. 한국어 혼동 위험은 별도 AI editorial tag 또는 실제 사용자 오류 데이터(동의 및 비식별 집계), TOEIC 빈도와 무관. 가중치나 점수 임의 할당 없음.
모든 sense trueToeicFrequency=null; source list rank, observedCount, denominator, corpus/version 별도 nullable. 웹 검색 hit count를 corpus frequency로 사용 금지. Part tag는 학습 적합성 추정 vs 직접 관찰 구분. evidence grade/priority는 QC verified와 별개.

## 4. 의미 빈도 측정 계획 (미실시)
권한 확보한 frozen corpus를 문서 ID/장르/LC·RC/문항 role/버전 기준으로 층화. 문서 중복 제거, 토큰화/표제어·품사 규칙 버전화. word별 KWIC 표본 최대 100건, 그보다 적으면 전수; 재현 가능한 seed로 무작위 추출, 의미 불명확/다중 가능/오분석 분리. 희소 의미는 별도 탐색 표본으로 수집하되 무작위 비율 계산과 혼합 금지. 처음 100개에서 두 독립 검수자가 의미 분류, 불일치율 및 Cohen kappa(표본과 범주 보고), 합의 및 제3 검수. 인간 검수 부재 시 AI 편집 상태 유지. sense 비율은 분자/분모/불명확 수, 표본 오차와 corpus 대표성 한계 보고; 전체 TOEIC로 일반화 금지. 문서 분산 및 100만 토큰당 정규화 빈도는 corpus 전체 표본/분모가 적절할 때만 산출. 독립 holdout 문서에서 headword coverage, sense 오류 및 누락 평가. 임계값·표본수는 파일럿 후 총괄 검토, 학술 표준 주장 금지.

## 5. 100개 재검토 및 확장
기존 100개/104 senses를 우선 검토. receipt, promotion, available, contract, estimate, balance, operate 등 기존 의미 ID 변경 없이 의미 누락 후보 검토. 10~20개 pilot로 사전·문맥 근거 수집 및 reviewer 합의 방법 확인, 이후 기존 100개 전수. 500개 이상 실제 신규 데이터 제작은 후속 총괄 승인 전 금지. 승인 후 100개 배치로 500→1000→2000→3000→4000. 배치별 source coverage, 미확인율, ID 충돌, 독립 QC, corpus holdout, JSON/CSV parity 보고. 4,000개 또는 6,000~8,000 senses 목표 때문에 억지 추가하지 않음.
운영 release gate 유지, 실제 학습 데이터 수정/main 병합/배포 금지.

## 6. 시범 사례
아래는 사전 검색 발췌 + 실제 공식 문서 본문 확인으로 근거를 분리한 시범. 사전 본문 대조 및 두 독립 문서/검수 미완료, 따라서 W1/W2 확정하지 않고 partial/pending.
- outstanding 미결제의: Collins https://www.collinsdictionary.com/us/dictionary/english/outstanding (검색 발췌); CFPB https://www.consumerfinance.gov/rules-policy/regulations/1026/7/ §7(b)(12)(v)(C) interpretation 본문 확인, 금융 잔액 용법. 독자 예문: Please settle your outstanding balance before renewing your membership. 회원 자격을 갱신하기 전에 미결제 잔액을 납부해 주세요. 뛰어난/미해결의 의미는 별도 검토. 신규 ID 발급 없음.
- issue 발급/발행하다: Collins https://www.collinsdictionary.com/ko/dictionary/english/issue (검색 발췌); Virginia Code https://law.lis.virginia.gov/vacode/title55.1/chapter22/section55.1-2241/ §55.1-2241 A 본문 확인, 통지서 발행. 독자 예문: Our office will issue a confirmation notice once your booking is approved. 예약이 승인되면 저희 사무실에서 확인 통지서를 발급하겠습니다. issue a refund 별도 지급 용법 검토 필요. 신규 ID 발급 없음.
- receipt 수령: 기존 v000005:s01 영수증 유지, 별도 sense 후보. Collins https://www.collinsdictionary.com/dictionary/english/receipt (검색 발췌); 위 Virginia Code §55.1-2241 A 본문 확인, 신청서 접수. 독자 예문: We will contact you within two days of receipt of your application. 신청서를 받은 날부터 이틀 이내에 연락드리겠습니다.
- promotion 판매 촉진: 기존 v000058:s01 승진 유지, 별도 sense 후보. Collins https://www.collinsdictionary.com/english-language-learning/promotion (검색 발췌); LOC https://guides.loc.gov/small-business-hub/marketing/promotion Tips 본문 확인. 독자 예문: The store is planning a sales promotion for its new range of printers. 매장은 새 프린터 제품군의 판매 촉진 행사를 계획하고 있다.
모든 시범 확인일 2026-12-02, actual TOEIC frequency null, part observation not-run, priority pending, review-needed. ETS 공개 샘플 및 corpus 수치 미측정. 기존 catalog 변경 없음. 이 문서는 설계와 근거 시범만이며 검증기 확장/100개 전수 작업 완료 아님.
