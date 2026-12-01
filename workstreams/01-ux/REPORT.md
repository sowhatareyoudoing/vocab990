# UX-01 / MOTION — ADR-009 결과 보고
2026-12-01 KST · 독립 시제품 v0.1.0 · feature/ux-01-motion.
기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84.
구현 commit 29e899ebc544eb0154d46afe347d083dd1cc1bca; PROTOTYPE.html blob 825b6283e63ce97dd89e3478120aa47174edca0f (검증한 로컬 파일과 GitHub blob 동일). MOTION_SPEC commit ce96f06c0e2635df17db14192540bb4840684585. 보고서 자기 commit SHA는 외부 보고로 기록.
## 범위
TASK.md, DESIGN_SYSTEM.md, PROJECT_STATUS ADR-008, index.html 현행 CSS/render/학습 흐름, data-safety.js answer 확인. 신규 파일은 PROTOTYPE.html, MOTION_SPEC.md, REPORT.md. 공통 파일, 운영 실행 파일, 다른 담당 브랜치 변경/merge/deploy 없음.
## 검증
Node v22.16.0 --check inline JS PASS. Chromium 144.0.7559.96 + Playwright, mobile viewport 320/375/390/430 × 740, 각 전체 시나리오 PASS 4/4. 실제 브라우저 set_content에 동일 HTML 직접 주입. 파일/localhost 탐색은 환경 정책 ERR_BLOCKED_BY_ADMINISTRATOR로 차단됨; URL 직접 실행 확인 아님.
각 시나리오: 홈/탭/라이브러리 검색/북마크 해제 및 빈 결과/분석 검정 배경/설정 목표·시험일·연상·동작 줄이기/신규 세션/undo/연상 단계/pause-resume/정답 숨김·공개/오답·정답/완료/4장 집계/취약 필터/재주입 초기화. 점검한 화면에서 수평 overflow 없음 및 활성 버튼/입력 44px 이상. pageerror 및 외부 요청 0. 별도 390×844 일반 모션 화면 스크린샷 생성, 정답 animationDuration .2s 및 OS reduced motion animationName none 확인 PASS. 실제 진행률 애니메이션 프레임 정량 측정은 NOT RUN.
WebKit 실행 파일 부재로 NOT RUN; 실제 iPhone, VoiceOver, 실제 safe-area, 가로/큰 글자, 모든 색 대비 WCAG 감사, 기존 운영 68 시험 재실행, CI, 실제 저장·SW/PWA, URL 파일/로컬 서버 검증 NOT RUN. 실제 화면 체감 품질은 사용자 검토 대상.
## 제한/결정
독립 시제품으로 8개 mock 샘플, 기억 기반 실제 스케줄링 대신 임시 due 플래그, 예시 최근 7일 통계. 실제 사용자 데이터/저장소 접근·외부 요청·SW 없음. 실제 발음, 기존 삽화, 실제 데이터 백업·복원, 오프닝/초기 부팅은 구현하지 않음. 운영 기능 제거가 아닌 시제품 범위. 본 시제품을 운영 index.html 대신 복사하지 않는다.
## 통합 및 복구
MOTION_SPEC.md 참조. 06 안정화 및 별도 총괄 승인 후 실제 store 결과와 연결, 기존 기능·상태 보존 및 양 엔진/실기기 테스트. 현 개발 브랜치만 보존 또는 신규 작업 파일 revert, 운영 데이터와 무관. 독립 HTML은 로컬 브라우저로 열기; GitHub 소스 뷰는 실행 환경 아님. 별도 호스팅/Pages 배포 없음.
