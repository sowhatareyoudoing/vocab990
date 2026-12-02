# Phase 2 — 학습과학 적용 명세 (visual-selection-v1)
2026-12-02 KST | ADR-009 | preview.2 | 독립 후보, 출시 HOLD

## 근거와 제품 결정
2026-12-02 심층 리서치 보고서의 개발 적용 요약이며 신규 체계적 문헌고찰 또는 정식 GRADE가 아니다. DOI/PMID는 연구 보고서에서 인용, 이번 적용 단계에서 원문 전체 재검토하지 않았다.
- Zhang, Sala & Gobet (2025), L1 and pictures in L2 vocabulary meta-analysis, https://doi.org/10.1016/j.edurev.2025.100681 : N=2,056, 즉시 L1+picture vs L1 g=.334 (95% CI .196–.472), vs picture g=.350 (.193–.507); 지연 결과는 불확실, 이상치 제거 후 L1+picture vs picture g=.271 (-.028–.569). 조건부 중간 근거. 한국어 뜻 유지, 선택적 시각화; 장기 우위 주장 금지.
- Kim & Webb (2022), https://doi.org/10.1111/lang.12479 : 48 experiments, N=3,411, spacing 효과; 고품질 간격/인출 정책 우선. Webb et al. (2020), https://doi.org/10.1111/modl.12671 : 의미/형태 회상의 즉시·지연 결과 구분. 일반 원리 근거 높음, 해당 앱 효과 미검증.
- Carpenter & Olson (2012), https://pubmed.ncbi.nlm.nih.gov/21787105/ ; Carpenter & Geller (2020), https://pubmed.ncbi.nlm.nih.gov/31519138/ : 그림 단서 과신 위험, 무힌트 평가 우선. FSRS에 대한 직접 RCT 아님.
- Noetel et al. (2022), https://doi.org/10.3102/00346543211052329 : 일반 멀티미디어 신호화/정합성/불필요 요소 제거. 간접 근거. Han (2025), https://doi.org/10.1186/s40862-025-00331-2 : L2 concept mapping 68 studies, I² 약 99%; 단일 TOEIC 카드에 통합 효과 외삽 금지. 관계 개념도는 검증 대상 가설.
- Morett (2019), https://pubmed.ncbi.nlm.nih.gov/30603870/ ; Ide et al. (2026), https://doi.org/10.55593/ej.30117a5 : 구체성/학습 조건에 따라 그림 효과 달라짐. 사진/벡터 우열 근거 부족. SVG 우선은 용량·편집·접근성 설계 선택.
- W3C informative images https://www.w3.org/WAI/tutorials/images/informative/ : 정보성 이미지에 의미 대체 텍스트. 공개 전에는 DOM에 미삽입, 공개 후에는 한국어 설명. VoiceOver 실기기 미검증.
TOEIC 점수 향상, 모든 단어에 대한 그림 이점, 특정 디자인 우월성의 직접 근거 부족. 이중 부호화는 설명 모델이지 보편적 효과 보장 아님.

## 선정 및 데이터 계약
visual-map.json의 researchPolicy, entries[].research가 신규 판단 기준이다. 기존 recommended/direction은 역사적 데이터. 기존 영구 ID, 영어/IPA/뜻/연어/예문/해석, 기존 asset path 유지. senseAnchor=기존 collocation이며 04가 검증한 sense ID가 아님. 한 표제어에 복수 의미가 있어도 새 ID를 만들거나 임의 연결하지 않는다.
6개 순서: imageability(심상), senseSpecificity(목표 의미 단일성), relationValue(관계 시각화), misconceptionSafety(오개념 위험 역채점), incrementalInformation(추가 정보), retrievalPotential(무힌트 인출 보조 가설).
각 0=없음/고위험, 1=부분적/통제 가능, 2=명확/저위험. 합 9–12 우선 후보, 6–8 실험 후보, 0–5 텍스트. 단 format=text-only, safety=0, blocker 존재 시 점수 무관 텍스트. 대상 의미 검수 실패/불일치 시 출시 금지. 수동 평가 및 임의의 설계 기준점(실증 척도 아님). 점수만으로 자동 생성/출시 금지.
우선 후보 15, 실험 후보 5, 텍스트 전용 4 (available, adhere, prospective, stipulate). adhere의 준수 개념도는 연구 제안과 달리 다의성 위험 때문에 보류. commensurate는 정확한 비례를 암시하지 않는 정성 비교만 실험 후보. 전원 semanticStatus=pending-04 및 releaseEligible=false. 8개 기존 자산은 preview 비교 대상으로만 허용, Phase 3 QC 필수. 나머지 16개 신규 제작 금지(이번 단계).
향후 04와 sense ID 계약 확정 후 semantic hash/version 검토; 해당 의미 변경시 자산 재검수. 4000개 확장은 검수된 표제어만, 중복/저작권/접근성/성능 및 효과 확인 후 순차 확대.

## 화면 및 03 FSRS 통합 계약 (제안, 미통합)
첫 학습/공개된 피드백: 정확한 한국어 뜻과 연어/예문 유지; 사용자가 끄면 텍스트만. 그림 실패는 동등한 한국어 설명. 회상/선별/정규 복습 전: 이미지·alt·caption·정답 텍스트 DOM 및 접근성 트리에 미삽입, 그림 요청 없음; 카드 변경 시 초기화. 현재 gallery는 실험 비교용으로 8개 시제품 표시, 운영 출시 gate와 별개. 연구 미등록, 차단, 텍스트 전용, 미제작/예상 밖 QC 상태는 표시 금지.
03 통합 시 rating은 공개 전 무힌트 회상에 근거한 자기평가만, 그림/정답/연어 등 추가 단서를 본 후에 떠올린 답은 같은 회상 성공으로 취급 금지. 정답 공개 후 피드백은 원래의 회상 결과를 변경하지 않는다. 향후 힌트 지원 시 assisted 여부를 별도 기록, 기존 로그 변경/위조 금지; 세부 등급과 이벤트는 03 승인. gallery에는 FSRS·rating·저장 기능 없음.
Phase 3: target headword/직접 동의어/한국어 정답 레이블 금지, 숫자/방향/중립 순서 등 의미 관계 설명에 꼭 필요한 것만. 그림 속 직접 답 제거, 장식 최소화, 2–4 핵심 노드 가설; 색상만으로 전달 금지. 8개 SVG별 발견 사항은 assetReview 필드. 기존 SVG 원본 그대로 보존; 아직 재제작/렌더링 하지 않음. 기존 receipt의 RECEIPT, deliver의 HANDOVER, inventory의 STOCK, reimburse의 REPAY, contingent의 CONDITIONAL OFFER 등은 수정 대상.

## 검증 계획 — 미실시
대상: 한국어 성인 영어 학습자, 사전 지식 검사로 알려진 단어 제외/층화. 동일 단어의 텍스트 vs 텍스트+시각 조건을 참가자 간 회전시키는 피험자 내 균형 배정; 단어 길이/품사/난이도/구체성/의미 수/번역 길이 통제. 동일 노출 시간·복습 횟수·간격·피드백, 사전 규정된 노출 시간 및 실제 사용 시간 기록. 추가 FSRS 적응 스케줄 비교는 별도 실험(고정 간격 비교와 혼합 금지). 평가 순서와 시점은 균형 배정; 즉시/7일 검사가 30일 인출 자체를 개선할 수 있으므로 평가 시점별 아이템 하위 집합 또는 동일 시험 노출을 사전 계획. 
Primary: 30일 영어→한국어 의미 무힌트 회상률(동일 단어와 목표 의미 기준, 정답 판정 규칙 사전 등록). Secondary: 즉시/7일 의미 회상, 즉시/7/30일 한국어→영어 형태 회상, 새 문장 전이, 오개념률, 실제 시간/정답, 회상 예상치와 실제치 차이. 지연 시험 시 이미지/예문 힌트 없음, 전이 시험만 새 문맥 허용. 뜻 평가 블라인드 가능하면 실시. 참가자/단어 무작위 효과의 혼합 로지스틱 모델, 조건×구체성/지연/단어 유형 사전 명시; CI, 결측/탈락, 다중 비교 처리 계획. 최소 관심 효과 및 비열등성 한계는 pilot과 비용 기준으로 정한 뒤 본시험 전 등록; 비유의성을 비열등성으로 해석 금지. 충분한 검정력 산정 전 표본 수 미확정. 채택: 장기 성과 개선 또는 사전 정의 비열등 + 의미 오류/생산 회상/시간/과신 기준 통과; 비용 대비 실익 없으면 텍스트 우선. 개인 사용 로그는 탐색적, 인과 효과 주장 금지. 사용자에게 실험 참여 강제하지 않음.
기술 gate: 실제 Chromium/WebKit, iPhone/VoiceOver, 320/375/390/430px, 확대/키보드, 오류 fallback, 네트워크/오프라인, 자산 권리·용량, 데이터 회귀 검증. 04/03/01/06 검토 및 00 통합 승인 필수. 현재 브랜치 독립, 운영 및 main 미변경.
