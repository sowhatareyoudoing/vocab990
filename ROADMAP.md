# ROADMAP — 개발 순서 및 완료 기준

## 48시간 / 7일 집중 개발 계획 — 00-3 (2026-12-03 KST, 설계 제안)
사용자 요청: 기존 승인 업무는 계속하며 2일, 최대 1주일 내 가능한 최대 완성도를 달성하는 효율 설계. 목표 12/5 핵심 통합 QA 후보, 12/8 가능하면 심사 제출, 12/10 제출 가능 후보/심사 결과 대기. 일정은 목표/timebox이지 실측 예측이나 보장 아님. 기존 승인/권리/안전/출시 조건 변경 없음. 기존 ACCELERATED_DELIVERY.md(328874f4...) 원칙을 최신 상태에 적용. Full 4,000 final-QC, 3 login providers and App Store approval within 7 days not evidenced. Production V3.4.1 remains intact, V3.5.0 HOLD, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63. No actual implementation/branch merge/deploy or scope change authorized by this proposal.
- Workstream critical path: (1) 06-2 isolated runtime/date/statusbar/PWA safety, (2) 03 FSRS persistence closure or existing stable scheduler retained in initial candidate, no forced migration, (3) L00 actual legal/independent sources and reference readiness; L01 remains frozen until approved, (4) 00-3 single integration owner with verified components only (01/02/05 frozen assets, private originals only allowed test, static fallback if unverified), (5) parallel iOS build feasibility/privacy/store prerequisites and identity design as separate proposed task, (6) exact integrated candidate and one consolidated device QA then explicit release decision. No blind branch merges; single writer for shared index/sw/data-safety; independent tasks use separate branch/paths and base SHA. Already approved tasks continue; held tasks not reopened here.
- D0-R observation from actual CI47127223720 job144326861465, exec c3be76ab7e03f529af339817e2579d8a6d8bb137: 4 requests; 3 HTTP200 valid Wiktionary responses, exact revision metadata30/30; first Commons HTTP200 API cirrussearch-too-busy-error, STOP, CI FAILURE, Commons0, rights HOLD, actualUseApproved=false. Preserve partial results, no retry/automatic approval, await L00 report. Consider per-license family shared review + item-level exceptions, evidence lineage and exact per-slot provenance, permitted metadata/cache reuse; actual rights and reference require separate gates. Avoid another broad 163-source sweep or more synthetic engine development; first matched 30/35 pilot under unchanged requirements, measure end-to-end accepted throughput incl independent review and corrections. Then if separately approved parallel disjoint batch proposals with frozen IDs and common criteria; reviewer cannot independently certify own work; uncertainty quarantined. 4000/2=2000 accepted/day or ceil(4000/7)=572/day required from zero, not demonstrated. No new IDs or content release until authorized.
- 0–4h exact baseline/owner/path matrix, outstanding release blockers and fixture evidence, prepare reproducible candidate and iOS prerequisites in parallel; 4–16h fix only release-blocking issues and assemble verified component deltas, prepare focused QA; 16–32h integration and failure-path regression, backup/restore, update/offline, accessibility, existing record preservation; 32–48h candidate freeze, one full applicable CI per exact runtime SHA, consolidated isolated iPhone QA, evidence/decision; blocked components retain existing functionality, no unverified feature advertised. Day3–5 native build/sign/TestFlight/rights-cleared minimum meaningful content, privacy/support/store assets and account scope if approved; day6–7 reserve for actual device defects/submission/review. Apple prerequisites (membership, compliant Xcode/macOS runner, signing, App Store Connect, privacy, minimum functionality, actual approved content) not verified as ready. Proposed fastest release is local guest app with existing safe features, account/cloud + all 4000 deferred ONLY with user agreement; full target still preserved. Apple/Google/Kakao scope remains user's stated requirement until approved re-sequencing. App Review goal 50% <24h and 90% <48h, not guaranteed approval: https://developer.apple.com/help/app-review/after-submitting-for-review/review-status/ ; guidelines https://developer.apple.com/app-store/review/guidelines/ .
- Efficiency policy proposal: one bounded approval per workstream covering explicit multi-step design/implementation/test/report, stop at real gate or scope change; no report-only CI, no identical reruns unless documented flake or changed runtime/environment/coverage; impacted tests while developing, full mandatory regression for exact candidate, never reuse stale PASS as new candidate PASS. Preserve FAIL/NOT RUN. Compact status (base/execution SHA, changed paths, CI, FAIL/HOLD, next action) in GitHub; coordinator fetches evidence instead of asking user to copy all reports. No change to existing CI policy yet. Existing approved scope only; release authority and external rights never delegated automatically. No background or auto cross-chat control; users initiate work in active conversations, already launched permitted CI can complete independently.
- User decisions needed only for actual changed scope/cost/accounts/production release and real device/credentials where necessary; no exhaustive human lexical review assigned to user. First 100 not mandatory if quality/meaningful content gate demands more; no reduced quality or misleading claims. If blocker persists at timebox, produce isolated QA candidate or truthful HOLD and resume on next explicit request. 2d full 4000 + 3 login + store approval cannot be represented as credible promise.

## ADR-028 — Phase C 최종 종료 및 제한적 D 준비 승인 (2026-12-03 KST)
C1 49d05c388f0185c852786664f07c3e29c9796aec, C2 1e0e8cc0bf32b9a3b07e9c1d803b2490320494f3, C3 834e7388934e74941b3f6c9499c2a72d5a97aac1, C4 f5bf50fbeb87a3a3a2a9c7dff3f96e62904c56af 모두 COMPLETE WITH HOLD. C2 163/163 HOLD, actual use 0; C3 500/616, 6 synthetic-only/167 historical-link not admitted/443 no-direct-link, WordNet 497 words/613 slots CMU500/616 candidate only. C4 coordinator fetched report, contract, source review, JSON at frozen commit 8b4713d7275a414506375ed7048c703fe2a207f6 and final head; JSON equality, all 5 input blobs exact, 30 unique words/35 unique slots, six cells each5, all sibling slots/POS/grades/B2 class/candidate counts match C3, B2 6/15/14, all six B2 and three WordNet gaps included, legacy8 (ID0 valid), four proposal refs, T8/U26/W1 1, WordNet32/35 and CMU35/35 candidates, 35/35 HOLD/NOT_RUN. Four new C4 files only; frozen sample blob b2f96f420a3a7f4c8f303a69249b93a79de35934. C4 selection algorithm independent rerun, raw source files possession/hash, exact source/entry rights, actual lexical QC and independent reference not verified. C4 bounded research English Wiktionary, GCIDE0.54, Moby Pronunciator II, Commons/Lingua Libre and 18 context candidate URLs remain HOLD, no new source approved.
Decision: Phase C closes with unresolved rights retained. Approve D preparation only (D0 coordinator label): L00 exact sample-specific source/version/locator/lineage/rights and minimal permitted evidence/reference plan, metadata-only, no body/recording acquisition or actual review, request explicit per-use approvals; prioritize Wiktionary and independently originating pronunciation/context candidates; if rights/independence gaps unresolved mark INCOMPLETE, no repeated broad investigation. Conditional A existing 30/35 metadata only. Request C now approved limited L01 technical read-only resolver/evidence binding validation/metadata packet extension and synthetic negative tests + frozen regressions on separate branch from f5bf50f, no modification to B2/frozen Phase B/ADR027/runtime, no real source admission/production delta/apply/ID assignment, no new dataset downloads/paid API/external transfer. Scope minimal, preserve all existing pins and failure logs, report exact SHA/CI. D actual paired lexical evaluation and reference content freeze require separate approval after technical/rights readiness; E NOT RUN, F-H unapproved. Main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63, ADR027 31ef6c6563be2b7298d4454601081d5c1897c554 unchanged. Existing ADR029 HOLD unchanged.

## 어휘 생산 개선 게이트 — ADR-028
2026-12-03 KST | 00-2 총괄 | 사용자 동의에 따라 ADR-028 독립 반자동 어휘 생산 엔진 pilot 승인; ADR-027 일시 보류. 적용/출시/확장 미승인.
A baseline/권한·데이터 동결, B 독립 deterministic pipeline, C 출처별 이용 권리, D 30개 기존 후보 pilot, E 동등 QC·효율 비교 및 총괄 보고 승인. F first100/G existing500/H 1000→2000→4000 전환/확장은 별도 승인. 최초 출시 수량 미확정, 정확성/기존 계약 보존. [명세](https://github.com/sowhatareyoudoing/vocab990/blob/0bab44aceb418c61e8b6cc1c37a7a5e27196b07a/workstreams/04-vocab/ADR028_LEXICAL_ENGINE_TASK.md).
---


## 어휘 개발 최신 우선순위 — VOC-04
2026-12-03 KST | 00-2 총괄 | ADR-026 부분 연구 종료 인정, ADR-027 독립 출시용 QC 재개 승인. 운영 통합/출시 미승인.
실제 기출/범용 NLP 연구 장기 보류, 출시용 어휘 QC 우선. 첫100→기존500 전수 검수 및 선정 방법론 개선을 ADR027로 승인; 이후 1000→2000→4000은 이전 단계 품질/권리/회귀/ID 계약 검토 후 별도 승인. 최초 출시 수량 및 일정 미확정. 수량 강제/기존 기준 완화 금지. App Store 저작권/상표·마케팅 주장 검토, 기출 통계 null. [ADR027](https://github.com/sowhatareyoudoing/vocab990/blob/41dcf7b4f93c5aa0891d23c12e8d788836a4564f/workstreams/04-vocab/ADR027_VOC04_RELEASE_QC_TASK.md).

---


## 최신 목표 — TOEIC 전용 App Store 출시
2026-12-03 KST | 00-2 개발 총괄 | 사용자 명시 방향 승인, 세부 기술 설계 제안·구현/비용/병합/배포 미승인.
수능·TOEFL 개발 제외(이전 장기 확장 방향은 이력). Android 신규 범위 아님. 기존 V3.4.1 운영, V3.5.0 HOLD 유지. 아래는 순서 및 게이트, 확정 출시일 아님.
1. V3.5.0 안정화: ADR-025, 날짜 입력, PWA/아이콘 위험, exact candidate 회귀. 기존 승인 범위 유지.
2. 병행: FSRS-6/IndexedDB 정합성·잔여 검증, Catalog 500 언어 품질 및 권리, 필요한 삽화. 합성 결과를 실사용 효과로 과장하지 않는다. 승인 원본 영상은 별도 게이트; 출시 필수 범위에 강제 포함하지 않음.
3. V3.6~3.7: 검증된 학습 엔진/콘텐츠 단계 통합, 기존 기록 보호, 오프라인/접근성/실제 기기. 4,000개 장기 목표이며 최초 제출 수량 미확정.
4. iOS 기술 사전 검토(문서 설계만 우선): 기존 PWA 자산 재사용/Capacitor 등과 네이티브 대안 비교; 단순 원격 웹사이트 포장 지양(Apple 4.2). Xcode/macOS 빌드·서명 환경 확보 방안(호환 Mac 또는 macOS CI), 기존 Windows 도구 최대 활용. 앱과 기존 Safari/PWA의 저장소가 동일하다고 가정 금지; 명시적 백업/이관/복원 설계. 승인 후 별도 브랜치 시제품.
5. 핵심 앱 안정화 후 계정 및 보안: Apple/Google/Kakao 로그인, 가입·로그아웃·탈퇴·연결해제·재인증, 공급자 고유 subject 기반 내부 ID, 이메일만으로 자동 연결 금지. 게스트 학습과 선택적 동기화는 총괄 제안. 동기화 채택 시 계정별 권한·충돌·오프라인 이벤트·삭제 전파·이관 동의·복원 시험. 서버/SDK/비용 별도 선택 승인.
6. 출시 준비: TestFlight, 개인정보 처리방침·App Privacy·필요 privacy manifest/SDK·연령 등급·지원 URL·심사 접근·상표 및 콘텐츠 권리 확인, 보안/성능/실제 기기 시험, App Store Connect 제출. Apple Developer Program 연 US$99(현지 가격 확인), 결제 별도 승인. 심사 결과·기간 보장 금지.

### 출시 보안/심사 설계 기준 (총괄 제안, 구현 미완료)
Apple 4.8 제3자 로그인 사용 시 규정에 부합하는 동등 로그인 제공(Apple 로그인 채택 방향), 5.1.1(v) 불필요한 로그인 강제 금지 및 앱 내 계정 삭제, 4.2 최소 기능성. Apple 토큰 취소 및 각 공급자 연결해제/서비스 데이터 삭제. 공식 SDK 및 지원되는 OAuth/OIDC 흐름(공용 네이티브 OAuth 클라이언트 PKCE, state/nonce 지원에 따라 적용, redirect 검증), 백엔드 ID 토큰 서명/issuer/audience/expiry 검증. 자격증명 Keychain/서버 비밀 저장소, 공개 저장소·localStorage 토큰/서버 키 금지, HTTPS, 최소 권한/계정별 접근 제어, 토큰 만료·폐기·재사용 방지, 세션 관리·rate limit, 민감 로그 제거, 의존성/권한/백업 복원 감사, 타계정 접근·토큰 위조·계정 탈취·삭제·복구·공급자 장애 테스트. 개인정보 최소 수집, 보유/삭제 정책, 적용 법률 및 국외 이전 여부는 실제 서비스/출시 지역 확정 후 검토. 출시 직전 최신 심사/SDK 요건 재확인.
공식 근거(2026-12-03 확인): [Apple 심사](https://developer.apple.com/app-store/review/guidelines/), [계정 삭제](https://developer.apple.com/kr/help/app-review/guideline-reference/5-1-1-account-deletion), [개인정보](https://developer.apple.com/app-store/app-privacy-details/), [멤버십](https://developer.apple.com/help/account/membership/program-enrollment), [Xcode](https://developer.apple.com/xcode/system-requirements), [제출](https://developer.apple.com/app-store/submitting/), [Google 백엔드 인증](https://developers.google.com/identity/sign-in/ios/backend-auth), [Kakao iOS](https://developers.kakao.com/docs/ko/kakaologin/ios), [RFC 8252](https://datatracker.ietf.org/doc/rfc8252/). 세부 요구의 실제 적합성은 구현 후 검증.

---


## 2026-12-03 KST — 현재 총괄 로드맵 (문서 전용)
작성·갱신: 2026-12-03 KST | 담당: 00-2 개발 총괄 | 승인 상태: 사용자 지침 23–27에 따른 문서 관리 구현, 운영 통합·main 병합 미승인.

V3.4.1 운영 유지 → V3.5.0 UI·UX 및 안정화(HOLD) → V3.6.0 학습 시스템 → V3.7.0 어휘·콘텐츠 → V4.0 종합 완성도·보안. 버전 범위는 검증 결과에 따라 조정하며 출시일 확정 아님.
우선순위: ADR-025 안전한 단일 QA 배포/최소 iPhone 검증, ADR-017 잔여 계측 및 독립 QA, Draft PR #3 검토(미병합), 어휘 검수·권리 확인, Windows 재개 후 Codex Phase 3, 정확한 통합 후보 검증. V3.5.0에 영상·FSRS·삽화·신규 어휘 강제 포함 금지. 기존 결함은 [KNOWN_ISSUES](KNOWN_ISSUES.md).
영구 지식 관리(KM-001): 4개 신규 문서 및 기존 4개 보완; AGENTS.md/공통 CI는 ADR-023 담당. 문서 전용 독립 브랜치, 병합 미승인. 운영 코드 및 진행 중 개발은 보존. 장기 수능/TOEFL 확장은 [기존 장기 로드맵](https://github.com/sowhatareyoudoing/vocab990/blob/1d37f00436aac836eb4bb19b8332218997cf25e4/PRODUCT_ROADMAP.md) 참조; 신규 시험 구현·계정/비용 도입 승인 아님.

---


문서 기준: 2026-12-02 (KST) · 운영 V3.4.1 · 출시 커밋 e19e4a8e3b5300d8e8853c403e32cb64c379b3dc

ADR-011 V3.4.1 정식 출시 및 사용자 운영 핵심 smoke 확인. BUG-PWA-001 P0 OPEN, 정확한 릴리스 한정 차단 해제. 후속 통합 별도 승인. 이전 ADR은 역사적 기록.

이 순서는 제안이며 확정 일정/완료율이 아니다. 데이터 손실 예방(P0)을 신규 기능보다 우선한다. P0=안전/릴리스 차단, P1=핵심 학습, P2=개선, P3=선택 실험. 상태: 완료(검증 범위 명시), 예정, 진행, 차단.

| ID | 우선순위 | 작업 | 상태 | 완료 조건 |
|---|---|---|---|---|
| M0 | P0 | 관리 문서 9종 | 완료(문서 반영 확인) | 소스 기준 기록, 문서만 변경 확인 |
| DATA-01 | P0 | 영구 ID 및 legacy 매핑 설계 | 완료(ADR-006) | 0~23 매핑 고정, 재정렬·추가 후 동일 단어 기록 유지 |
| DATA-02 | P0 | 백업 스키마/마이그레이션 | 완료(ADR-006) | 손상/구버전/미래버전 안전 처리, 원본 보존 및 복원 시험 |
| QA-01 | P0 | 테스트 기반 | 완료(ADR-011 최종 193/193 PASS) | 시간 고정 스케줄/저장/세션/경계값 테스트 + 브라우저 smoke |
| QA-02 | P0 | PWA 캐시/업데이트 | V3.4.1 안정화 및 QA/운영 핵심 확인; 장애 추적 유지 | 이전 버전→신규→오프라인→재실행 시 데이터 유지 |
| BUG-PWA-001 | P0 | 정식 PWA 첫 실행 검은 화면 | OPEN: 방어 개선/회귀 및 실기기 확인; 원인 미확인 | 비파괴 진단 및 재발 추적, ADR-011 정확한 릴리스만 차단 해제 |
| ARCH-01 | P1 | 데이터/스케줄러/저장/UI 분리 | 예정 | 기존 결과 동등, 회귀 테스트 통과 |
| LEARN-01 | P1 | 회상 이벤트 로그 및 지표 정의 | 예정 | 중복 없는 이벤트, 신규/복습 구분, 기존 집계 보존 |
| LEARN-02 | P1 | FSRS 평가/도입 | 예정 | 버전 고정, 라이선스, 기준 비교/마이그레이션/롤백, 일정 재현성 |
| LEARN-03 | P1 | known 재검증 및 재학습 개선 | 예정 | known도 선택적 재검증, 세션/복습 부하 정책 검증 |
| VOC-01 | P1 | 24개 샘플 품질 검수·스키마 검증기 | 예정 | 중복, IPA, 뜻, 예문, 출처, ID 검사 |
| VOC-02 | P1 | 검수 단어 확장 | 예정 | 100→500→1,000→약 4,000개 단계별 검수 및 성능 게이트 |
| UX-01 | P2 | 디자인 토큰/아이콘/분석 다크 통합 | 예정 | 접근성/화면/브랜드 일관성 확인 |
| ANA-01 | P2 | 학습 분석 고도화 | 예정 | 실제 관측 회상률·복습 부하·신규 수, 표본수 표시 |
| BUG-UI-001 | P2 | 시험일 입력창 레이아웃 | 완료(V3.4.1 QA 실기기 확인) | iPhone 카드 경계, 날짜 선택 정상 |
| BUG-UI-002 | P2 | 백업 복원 확인 줄바꿈 | 완료(V3.4.1 QA 실기기 확인) | 확인 내용 가독성 및 취소/복원 동작 유지 |
| UX-01-MOTION | P2 | UX-01 전역 모션 디자인(오프닝 제외) | 01번 설계 승인 | 접근성/reduced motion/저장·학습 회귀 없음, 실제 기기 성능 |
| UX-02 | P3 | Blender/영상 오프닝 실험 | 분리 브랜치 진행 | fallback·용량·iOS 재생·프레임·권리 검증 |
| SYNC-01 | P3 | 기기 간 동기화 타당성 | 예정 | 개인정보/충돌/비용 검토, 승인 후 개발 |

## 순서 및 의존성
DATA-01/02와 QA-01/02를 먼저 설계하고 함께 검증 → ARCH-01 → VOC-01/02 및 LEARN-01 → LEARN-02/03 → ANA-01. UX-01/02는 별도 브랜치로 병행 가능하되 데이터/학습 흐름 회귀 금지. 4,000개 전량 생성보다 정확성·저작권·ID 보존이 우선. 앱 점수 개선은 보장하지 않으며 장기 회상 성과를 별도 평가.

## 차기 목표 V3.4.0 — 데이터 보호 및 안정화 (ADR-001)
00번 승인 범위: 06번 feature/data-safety에서 DATA_SAFETY_SPEC.md 및 QA-01 기준 테스트/CI/fixtures 구축. 실행 파일 변경은 후속 승인. 상세 설계 및 구버전 ID 조사 → 기준 테스트 → DATA-01/02 동시 활성화 및 검증 → QA-02 → 통합 회귀·별도 시험 배포·실제 iPhone 검증 → main 배포 승인. V3.3.9 유지. UX-02(feature/ux-02-cinematic-opening)는 시안 병행, 앱 통합은 P0 우선 및 공유 파일 협의; 후속 릴리스 가능. ARCH-01/FSRS/대량 어휘는 P0 이후. 정식 버전/일정은 검증 후 확정. 상세 승인 조건 PROJECT_STATUS의 ADR-001 참조.

## ADR-002 — 구현 단계 승인
06번 보고 기준 fecd99e: 14개 커밋, 13개 파일, 실행 파일 무변경. 기준 CI run 46607319420 성공 확인(5개 결함 재현은 안전성 FAIL). 상세 명세 보완 및 lockfile/npm ci → DATA-01/02 동시 구현 + 신규 안전성 assertion/브라우저 시험 → QA-02 → 별도 HTTPS 시험 배포 검토 → 실제 iPhone Safari/PWA → 00번 통합/배포 승인. 승인 세부 계약은 PROJECT_STATUS의 ADR-002. P0 모두 미완료. main V3.3.9 유지, UX-02 별도 브랜치, FSRS/실제 대량 어휘/IndexedDB 보류.

## ADR-003 — PWA 안정화 및 실제 기기 시험 준비
127973a 후보 구현 검토. CI 46613890624 PWA Chromium FAIL/WebKit PASS, 일반 시험 PASS. 원인 진단 및 양 엔진 PWA 회귀 → 전체 CI 성공 확인 → 격리 고정 HTTPS 시험 origin에서 기준 V3.3.9/후보 순차 시험 배포(총괄 확인 후) → 사용자 iPhone Safari/PWA 검증 → P0 및 PR 병합/배포 별도 승인. 현 main V3.3.9. UX-02 독립 진행, FSRS 및 실제 데이터 확장 보류. 세부 조건 PROJECT_STATUS ADR-003.

## ADR-004 — 독립 iPhone 시험 승인
후보 95634d8, CI 46618835960 전체 64/64 PASS. 시험 패키지 artifact 15471736951 확인. 사용자 동의 후 고정 독립 HTTPS origin에서 baseline→candidate 수동 시험 승인; 실제 iPhone Safari/PWA 검증 및 총괄 최종 결정 대기. main V3.3.9 유지, PR 병합/정식 배포 금지. PROJECT_STATUS ADR-004 참조.

## ADR-005 — 최종 통합 및 최소 추가 검증
실기기 핵심 결과와 64/64 CI 인정. 동일 runtime 5파일 보존, 최신 main 문서 통합 충돌 해결, /vocab990/ 하위 경로 양 엔진 자동 검증, 최종 CI 및 PR mergeable 확인, QA 기기 복수 탭/화면 복귀 최소 시험, 운영 외부 백업 준비. P0 최종 완료/정식 배포 별도 승인. UI 결함 2건 V3.4.1 후보 분리, UX-01-MOTION 설계 승인, 02번 독립 유지. PROJECT_STATUS ADR-005 참조.

---

## 06번 개발 브랜치의 이전 시험 이력 (역사적 기록)
아래 기록은 당시의 상태이며 최신 승인 및 검증 상태는 위 ADR-004/005 및 후속 시험 보고를 우선한다.

06번 후속: DATA_SAFETY_SPEC.md와 초기 QA 구성 반영. 정상 8/8, 기존 결함 5/5 재현(안전성 FAIL), CI/Playwright/실제 iPhone 미검증. 전체 P0는 완료되지 않았고 실행 변경 후속 승인 필요. Node 직접 실행 기반 확인, lockfile 및 CI 재현성 확보는 미결. 자세한 증거 TEST_CHECKLIST 및 PROJECT_STATUS 참조.


## ADR-002 구현 검증 결과
DATA-01/02: 개발 구현, 44a59236 및 9e88faf 기준 일반 자동화 PASS; 후속 수정 재검증 및 실제 기기 gate 대기. QA-01: lockfile/npm ci, 33 신규 Node + 8 신규 browser PASS, legacy baseline 유지. QA-02: 구현 후보 있음, CI 46612073063 HTTPS PWA 0/2 PASS(Chromium timeout/cancel, WebKit reload FAIL); origin outage 진단 시험 추가, 최신 결과 미확정. 실제 iPhone 및 별도 HTTPS 시험 배포 미수행. P0 전체 완료/병합/정식 배포 금지.

후속 CI 46613356808(464d3a9): Node 기준 13/13, 신규 34/34(원본 확인 경계 추가 포함), 기존 브라우저 2/2, 신규 8/8, committed npm ci 및 문법 PASS. HTTPS PWA origin 단절 시험 WebKit PASS, Chromium은 waiting worker 확인 후 업데이트 적용 버튼 표시 20초 timeout FAIL. 로그에서 실제 실패 위치 확인(142524106454). 물리적 오프라인 emulation 실패 이력 유지. 후속 수정은 foreground에서 registration.waiting 재조회(3초 간격, 로컬 API/네트워크 요청 아님), statechange/foreground 및 활성화 전 최신 registration 확인. release marker v3.4.0-data-safety-3. 수정 후 CI 결과 확인 필요. 실제 iPhone 미검증/P0 미완료.


## ADR-003 자동화 게이트 결과
Chromium 설치 정체 진단 및 순차 본문 읽기 수정 CI 46617129594 SUCCESS. 정확한 릴리스 복구 및 patch 호환 추가 16d3f80 / CI 46618156421 전체 SUCCESS(신규 Node 37, 일반 browser 8, HTTPS PWA 4). 실제 hidden→visible, 물리 offline 및 iPhone NOT RUN. 시험 ZIP 생성(HOLD), 별도 Cloudflare origin 및 실기기 검증은 00 승인 후. P0 최종 완료/PR merge/정식 배포 금지. 세부 PROJECT_STATUS ADR-003 및 IPHONE_QA_PLAN.


## ADR-006 — V3.4.0 정식 출시 및 운영 검증 (2026-12-01 KST)

- 00번 총괄 [승인 의견](https://github.com/sowhatareyoudoing/vocab990/pull/1#issuecomment-7311376886): DATA-01/02, QA-01/02 및 P0 출시 전 검증 완료 인정, 조건부 정식 출시 승인.
- 승인 main 9e886351855bb21935c4b4239e55735afd1d0bd8, 후보 9831b68118c0b61b600df239cc26ccdf98afa5bd, 가상 병합 605e77418f7f4b2dc65c5ef1abcd20a63426e554. [CI 46644492395](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46644492395) 68/68 PASS(13+37+2+8+8), fail/cancel/skip 0. 하위 경로 HTTPS Chromium/WebKit 4/4. 실제 iPhone QA 다중 탭 및 PWA 복귀 사용자 시험 PASS.
- 사용자가 실제 사용 환경별 외부 백업 보유 및 구버전 앱/탭 종료 확인. 개인 백업 파일은 저장소에 등록하지 않음. PR #1 draft 해제 및 merge commit 2c8696b82f05e8f38ba540ffcfce0a44ec52019b; 승인 후보 대비 파일 diff 0. 실행 파일 5개 동일, release v3.4.0-data-safety-5, schema 2 / legacy24-v1.
- [Pages 46648418483](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46648418483) build/deploy/report SUCCESS; 운영 https://sowhatareyoudoing.github.io/vocab990/. 설정 API 접근 제한, 기존 build/deploy 로그로 main/root 소스 확인.
- [운영 응답 검증 46648832234](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46648832234) SUCCESS: HTTP 200 및 5/5 SHA-256 동일, slashless/index.html alias 2/2. 최초 46648601925는 5개 파일 일치했으나 QA 스크립트의 dot-segment URL 오류로 FAIL, 수정 후 성공. 검증 전용 qa/adr006-production-hash 브랜치는 main 미반영.
- 운영 iPhone 14 Pro Max / iOS 27.0.1(사용자 제공): 첫 실행 및 강제 종료 후 재실행에서 검은 화면(21:46~21:47) FAIL. [장애 기록](https://github.com/sowhatareyoudoing/vocab990/pull/1#issuecomment-7311653558). 기기 재시동 후 실행 성공, V3.4.0 및 기존 홈 화면 집계/일일 목표/시험일/재개 버튼 보존을 화면 및 출시 전 백업 화면과 비교 확인. 이후 북마크 유지, 비행기 모드 학습 1건 및 종료·재실행 후 기록 유지, 재연결 완료를 사용자 확인으로 PASS 기록. 실제 개인 JSON 전체 비교, 내부 SW/visibility 계측 및 운영 Safari 독립 smoke는 NOT RUN. 개인 기록 수치와 원본은 저장소에 기재하지 않음.
- 운영 배포 및 재시동 후 핵심 smoke 완료. 최초 실행 장애는 **BUG-PWA-001(신규 추적 ID 제안, 원인 미확인/재발 위험)** 으로 유지. 수정 완료나 무조건 정상 실행으로 해석 금지. 최초 FAIL 기록을 후속 PASS로 삭제하지 않음. 출시 전 P0 완료 인정 유지, 운영 장애 위험 수용/후속 우선순위는 00번 검토 요청.
- 추가 실행 코드 배포, V3.3.9 자동 롤백, 앱/저장소 삭제 금지. 재발 시 추가 쓰기 중단, 외부 백업 보존, 비파괴 진단, 총괄 보고 후 호환 수정 검토. V3.4.1 UI-001/002 및 UX-01-MOTION/UX-02는 분리 유지. 이번 문서 갱신은 runtime 무변경이며 Pages 문서-only 재빌드가 발생할 수 있음.


## ADR-007 — V3.4.0 정식 출시 인정 / V3.4.1 우선
운영 V3.4.0 유지, P0 출시 전 완료 유지. 신규 BUG-PWA-001 P0 OPEN, 06번 fix/v3.4.1-stability에서 분석/재현/설계 먼저 승인. BUG-UI-001/002 최소 패치 동일 후보 가능, 실행 변경은 후속 승인. 01번 모션 설계와 02번 독립 오프닝 병행, 03/04 연구·24개 검수만 가능. 신규 학습/대량 단어/실행 통합은 안정화 후. 상세 PROJECT_STATUS ADR-007.

## ADR-008 — V3.4.1 구현 승인
진단 8b7ec18 / CI 46653885237 11/11 취약 경로 재현, 실제 장애 원인 미확정. fix/v3.4.1-stability에서 부팅 방어·안전한 초기화/저장 중단·SW 안정화·UI 2건 최소 수정 승인. 기존 68+11 역사적 시험 유지, 후보 회귀와 신규 안전 시험, 새 release/hash 및 CI, 별도 실기기/배포 승인. main 운영 V3.4.0 유지. PROJECT_STATUS ADR-008 참조.

## ADR-011 — V3.4.1 출시 완료
정식 배포/서버 5/5 및 alias 2/2/사용자 운영 핵심 smoke 확인. BUG-PWA-001 P0 OPEN. 상세 증거 PROJECT_STATUS ADR-011. 후속 통합 및 신규 기능은 00 별도 승인.
