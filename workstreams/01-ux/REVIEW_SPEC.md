# UX-01 v0.2 — 검토·통합 계약
2026-12-01 · ADR-009 REVIEW_TASK. 기존 v0.1.0 디자인 및 모션 토큰 유지. 기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84, 원형 0bc6b8ea225bad4cc9da17440044985075a0bfd5 / blob 825b6283e63ce97dd89e3478120aa47174edca0f.
## 입력/레이아웃 보완
- renderEpoch으로 이전 DOM의 포인터 입력을 거부, pointercancel 초기화, 연결된 활성 버튼만 수락. 반복 Enter/Space default 방지. 카드 진행·공개·취소·시작·재개·완료 클릭은 즉시 1회 처리 후 280ms 최소 재입력 간격 및 click detail>1 거부. 다음 카드로 같은 위치의 연속 터치가 넘어갈 위험 완화; 고정 280ms는 초기 안전값이지 학습 최적값 아님. 모션 on/off 동일한 입력 정책. 의도적 매우 빠른 입력도 거부될 수 있어 향후 실제 사용성 검토. 북마크는 독립 토글.
- pause 이후 undo 폐기, 기존 단계 경계 undo 금지 유지. 정답 공개는 활성 review에서만. 검색 결과 aria-live 갱신.
- rem 텍스트, 입력 경계 #767680, nav 실제 높이 기반 본문 여백(ResizeObserver), 좁은 화면 카드 패딩, 좁은 세로 높이에서 정적 nav. 학습 버튼 일반 흐름으로 하여 좁고 큰 글자에서 겹침 방지. 원형 대비 패딩/하단 메뉴 폭/버튼 위치 일부 차이는 안전성 개선 목적. 120/160/200/240/280/360ms 토큰과 팔레트 유지.
- 브라우저 자동화의 200%는 root font-size 32px 모의이며 iOS Dynamic Type/브라우저 zoom/VoiceOver 검증을 대체하지 않음. 계산 대비는 표시 텍스트와 불투명 배경의 정지 상태 표본; 실제 모든 시각적 상태, placeholder, 그래프 비텍스트, 모션 순간, 실기기 WCAG 적합성 보장 아님.
## UI 확장 계약 제안 (구현/스키마 변경 아님)
docs/product-roadmap의 PRODUCT_ROADMAP.md를 확인했다. TOEIC 우선 유지. 수능/TOEFL은 미래 별도 승인.
```ts
type ExamKey = string; // 등록된 카탈로그에서 부여; 초기 운영 TOEIC만
type Goal = { kind: 'score'; value: number; scaleId: string }
          | { kind: 'grade'; value: string; scaleId: string }
          | { kind: 'studyCount'; value: number };
type ExamPresentation = {
  examKey: ExamKey; label: string; catalogVersion: string;
  goalOptions: readonly Goal[]; goalLabel: string;
  dueDateISO: string | null;
  dailyNewLimit: number; // 표시/설정, 스케줄 계산은 엔진
};
type StudyCardVM = {
  cardId: string; headwordId: string; senseId?: string;
  examKeys: readonly ExamKey[];
  headword: string; ipa?: string; partOfSpeech?: string;
  answer?: { meaning: string; collocations: readonly string[];
    examples: readonly { text: string; translation?: string }[]; visualRef?: string };
  bookmarked: boolean; mode: 'skim'|'learn'|'review'; revealed: boolean;
  sessionId: string; position: number; total: number;
  revisionToken: string; // store/engine 발행, UI에서 추측 금지
};
type AssessmentIntent = { sessionId: string; cardId: string;
  revisionToken: string; intentId: string; choice: string };
type ApplyResult = { kind: 'committed'; next: StudyCardVM | null; summary?: SessionSummary }
  | { kind: 'rejected'|'uncertain'|'blocked'; reasonCode: string };
type SessionSummary = { processed: number; examKey: ExamKey; completed: boolean };
```
화면 입력은 ViewModel 및 이벤트 콜백, 실제 일정/목표 제약·점수 범위·시험 분류는 데이터/엔진 제공. 시험별 카탈로그 membership과 공통 sense/cardId 구분. 동일 기억 과제 여부는 03/04 계약으로 정하며 단어 문자열로 합치지 않음. TOEIC 990 범위와 10점 step은 기존 설정 유지; 수능 등급/TOEFL 점수 척도는 공식 자료 확인 후 별도 registry, 지금 척도/시험 선택 UI 구현 없음. 홈/라이브러리/분석은 examKey별 표시 모델, 날짜·진도·분모·지표 단위를 명시. 교차 시험 합산/정확도 임의 추론 금지. 시험별 진도 및 공유 카드의 중복 집계 정책은 엔진 결정. 로그인/서버/신규 데이터 필드/마이그레이션 없음.
## 운영 통합 승인 이후
- 최신 승인 runtime과 ADR-008 안정화 상태를 다시 읽고, 디자인 CSS를 scope(.vocab-ui 등) 격리; boot/recovery/02 opening의 CSS와 lifecycle 침범 금지. 모션 토큰은 MOTION_SPEC 유지, 실패 시 정적 화면. 기존 저장/ID/학습/발음/삽화/백업/복원 기능 그대로 연결.
- UI는 viewModel만 표시. 데이터 상태의 소유자는 검증된 store/03 엔진. 동기화/commit pending 동안 같은 sessionId/cardId/revisionToken의 모든 입력 경로를 잠그고 idempotency/expected-revision 검증; 280ms UI guard만으로 저장 안전을 보장하지 않음. 결과 committed 이후 새 모델 렌더/완료. rejected는 메시지+현재 모델, uncertain/blocked는 저장 추가 시도 금지 및 기존 보호/복구 UI. 늦은 completion은 epoch 및 store 보호 규칙으로 차단; timeout을 쓰기 취소로 오인 금지.
- 실제 UI 구성 시 createElement/textContent/안전한 속성, 데이터 URI/URL allowlist, delegated data-action allowlist, CSP 호환 외부 신규 스크립트 없는 빌드 또는 승인된 로컬 모듈. 시제품 innerHTML 및 mock state를 그대로 이식하지 않음. 운영 UI 설정 저장(동작 줄이기)은 스키마 승인 별도. OS reduced motion 우선; 현재 prototype은 메모리 설정뿐.
- 03 평가/세션/통계, 04 stable ID 및 membership, 05 시각 자료 visibility와 alt 계약은 문서 제안에 한정. 정답 공개 이전 의미/연어/삽화 누출 금지.
- 실기기/iOS, 양 엔진, 실제 commit 성공/실패/중복/중단·복귀, 데이터 및 앱 전체 회귀 통과 후 별도 승인. main/운영/타 작업 변경 금지.
