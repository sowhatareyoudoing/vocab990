# UX-01 / MOTION v0.2 — 후속 검증 보고
2026-12-01 KST · ADR-009 REVIEW_TASK · 운영 통합 HOLD.
## 기준 및 결과
기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84. v0.1.0 원형 0bc6b8ea225bad4cc9da17440044985075a0bfd5. v0.2 HTML 구현 commit 75a6fb6ae3e79debe0c74a09db007e89ed8c0da1. 최종 시험 후보 commit d91d9eb99d850c881da7f3c9a8579bf03ca1e000, Git blob 2c25f85f52e03d8592424b92a828b1f232e52d35, HTML SHA256 f9449d1831dbab3948f6148c68497559a34a158a1a2ca4fc9dead84e1ccf2d83. 브라우저 응답 body가 시험 파일과 동일함을 양 엔진 확인; 로컬 미리보기 blob 및 SHA256 동일. 보고서 자체 commit은 후속 외부 보고로 기록.
변경: PROTOTYPE.html, REVIEW_SPEC.md, ux.test.cjs, workstream-local package.json/lockfile, 허용된 .github/workflows/ux-prototype-qa.yml 신규 1개 및 본 REVIEW_REPORT.md. 기존 TASK/REPORT/MOTION_SPEC/REVIEW_TASK 보존. main 기준 비교 결과 운영 실행 5개/공통 package/workflow/다른 작업 파일 무변경. main 병합, 배포, 02/06 개입 없음.
## 구현
기존 브랜드/화면 흐름/모션 토큰 유지. 즉시 최초 입력, 280ms 최소 재입력 및 click detail 반복 거부, 렌더 epoch 검사, 반복 Enter/Space 차단, pause 후 undo 폐기, 활성 review에서만 공개. rem 글자, 입력 경계 대비, nav 실제 높이 여백, 420px 이하 낮은 화면 정적 nav, 학습 CTA 일반 흐름(겹침 방지), 검색 상태 알림. 280ms는 안전 설계 선택이며 학습 효과 최적값 아님; 의도적 고속 입력도 제한 가능. 실제 운영에서는 commit/revision/idempotency 기반 보호 추가 필수. 멀티터치 모든 경로/장시간 입력 경쟁 보장 아님.
## 실제 GitHub Actions
[최종 run 46667737229](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46667737229), head d91d9eb99d850c881da7f3c9a8579bf03ca1e000, job 142714220159. API 및 원본 job log 직접 확인: completed/success. Node 22.16.0, Playwright 1.56.1, Ubuntu 24.04, Chromium 141.0.7390.37, WebKit 26.0. branch-only push, contents read, pinned actions, 별도 workstream-local lockfile npm ci 및 설치 성공, syntax 성공. 격리 127.0.0.1 HTTP 실제 navigation, 응답 200/정확한 HTML body 비교, 외부 요청/실행 오류 0(각 시나리오). 두 엔진 각각 7/7 leaf PASS, 총 14/14 leaf; Node TAP 부모 2 포함 16/16 PASS, fail/cancel/skip 0.
| 시나리오 | Chromium | WebKit |
|---|---|---|
| 320/375/390/430px 전체 학습 흐름(각 4) | 4/4 | 4/4 |
| 빠른 두 번 터치·더블클릭·반복 Enter·단계 경계·stale pointer 재현 | PASS | PASS |
| 200% root font·가로 740×320·키보드 Tab/Shift+Tab | PASS | PASS |
| 7 화면 캡처·진행률 샘플·전환·OS/앱 reduced motion | PASS | PASS |
수평 overflow 및 활성 44px 터치, 검색/북마크/빈 결과/포커스, 목표/날짜, 스키밍/undo/연상/pause-resume/숨김/공개/오답·정답/완료 및 집계/취약 필터/리로드 초기화, 계산 텍스트 대비 포함. Chromium date focus trail exam→exam→exam→visual, WebKit visual 1회; 역방향 exam 확인. 입력 재현은 합성 pointerdown→render→click 테스트이며 실제 멀티터치 전체 검증 아님.
진행률 width 샘플(px, 약 65ms 간격): Chromium [0,69.9531,109.688,117.344,119.281]; WebKit [0,82.703125,109.015625,117.875,119.3125]. 실제 transition 폭 변화 관찰; FPS/장치 성능 측정 아님.
## 실패 이력 보존
[46666845343](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46666845343) head 1467e42b46896cd244a0379a986d1987d0303d91, job 142711030245, FAIL; [46667318153](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46667318153) head 4fd6511f96b9551e4087fd4a0c4f66351438226b, job 142712709610, FAIL. 양쪽 원본 로그 확인: Chromium 6/7, WebKit 7/7, leaf 13/14; 부모 포함 14/16 PASS, fail 2(실패 leaf 및 부모). 날짜 input에서 한 번 Tab으로 visual 도달 가정이 실패. 로컬 Chromium에서 날짜 내부 편집 구간 3회 후 4번째 Tab 도달 확인; 기존 후보 HTML 불변, 시험을 최대 6회 이내 exam 내부 또는 정확한 다음 버튼으로 이동 및 역방향 focus 검증으로 수정. 더블클릭 및 stale pointer 재현 추가. 삭제/skip 없음. 재시험 최종 16/16 PASS. 초기 artifact 15497081715/15498635734 보존(7일).
## 화면 증거 및 로컬 시험
[CI artifact 15498022305](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46667737229/artifacts/15498022305), API 확인: 579070 bytes, ZIP digest sha256:593cd67fbddea5aa38e00b10004d9283bc73d1a88d535979ef826cc557a3e023, 만료 2026-12-08 14:30:58 UTC. 업로드 로그 15 파일(정확한 HTML + 양 엔진별 홈/라이브러리/분석/설정/recall/answer/complete 스크린샷 총 14개). CI artifact binary 재다운로드/화면별 독립 픽셀 검토는 NOT RUN. GitHub 소스 뷰 실행 preview 아님.
로컬 Chromium 144.0.7559.96: HTTP navigation ERR_BLOCKED_BY_ADMINISTRATOR, WebKit binary 없음. 동일 HTML DOM 주입으로 320/375/390/430 전체 흐름 4/4, 빠른 터치, 반복 Enter, 더블클릭, stale pointer 합성, progressbar aria-valuenow=2 및 status=평가 반영, 200% root 글자 4화면/가로 reflow, 모션 폭 변화·OS/앱 reduced motion PASS. 최초 로컬 추가 시나리오 timeout 발생(같은 페이지 재주입 이후; 원인 확정 아님); 새 page로 독립 재시험 PASS. 동일 390×844 HTML 일반 모션 렌더 스크린샷 7개 및 HTML 포함 ZIP은 채팅 artifact로 제공; 저장소 바이너리 미등록.
추가 로컬 정지 상태 계산 대비: 7개 화면 표본 165개(42+38+31+23+10+16+5), 최저 일반 텍스트 5.5969:1, Chromium 기본 검색 placeholder 4.6075:1, input border vs white 4.4935:1. 상대휘도 계산, 일반 4.5/큰 3:1 기준; placeholder는 로컬 단일 엔진, 비텍스트 전수/애니메이션 과도 상태/모든 브라우저/AT 감사 아님. 200%는 root font-size=32px 시험이며 OS Dynamic Type 및 확대 자체 대체 아님.
## 장기 확장/운영 계약
docs/product-roadmap PRODUCT_ROADMAP.md 확인. REVIEW_SPEC.md에 ExamPresentation/Goal/StudyCardVM/AssessmentIntent/ApplyResult/SessionSummary, 시험별 membership/목표·단위·진도, 안정 카드 ID, commit 성공과 보호 실패 상태 분리, scope CSS·안전 DOM/CSP, 03/04/05 연계 계약을 제안. 신규 시험 선택/로그인/클라우드/스키마 구현 없음. 시제품 mock 데이터/스케줄러/innerHTML을 운영 파일로 이식하지 말 것. 02 영상/음향 및 06 부팅/보호 유지. 운영 통합 승인 별도.
## 미수행 및 한계
실제 iPhone Safari/PWA, VoiceOver/OS 접근성, 실제 safe-area/물리 기기 성능/완전한 WCAG 감사, 기존 운영 전체 회귀 및 실제 데이터 commit 실패·복구 시험 NOT RUN(독립 시제품의 범위). 사용자 수동 반복 시험 요청 없음. 실제 발음/삽화/백업·복원/오프닝·FSRS 미연결, 합성 8개 및 메모리 상태 유지. 학습 효과/최종 iOS 적합성 확정 금지. pinned actions의 Node20→24 런타임 강제 전환 경고 존재(실행 성공); 향후 action 버전 정책 검토. 보고서-only 후속 push는 자동 CI를 재유발할 수 있으며 테스트 후보의 위 결과와 분리.
최종 상태: 독립 v0.2 개선 및 양 엔진 실제 HTTP CI 완료. 총괄 검토 대기, 운영 통합/main/배포 금지.
