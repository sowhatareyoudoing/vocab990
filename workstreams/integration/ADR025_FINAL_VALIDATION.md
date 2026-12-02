# VOCAB 990 — ADR-025 독립 QA 배포 및 최소 실기기 검증 최종 보고
보고일: 2026-12-03 KST | 보고자: 06-2 오류 수정 및 최적화 | 수신: 00 개발 총괄 및 로드맵
최종 판정: 승인된 시험 종료 / 시각 개선 FAIL / QA HOLD
운영 V3.4.1 유지. 독립 QA v3.5.0-ui-4. 승인 실행 후보 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5. 브랜치 feature/ios-statusbar-adr024.
## 1. 승인 범위 결과
1. 최신 소스 및 기존 검증 기록 조회 완료.
2. Artifact 15622495011 재다운로드 및 검증: 외부 ZIP SHA256 c6a30f94225ec139cf92e163c86d8e8e2a980941c94b82b00568a55b029d81a7, 내부 ZIP 7/7 CRC·해시·멤버 목록, 내부 파일 50/50 해시, ui4 9/9, PNG 4/4. 후보 ZIP SHA256 3eced315eadc4e47219f7e40a2c669b6fdcf70a0799a8064f357de6ebae49e5a. 원본 그대로 전달. 이전 대화의 54/54 표기 오류는 50/50으로 정정됨.
3. 배포 전 안전 확인 4/4 사용자 확인: 최신 외부 합성 백업, Safari QA 탭 종료/단일 쓰기 주체, 보호 경고 없음, 기존 기록 정상. 백업 바이트 독립 검증 아님.
4. 기존 Cloudflare QA 프로젝트 https://vocab990-qa.pages.dev/ 에 ui4 단일 배포 성공 사용자 보고, 특이사항 없음. 직접 Cloudflare 배포 권한/메타데이터 검증 없음. HTTPS 증거는 아래와 별개.
5. CI 46913912224 attempt 2 / job 143613391876 원본 로그 확인: 2026-12-03 01:16:35 KST 완료, HTTP 200, 승인 해시 9/9, PNG MIME·쿼리·크기 4/4, URL 별칭 2/2 및 root 재검증 PASS. 첫 실행은 ui3 사전 검증만 통과. https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912224/attempts/2
6. 기존 설치 iPhone PWA 정상 업데이트 사용자 제공 진단으로 확인.
7. HTML/module/controller v3.5.0-ui-4 MATCH, confirmed controller, controller/active registration activated, waiting/installing none. 초기 activating 이후 정상 재실행으로 활성화 확인. standalone true, statusBar omitted, viewport-fit cover, top/bottom Safe Area 59/34px, root padding79px 유지. 음수 scrollY/visual offsetTop -96과 brand top175는 overscroll에 부합하지만 원인 미확정. 기기 자체 해시 검증 아님.
8. 실기기 시각 결과: 상단 흐림 기존과 동일, 학습 및 조작 지장 없음, 경고 및 오류 없음, 추가 관찰 없음. 개선 FAIL. 기존 설치에서 meta 제거가 충분한 해결책이 아님. WebKit 원인, 설치 시점 설정의 영향, 신규 설치 결과는 확정하지 않음. 독립 이미지 분석/정량화 없음.
9. 최종 읽기 전용 데이터 보존 확인 5/5 사용자 보고: 북마크, 학습 세션 및 진도, 사용자 설정, 정상 종료 후 재실행, 보호 경고 및 실행 오류 없음. 전체 레코드 비교·바이트 동일성·revision delta 독립 검증 아님. 별도 학습 쓰기 시험이나 기존 ui3 핵심 12/12 반복 없음. 
종합: 9/9 수행, 단계별 PASS 8 FAIL 1; 서로 다른 시험 집단의 산술 합산으로 전체 QA 통과율을 주장하지 않음.
## 2. 자동화 및 변경 범위
기존 승인 CI 46910342097: 8개 job 성공, 동결 590/590 + 후보 150/150 = 740/740 (기존 기록 승계, 재실행 아님). ADR025 읽기 전용 워크플로를 ADR024 브랜치에 추가한 결과 자동 실행 46913912161 cancelled, 46914088786 FAILURE (job 143577341288: Unapproved path .github/workflows/adr025-qa-verify.yml; stable341 cancelled). 담당자의 브랜치 범위 관리 문제이며 실행 코드 회귀 확인이 아님. 해당 브랜치의 최신 전체 CI가 green이라고 주장하지 않음. 기존 allowlist를 완화하거나 실패 기록을 삭제하지 않음. 최종 보고 직전 승인 SHA 대비 변경 경로는 .github/workflows/adr025-qa-verify.yml, workstreams/integration/ADR024_FINAL_VALIDATION.md, workstreams/integration/ADR025_QA_PREFLIGHT.md뿐. 실행 코드 변경 없음. 최종 보고는 추가 문서 커밋만. main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63, fix/v3.5.0-qa 8c628d28d5489635ea905cbb686528e2e73f6f89, codex/fix-ui-004-date 779a3584338a8fb7e9b78905d8558c5508d0248c 조회. Codex 작업 미수정. 신규 도구는 이후 별도 QA 브랜치에서 관리 권고, 현재 동결 기준 임의 변경 금지.
## 3. 결함 및 결정
BUG-UI-003 OPEN 출시 차단: 시각 개선 실패, 사용자 최신 가독성/조작 문제 없음은 출시 예외 승인과 다름. BUG-ICON-001 기존 설치에 한한 조건부 예외 유지, 신규 설치 미검증. BUG-PWA-001 P0 OPEN: 이번 정상 업데이트만으로 해결 선언 금지. BUG-UI-004 Codex 별도 담당, ADR023 Phase3 일시 중지 상태는 총괄 관할. V3.5.0 HOLD. 기존 ui3 원본과 검증 증거 보존. 추가 임시 수정, 반복 배포, 앱 삭제·재설치·초기화·강제 롤백, main 병합, 운영 배포 없음. 독립 QA ui4 상태 유지. 
## 4. 총괄 요청 사항
ADR025 작업 종료 인정 및 BUG-UI-003 출시 차단 유지 권고. 다음 방향은 총괄 별도 결정: 출시 보류 유지 또는 별도 명시적 근거/위험 수용 절차 검토; 신규 설치 시험·추가 수정·다른 후보 통합은 별도 승인 전 금지. 기존 CI 범위 관리 문제는 향후 별도 QA 브랜치 정책으로 분리 검토. 현재 사용자 추가 조작 불필요.
상세 이력: workstreams/integration/ADR025_QA_PREFLIGHT.md (de86d52494fa9f29ccaea16a546011fb9761ba1f까지), ADR024_FINAL_VALIDATION.md, ADR022_TRIAGE_INTERIM.md at b85418e32172a0b89cf743c54364900df164175e.

## 5. 00-2 총괄 종료 승인 및 후속 방침 — 2026-12-03 KST
총괄 지시(현재 대화에서 전달)에 따라 ADR-025 승인 업무 종료 인정. 9단계 수행, 8 PASS 및 시각 개선 1 FAIL 인정. 승인 후보 740/740, ui4 HTTPS 무결성, 실제 사용자 업데이트·데이터 보존 결과 보존. BUG-UI-003 OPEN 및 출시 차단, V3.5.0 HOLD, V3.4.1 운영 유지.
- 기존 QA 서버 ui4 유지. ui3/ui4 원본과 검증 증거 보존.
- 신규 개발 승인 전 실행 코드 변경, 임시 CSS 수정, 반복 QA 배포 금지. PWA 삭제·재설치·초기화·강제 롤백 및 기존 핵심 기능 시험 반복 금지.
- 필요시 공식 WebKit 자료 및 기존 증거에 기반한 읽기 전용 원인 분석 허용. 신규 설치는 시험 계획 검토만 허용, 실제 시험 별도 승인 필요.
- 향후 독립 QA 도구는 별도 QA 브랜치 관리. 기존 CI 실패 및 취소 기록 보존. Codex ADR-023 범위 유지.
- 현재 사용자 추가 실기기 시험 요구 없음. ADR-025 CLOSED (업무 종료, 결함 해결 아님).
본 반영은 종료 승인 문서 기록만 수행하며 실행 코드·서버·시험 기준·사용자 데이터 변경 및 CI 재실행은 수행하지 않음.
