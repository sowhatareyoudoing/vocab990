# ADR-016 실제 iPhone 재QA — HOLD
2026-12-02 KST · 06 · iPhone 14 Pro Max (이전 보고 모델), iOS 27.0.1 (24A446 사용자 확인).
- exact candidate aa6060ea15cc0463f999a91a8c3105be97defed9 / v3.5.0-ui-2. CI 46819682674 six jobs SUCCESS, 447/447. 사용자 QA 합성 백업/앱 및 탭 종료/동일 origin 재배포 완료 보고. 기존 ui-1 baseline run46818652964; 재배포 ui-2 run46822192206 job143258387769 실제 HTTPS 9/9 SHA256, 4/4 PNG, 2/2 aliases PASS.
- 15:09 KST 사용자: 상단 블러 현상 안 사라짐. 홈 캡처 V3.5.0, 기존 분류/복습 대기 4/4, 일일 목표10, 시험일2027-03-02, 이어서 학습 표시. 상단 브랜드 영역 흐림 지속 관찰. OS 홈 화면 기존 녹색 V. 아이콘 유지. 분석 화면 재QA 캡처 미제공. 개인 화면 원본 저장소 미등록.
- ui-1/ui-2 표시 버전 동일: 서버 ui-2 검증과 실제 PWA 활성화 확인은 별개. 업데이트 동의/적용 경로 및 loaded release 증거 미확보. 실제 ui-2에서 수정 효과 없음으로 확정하지 않음. 사용자에게 업데이트 적용 여부만 확인 요청; 재설치/초기화/캐시 삭제/추가 학습 금지.
- 앞선 실제 Safari V3.5.0 선명, 신규 ENGRAM XV 설치 미리보기 정상, 기존 설치 아이콘 갱신 불가 원인 미확정. OS/WebKit 상단 영역 가설 강화, 근본 원인 미확정. 모의 브라우저 A/B의 root animation cleanup PASS는 실제 iOS 픽셀 개선 증명 아님.
- ADR016 지시대로 문제 지속 시 실기기 QA 중지 및 증거 기록. BUG-UI-003 OPEN 출시 차단, BUG-ICON-001 OPEN, BUG-PWA-001 P0 OPEN. 나머지 ADR015 실기기 시험 미완료. 추가 runtime 변경/배포/main 병합/정식 배포/rollback 없음. 총괄 후속 판단 필요. 운영 V3.4.1 유지.

## 업데이트 적용 후속 확인
- 사용자 명시 확인: 업데이트 적용 버튼이 나타났고 실제로 적용함. 이에 따라 ui-2 업데이트 시도 및 이후 상단 흐림 지속을 사용자 확인으로 기록. 기기 내부 exact release/worker 활성 상태 직접 계측은 미수행, 따라서 byte-level activation 확정과 구분.
- BUG-UI-003 실기기 개선 목표 FAIL(사용자 확인), root animation 분리만으로 증상 제거 확인되지 않음. BUG-ICON-001 기존 설치 갱신 FAIL, 신규 설치 미리보기 PASS, 신규 실제 설치 NOT RUN. OS overlay/설치 메타데이터 가설은 미확정. ADR-016 중지 조건 적용, 추가 수정 및 재QA 전 총괄 판단 요청. 기존 QA 및 운영 데이터 보존.
