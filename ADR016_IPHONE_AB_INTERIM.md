# ADR-016 실제 iPhone 비파괴 A/B 중간 기록
2026-12-02 KST. QA origin https://vocab990-qa.pages.dev/ ui-1 사전 서버 해시 9/9, PNG4/4, alias2/2 PASS (46818652964).
- 기존 설치 standalone: 상단 지속 흐림, 기존 녹색 V. 아이콘(ADR-015 캡처).
- 14:42 사용자: Safari에서는 상단 흐림 없음. 동일 QA 주소 Safari '홈 화면에 추가' 미리보기 캡처에도 녹색 V. 아이콘이 표시됨; 신규 설치 실행/저장 영역 검증 아님. 실제 Safari 앱 내부 버전 및 iOS 현재 버전 아직 별도 확인 안 됨. 신규 설치 금지 안내. 개인 화면 원본 미등록.
- standalone 전용 증상 가설 강화, WebKit 301994 유사 제보는 원인 증명 아님. 아이콘 문제는 기존 설치 메타데이터만으로 설명 불가; Safari 구버전 캐시/아이콘 선택·캐시/실제 응답 경로 분리 필요. 신규 설치나 데이터 삭제 없음.
- exact ui-2 402d37826e0944404437d50c4c427f4f3bba86e2 run46817832172: 441/441 완료 시험(79+114+124+72+52), integrated-ui 6개는 브라우저 의존성 설치 중 job 시간 제한으로 취소, 시험 실행 전. 동일 SHA job143243909370만 재실행 요청 성공. 후보/운영 변경 없음, QA 재배포 HOLD.
- 사용자에게 Safari 버전 및 iOS 현재 버전 확인 요청. 실제 OS 캐시/그래픽 합성 근본 원인 미확정. BUG-UI-003/BUG-ICON-001 OPEN.

## 후속 확인
- 사용자 확인: iOS 27.0.1 (24A446), Safari V3.4.1. 기존 PWA V3.5.0 및 서버 ui-1과 버전 불일치하므로 동일 버전 Safari/standalone A/B는 미완료. 이전 아이콘 미리보기는 Safari 이전 릴리스와 관련 가능, 원인 확정 불가. 비파괴 정상 업데이트 후 비교 필요. Safari 캐시/저장소 삭제 금지.
- run46817832172 attempt 2: 기존 통합 UI 4/4 PASS, 신규 A/B 0/2 FAIL. frozen ui-1 Chromium/WebKit 정지 상태 root animation uxEnter fill both, computed transform matrix(1,0,0,1,0,0), opacity 1. 판정의 none 기대가 잘못됨; 후보 경로 도달 전 실패. aa6060ea15cc0463f999a91a8c3105be97defed9에서 frozen 판정만 none 또는 정확한 identity matrix 허용, 후보 none 및 나머지 검증 유지. runtime 무변경, 전체 CI 재검증. QA HOLD.

- 14:48 KST 사용자 Safari 홈 화면 추가 미리보기 화면에서 검정 배경 ENGRAM XV 신규 아이콘 표시 확인. 동일 QA origin, 1290×2796 화면. 미리보기 PASS; 새 설치 미수행, 기존 설치 아이콘 갱신 미확인. 이전 V3.4.1 실행/기존 미리보기 이후 정상 경로 확인 중 신규 아이콘 표시; Safari 현재 앱 버전 및 상단 선명도 재확인 필요. 캐시 원인 확정 아님. 추가 버튼 금지 유지.

- 14:55 KST 사용자 확인: Safari V3.5.0, 상단 흐림 없음. 동일 표시 버전 및 서버 ui-1 조건에서 기존 standalone 흐림 vs Safari 정상 차이 확인. Safari exact loaded bytes 및 OS compositing 계측은 미수행. 신규 아이콘 미리보기 PASS, 기존 설치 아이콘 미갱신 별도 OPEN. 원인 확정 및 실제 신규 설치는 미수행. 기기 데이터 삭제 없음.
