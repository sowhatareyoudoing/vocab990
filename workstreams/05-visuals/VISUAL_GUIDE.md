# VOCAB 990 Visual Guide — preview.1
ADR-009 / 2026-12-01 KST / catalog legacy24-v1 / source index blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc.

## Style
Editorial technical illustration: one action or relationship per scene; muted neutral surface #F0F3EF, ink #20262B, lime #CCFF00 for meaningful emphasis, green #39715F for flow, warm red only for warning. No ornament, gradients, animation, external images, embedded fonts or logos. 360×224 viewBox, 2–4 unit outlines, labels ≥11 units; actual small-screen legibility not yet verified. Black brand header and #F5F5F7 card background. Do not use color alone: labels, geometry, direction, bar length. Labels English, Korean accessible alternative. All figures are examples, not universal conditions or numerical facts.
Concrete: show an object/action in context, not a generic icon. Abstract: before/after, necessary condition vs sufficient condition, flow, comparison. Text-only when diagram adds ambiguity or duplicates explanation. Eight selected: 4 concrete/action (receipt, deliver, inventory, renovate), 4 relation/context (complimentary, reimburse, contingent, mitigate). No claim of TOEIC frequency.
## Learning contract
Skim and unrevealed review: no figure, img, alt, caption, or answer text in card DOM; no prefetch. Audit remains in this separate guide and visual-map.json, not in the learner view. Learning or revealed review: show only if visuals enabled and asset present; image failure -> equivalent text; absent asset -> ordinary text. No rating, scheduler, state, storage, service worker or production URL access. Reset reveal when changing cards. Integration owner must review current runtime and use stable ID + sense mapping after 04 validation; existing ID untouched; no new candidate words. Do not expose alt or tooltip through hidden but accessible DOM. Asset content must be local, safe SVG (no scripts, links, external references, event handlers); use img, not unsanitized innerHTML. Preserve existing settings and no writes from component. 
## Evidence
Noetel et al. 2022 overview of reviews: coherence, signaling and removing extraneous detail (https://doi.org/10.3102/00346543211052329). 2025 Mayer multimedia meta-analysis: text+diagrams benefits vary with outcomes and media (https://doi.org/10.1016/j.edurev.2025.100730). L2 picture overconfidence experiment (https://pubmed.ncbi.nlm.nih.gov/21787105/): retrieval practice can counter overconfidence; not a direct TOEIC trial. General evidence moderate-to-high for relevant multimedia design, conditional for L2 pictures; low/directly untested for these assets. No claimed retention or TOEIC score gain. Proposed comparison: matched word difficulty, counterbalanced text-only vs text+visual, identical spacing/time policy; 7/30-day unhinted recall, study time, confusion errors; no scores inferred from immediate familiarity.
## Asset policy
Original SVG primitives authored here with no imported artwork, no photographs, no paid API. System font only; no bundled font. Source provenance and candidate status in visual-map.json. Project may review rights/terms before public distribution; no exclusive copyright or blanket legal guarantee asserted. Target <= 8 KiB per SVG, <=64 KiB for eight. No runtime network beyond local relative assets; load only after reveal. For future scale, version assets per stable ID/sense, review meaning, alt and file size, retire rather than reassign IDs, don't generate all 4,000. Actual iPhone, VoiceOver, browser layout, paint and network profiling required before integration.
## 24-word audit
Risk = expected cue strength if accidentally exposed, not measured learner effect. Existing text concepts are active on 7 IDs; the other 17 use SVG. 
| ID | Word | Existing | Hint risk | Issue | Direction |
|---|---|---|---|---|---|
| v000001 | confirm | SVG | medium | 체크 달력은 예약 확인과 예약 자체 혼동 | context: 예약 내역과 확인 행위 분리 |
| v000002 | attend | SVG | medium | 회의 사람만으로 참석 행위 불명확 | context: 입장 장면으로 참석 표현 |
| v000003 | purchase | SVG | medium | 카트만으로 구매 완료 불명확 | context: 결제와 물품 인수 |
| v000004 | available | SVG | high | 체크 표시만으로 이용 가능 여부 모호 | concept: 빈 좌석과 사용 불가 좌석 비교 |
| v000005 | receipt | SVG | high | 영수증과 청구서 구별 약함 | illustration: 결제 완료 및 영수증 |
| v000006 | deliver | SVG | medium | 트럭은 운송 수단일 뿐 인도 불명확 | illustration: 소포를 수령인에게 전달 |
| v000007 | eligible | text | high | 조건 충족과 혜택 확정 혼동 가능 | concept: 조건 충족 후 신청 가능, 혜택 보장 아님 |
| v000008 | complimentary | SVG | high | 빵은 무료 여부 표현 불가 | concept: 호텔 포함 식사 vs 유료 식사 |
| v000009 | mandatory | text | high | 의미 직접 노출 | concept: 선택과 의무 대비 |
| v000010 | inventory | SVG | high | 상자만으로 재고 목록 의미 부족 | illustration: 보유 수량 및 목록 |
| v000011 | reimburse | SVG | high | 카드와 화살표는 환불·송금과 혼동 | concept: 개인 선결제 후 회사 상환 |
| v000012 | renovate | SVG | medium | 도구만으로 개조 결과 불명확 | illustration: 동일 로비의 보수 전후 |
| v000013 | allocate | SVG | high | 조직도와 자원 배정 혼동 | concept: 한정 자금 배분 |
| v000014 | waive | SVG | high | 금지 표시와 면제 혼동 | concept: 부과 예정 수수료가 면제됨 |
| v000015 | expedite | SVG | high | 빠른 운송과 처리 기간 단축 혼동 | concept: 처리 단계 동일, 기간 단축 |
| v000016 | adhere | SVG | high | 체크리스트만으로 준수 불명확 | text-only: 지침을 따르는 문맥; 물리적 의미 별도 |
| v000017 | prospective | text | high | 현재 고객이 아님을 단정할 위험 | text-only: 장래 고객 가능성, 계약 보장 아님 |
| v000018 | discrepancy | SVG | high | 두 문서의 붉은 선 차이 불명확 | concept: 동일 항목에 다른 수치 |
| v000019 | contingent | text | high | 조건이 유일한 필요충분조건처럼 보일 수 있음 | concept: 승인 전 보류, 승인 후 진행 가능 |
| v000020 | stipulate | SVG | high | 서명과 조항 명시 혼동 | text-only: 계약 조항에 기한 명시하는 문맥 |
| v000021 | commensurate | text | high | 균등/정확한 비례로 과해석 가능 | text-only: 경력 수준에 적합한 급여; 동일 수치 아님 |
| v000022 | rectify | SVG | high | 체크 표시만으로 오류 수정 불명확 | concept: 오류 전후 비교 |
| v000023 | mitigate | text | high | 위험 제거와 완화 구별 필요 | concept: 잔여 위험이 남는 비교 |
| v000024 | prerequisite | text | high | 필수 조건과 충분 조건 혼동 | concept: 다음 단계에 필요한 선행 요건 |

## Phase 2 research addendum — 2026-12-02 / preview.2
This addendum supersedes the preliminary selection directions above; original audit retained for traceability. See [RESEARCH_POLICY.md](RESEARCH_POLICY.md) for evidence, six-axis rubric, vetoes, exposure and experiment protocol. The new research object in visual-map.json is authoritative for provisional selection; legacy recommended/direction and original 24 word fields remain historical, unchanged. Each sense anchor is a legacy collocation, not a new ID or a verified dictionary sense. 15 priority candidates, 5 experimental candidates, 4 text-only (available, adhere, prospective, stipulate). commensurate is experimental, not exact proportionality. Existing 8 SVGs are retained for controlled prototype comparisons, not approved assets. Direct answer labels and synonyms in several assets are Phase 3 blockers; the next assets must remove them, retain only neutral necessary labels, and be validated for semantics and accessibility. No claim of long-term benefit from a visual score. The gallery now rejects missing research, blockers, text-only and unexpected asset status; learning and post-reveal only, text always retained. All 24 releaseEligible=false, pending 04 and independent QA. No scheduler or production changes.

## Phase 3 addendum — preview.3 (2026-12-02)
Versioned candidate assets now in assets/phase3; original assets remain unchanged. Candidate status phase3-candidate only; no releaseEligible entries. Explicit actor labels retained for reimbursement and approval branches (not direct target/synonym labels); numeric amounts are fictional examples. Non-color marker on second inventory item. Flat vector style is a design decision, not empirically superior. Read PHASE3_QA_HANDOFF.md for mock/Chromium fixture checks, source limitations and integration HOLD. Historical directions and prior research addendum preserved. No new words or production changes.
