# UX-01-MOTION — v0.1.0
ADR-009 독립 시제품. 운영 릴리스와 무관. 기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84.
## 디자인
브랜드 #000000/#CCFF00, 학습 #F5F5F7. 분석 전체 dark. 시스템 폰트, 최대 560px, 여백 16/24px, 카드 radius 24px, 입력 16px, 터치 최소 44px, safe-area inset. 탭 aria-current, 북마크/필터 aria-pressed, 진행률 role=progressbar, 상태 aria-live, 초점 표시. 색상 외 텍스트/기호 사용.
## 모션 토큰
| 대상 | 시간 | easing/상태 |
|---|---:|---|
| 버튼 press | 120ms | cubic-bezier(.2,.75,.25,1); scale .97; disabled 무반응 |
| 화면/카드 진입 | 240ms | 같은 곡선; opacity .55→1, Y 7→0px; 이전 DOM 제거 |
| 배경/버튼 색 | 160ms | ease |
| 북마크 | 200ms | 같은 곡선; scale 1→1.12→1; aria-pressed 즉시 갱신 |
| 정답 | 200ms | 진입 모션; 실제 답/평가 UI 즉시 렌더, 답 제목으로 초점 |
| 진행률 | 280ms | 같은 곡선; 동일 단계 내 이전 폭→새 폭, 단계 전환 시 초기화 |
| 완료 체크 | 360ms | 같은 곡선; SVG stroke dashoffset 100→0; 텍스트/홈 버튼 즉시 표시 |
OS prefers-reduced-motion 및 시제품 설정: animation/transition/transform 제거. JS timer에 동작을 의존하지 않음. 연속 전환 시 이전 DOM 제거; 외부 로고 오프닝/부팅 변경 없음.
## 통합 계약
스키밍(알고 있음/학습 선택)→연상(다음 카드)→기억 확인(공개 후 이진 평가). 단계 경계 이전에만 undo, pause/resume, 북마크. 합성 8개 샘플 및 메모리 상태만 사용. 예시 통계/복습 대기는 단순 mock으로 실제 시간 스케줄러 또는 FSRS가 아니다. 이미지 대신 텍스트 연상 단서 선택. 발음/실제 삽화/백업·복원/오프닝 버튼은 독립 시제품에서 생략하거나 안내로 대체.
운영 통합은 별도 승인: 최신 안정화 runtime에서 렌더링과 CSS만 포팅, 기존 안정 ID/저장 계약, 실제 기록·복습 계산, 발음, 삽화, 백업/복원 및 오프닝/부팅 유지. mock 상태/카탈로그/평가 함수 이식 금지. 실제 store commit 성공 후 다음 카드 및 완료 표시, 실패 시 기존 복구 UI 유지. 현행 운영 학습 로직/기록에 대한 회귀, WebKit/iPhone, safe-area 및 VoiceOver 검증 후 승인. 새 CSS는 범위 격리하고 초기 화면/복구 UI에 전역 override 금지.
## 로컬 실행
PROTOTYPE.html 단일 파일을 브라우저에서 열거나 해당 디렉터리만 로컬 HTTP 서버로 제공. 운영 Pages origin에 올리지 않는다. 새로고침 시 초기화. GitHub 파일 뷰는 소스이며 실행 preview가 아니다.
