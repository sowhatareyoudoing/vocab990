# VOC-03 — 실제 TOEIC 기출 코퍼스 기반 어휘 선정 연구 승인 요청
2026-12-02 KST | 04. TOEIC 단어 데이터베이스 → 00. 개발 총괄 및 로드맵
상태: PROPOSED / AWAITING COORDINATOR APPROVAL. 이 문서는 승인 자체가 아니다.
기존 ADR-014 / RELEASE HOLD 유지. 신규 ADR 번호는 총괄이 지정.

## 1. 배경과 보존
현재 Catalog 500은 AI 편집 후보 후 사전·업무 문서·ETS 샘플·NGSL/TSL로 검증하는 방식이다. 실제 정기시험 전체의 출제빈도 기반 순위는 없음. NGSL/TSL 표제어 정확 일치 448/500은 시험 커버리지 아님.
v0.5.7 checkpoint 3ac6c7b473bf362cd22a586833e3ede18b492327, Catalog 500 baseline blob b1f3f5904f9655f8299f69a2f3e6c3f6f717267e. 후속 검수 연결 64/500, 81 의미 슬롯, 첫100 중41, 운영24 모두 연결. 출시 적격 0, 독립 인간 검수 0, 신규 영구 ID 0. 기존 167 CI PASS 기록, 추가 시험 재고 245개(전체 CI 결과 미확인), v056/v057 각각 portable V8 18/18. 원본·기존 ID·학습기록·검수 sidecar·기존 업무 보존. 사용자 방향 변경 요청에 따라 순차 검수 v058 신규 작업은 승인 판단까지 보류 제안; 이미 승인된 ADR-014 폐기 또는 변경은 총괄 결정.

## 2. 목적 및 승인 요청
실제 정기시험 기출이 확인된 자료를 핵심 후보 모집단으로 사용하고, 출현빈도 및 시험/문항 분산도 기반 학습우선순위를 연구한다. 기출 외 공식 샘플/예상문제, NGSL/TSL은 별도 보조군으로 분리하고 실제 기출 통계에 혼합 금지. 목표 약 4000 표제어는 검증 결과에 따라 조정 가능하며 수량 강제 금지. 실제 코퍼스 선정 기준, 데이터 재평가와 개발 브랜치 제안(feature/vocab-corpus-voc03), 03 학습 연계 계약 설계(읽기 전용) 승인 요청. 총괄이 범위를 결정한다. 현 단계에서는 자료 출처 및 권한 예비 조사와 이 승인 요청서 작성만 수행.

## 3. 예비 확인 (2026-12-02 공식 페이지 본문)
- 한국TOEIC위원회 https://exam.toeic.co.kr/content/common/realQuestion.php : 18차 공개, 2026년 상반기 정기시험 실제 기출 안내. 공개 횟수는 완전한 시험 세트 수가 아님. 페이지는 저작권자 사전 허락 없는 인용/복제/발췌 이용 제한을 명시. 원문 추출/영상 전사 미실시.
- YBM https://m.toeic.ybmclass.com/toeic/toeic_view_app.asp?idx=12774 : Vol.5 LC/RC 각각 기출 10회 수록 안내; 각 권의 시험 세트 대응/중복 미확인. 실제 교재 원문 미확보.
- YBM https://toeic.ybmclass.com/booksmall/textbook_view.asp?product_idx=11756 : 해당 기출문제집 1000 RC는 기출 7세트 + ETS 예상 3세트 혼합. 제목만으로 실제 기출 판정 금지.
- ETS https://www.ets.org/legal/permissions/licensing.html : TOEIC Licensing Policy (effective June 2017), 권한 요청 절차 및 제3자 사이트 게시 제한. 공개/구매와 전산 분석 또는 재배포 권한은 별개. 자동 수집/전사/대규모 복제 전 실제 이용 조건 및 필요시 ETS/YBM 허락을 확인. 법률 자문이나 허락 확보 아님.
- 한국 저작권법 제30조 https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033063043 및 제35조의5 https://law.go.kr/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1025203559 : 사적 복제·공정 이용 조건 검토 필요; 공개 GitHub에 원문 게시/대규모 전산 분석을 자동 허용하는 근거로 간주 금지.
실제 코퍼스 확보 0세트, 추출 0, 빈도 산출 0. 이번 예비 조사에서 교재 구매/권한 신청/비공개 데이터 복제 없음. 비용 발생 별도 승인.

## 4. 제안 작업 단계 및 게이트
A. 출처 인벤토리: 출판사/판/ISBN/연도/공개일/원 시험일(모르면 null)/LC·RC/Part/문항·세트 식별자/실제 기출 여부/접근·권한 상태. 기출확인/공식 샘플/예상/비공식 분리. 자료별 명시된 권리 및 중복 여부 기록. 비공식 복원·유출·접근 제한 우회 금지. 권한 불명 자료의 전산 수집 및 전사 금지.
B. 권한 확보된 자료만 비공개 로컬 분석 또는 승인된 환경에서 처리. 원문·음원·정답지·전사·문항별 원문을 공개 저장소나 PWA에 넣지 않음. 합성 fixture로 먼저 tokenizer/lemmatizer/POS/role/dedup 및 오류 검사. 기출과 샘플의 통계 분모 분리. 원문 이용 및 통계 공개 가능 여부 별도 확인.
C. 승인된 소규모 실제 기출 pilot: 지문/스크립트/문제/정답/오답 선택지 역할 분리; 동일 지문 중복 및 LC/RC 세트 중복 제거; 고유 표제어/POS/의미 후보/연어, token count/normalization, 문항·세트별 분산, Part별 빈도, 빈도 분모/누락/불확실성 기록. 굴절형·다의어·고유명사·기능어 구분, NLP 오분류 표본 점검. 실제 자료가 제한되면 정량 순위를 확정하지 않고 합성 검증 및 권한 확보 보고.
D. 어휘 선정 방법 비교: raw frequency, document frequency, dispersion, LC/RC 균형, 최근성(원 시험일 확인 시), 정답/오답 문맥 차이. 임의 가중치를 최적이라고 주장 금지. 시험 단위 holdout 및 중복/자료누출 방지, 상위 K(500/1000/2000/4000)의 미사용 시험 토큰 커버리지 및 의미별 대표성 평가. 수험 점수 향상은 학습 실증 없이는 주장하지 않음. 개인 취약도와 FSRS 기억 상태는 시험 관련성 지표와 분리.
E. Catalog 500 read-only 대조: existing matches, no observed match (not proof never tested), ambiguity; 유지/보완/보류 제안. 기존 검수 및 학습 ID 재사용; 영구 ID/운영 데이터 변경 금지. 언어 필드 독립 작성 및 다중 사전 QC. NGSL/TSL은 보조 자료. 소스 권한과 근거 등급/T·W·D·U, QC 구분 유지.
F. 결과 보고: source inventory, rights ledger, corpus provenance manifest, synthetic/pilot metrics, selection spec, validation report, frozen Catalog500 comparison proposal. 실제 원문은 공개 저장소에서 제외. 승인 이후에도 확장·실제 운영 통합·FSRS 정책 변경·main merge·배포·유료 구매는 각각 별도 총괄 판단. 중간 승인 없이 진행할 수 있는 범위는 총괄이 지정.

## 5. 총괄 결정 요청
1. VOC-03 신규 연구 승인 여부 및 ADR/브랜치 지정.
2. ADR-014 순차 QC 일시 보류 및 재개 조건.
3. 자료 인벤토리·권리 검토·합성 시제품·허용된 실제 자료 소규모 pilot 범위, 실제 자료 확보 실패 시 중단 조건.
4. 원본 Catalog500 보존 및 새 선정 정책의 read-only 비교, 03/05 협업 계약 설계 승인 여부.
5. 이후 4000 확장 또는 운영 반영 판단 기준.
본 문서는 총괄에게 직접 전송한 것이 아니며, 00번 채팅에서 별도 승인이 필요하다.
