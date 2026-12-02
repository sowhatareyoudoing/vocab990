# ADR-015 독립 QA 중간 결과 — HOLD
2026-12-02 KST · 06번 · 승인 후보 a9bf0865b172b632311f279cf8fcd8acda973233 · release v3.5.0-ui-1
## 검증
- 기존 QA V3.4.1 5/5 HTTP200 SHA256: run 46813074494. 사용자 합성 외부 백업/기존 QA 앱 종료 및 후보 업로드 확인.
- 후보 CI 46802583757, 317/317 PASS 인정. QA 후보 실제 HTTPS 9/9 SHA256, PNG 4/4 MIME/query/signature/IHDR dimensions 및 alias 2/2 PASS: run 46813692135. 최초 run 46813589598는 9개 파일과 PNG 통과 후 slashless root URL 문자열 판정 오류로 실패; 검증 스크립트만 동일 origin 동등 root 허용으로 수정. 후보/main 런타임 무변경.
- 실제 iPhone 홈 화면 기존 QA PWA V3.5.0 진입 확인. 홈/라이브러리/분석/설정 4개 캡처 표시 정상, 상단 선명도 예외. 분류 4개·복습 대기 4개, 목표 990/10, 시험일 2027-03-02, 연상 자료 켬, 이어서 학습 버튼 확인. 합성 QA 기록만; 전체 데이터/북마크/세션 cursor 비교는 미완료. 업데이트 동의 경로 별도 증거 없음. 이전 보고 기기 iPhone 14 Pro Max/iOS27.0.1, 이번 OS 재확인 없음.
## 결함/관찰 (임시 ID, 총괄 확인 요청)
- BUG-UI-003: 상단 브랜드 행(VOCAB 990, 버전/제작자, TOEIC 배지) 흐릿함. 사용자 14:00~14:05 KST 캡처 및 정지 상태 지속 확인. 14:05 이미지 원본 1290×2796 크롭 시 글자 상단부 흐림이 명확함. 신규 V3.5.0 회귀인지/정확한 원인은 미확정. CSS에 해당 헤더 직접 blur 없음. 기존 nav backdrop-filter 18px는 V3.4.1에도 존재. V3.5.0 #app 전체 ux-enter opacity/translateY 애니메이션 240ms fill both 및 uxFinish에서 view 변경 시 클래스 추가 확인; WebKit 합성/상단 OS 효과 등 가설, 인과 검증 미수행. 상단 애니메이션/헤더 분리, 레이어 및 iOS PWA/Safari 비교 등의 격리 실험은 별도 승인 후 실시.
- BUG-ICON-001: 기존 설치 QA 홈 화면의 녹색 V. 아이콘 유지(legacy icon.svg 디자인과 일치). 승인 신규 PNG 4/4 정상 HTTPS, index apple-touch-icon 180?v=1 및 manifest 신규 PNG 참조 확인. 기존 설치 메타데이터/OS 캐시 가능성, 확정 아님. 새 설치 시험 NOT RUN; 기존 QA 및 운영 앱 삭제/재설치 금지. 별도 사용자 동의 및 기록 보호 후 신규 설치 경로 시험 검토.
## 결정
QA HOLD: 추가 학습/저장, rollback, 삭제/재설치 금지. 원본 및 합성 backup 보존. 나머지 북마크/세션 비교, 학습 카드/중복 터치/완료, 오프라인/재실행/foreground, Safari 독립 실행 및 접근성 실기기 시험 NOT RUN 또는 미완료. 운영 main V3.4.1 유지. BUG-PWA-001 P0 OPEN 유지. 00에 결함 보고 및 후속 진단/패치 범위 승인 요청; 01 UI 협조. 02 공식 오프닝 제외. 본 문서만 QA 검증 브랜치에 추가. 사용자 스크린샷 원본/개인 데이터 저장소 미등록.
