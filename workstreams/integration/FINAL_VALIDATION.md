# ADR-012 — V3.5.0 통합 최종 자동화 검증
2026-12-02 KST. 00 총괄 검토 요청. 상태: 구현 및 자동화 검증 완료 / 독립 QA·실기기·출시 승인 HOLD.
## 정확한 후보
branch integration/v3.5.0-ui; tested SHA a9bf0865b172b632311f279cf8fcd8acda973233; release v3.5.0-ui-1. main 기준 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 그대로 확인. 이전 실패 후보는 배포되지 않았으며 SHA로 구분. 보고서-only commit [skip ci] 사용, 검증 후보와의 차이 확인 필요. main/배포/02 오프닝/06 작업 개입 없음.
## 원인 및 수정
run 46801495117 browser job143188783116: 일반 6/8, PWA 16/20, fault 18/18. WebKit readiness 진단 원본에 ResizeObserver loop completed with undelivered notifications. → READY stage SCRIPT_ERROR → PROTECTED 및 store blocked. PWA 실패 4건도 readiness timeout; 같은 원인으로 단정하지 않으며 제거 후 재현되지 않음. 최종 후보에서 ResizeObserver 제거, render 완료 후 rAF/resize/pageshow/visualViewport/fonts 이벤트 기반 nav 높이 갱신, 기존 error/boot/store 보호 정책 그대로 유지. UI reload/raw equality/nav padding 검사 및 PWA readiness 진단 추가. 이전 post-card 280ms 보호, stale input, reduced motion 유지. 저장·학습 알고리즘·아이콘 바이트·manifest 변경 없음(직전 후보 대비). HTML SHA256 917398fc084160748b794df0f281787cdf4b09afe1314e9300425ab4eab17d96, SW hash 갱신. 새 observer 관련 실패를 숨기거나 오류를 필터링하지 않음.
## 최종 CI
https://github.com/sowhatareyoudoing/vocab990/actions/runs/46802583757
API completed/success, head a9bf0865b172b632311f279cf8fcd8acda973233, updated 2026-12-02T03:29:42Z. 5 jobs success. 원본 로그 직접 확인:
- historical 143192483534: 13+37+2+8+8+11=79/79.
- stable341 143192483039: 13+37+20+2+8+16+18=114/114.
- baseline 143192483468: 13+39+20=72/72, syntax/scope/hash/PNG/version/QA packaging success.
- browser 143192483362: baseline browser 2/2, ordinary 8/8, PWA 20/20, fault 18/18 =48/48.
- integrated-ui 143192483482: 4/4, Chromium/WebKit real HTTP, reduced-motion, 320/375/390/430, large root font/landscape, reload/records/bookmark, post-card double touch completion, stale pointer, failed authoritative commit protect. 14 screenshots uploaded.
합계 317/317 = historical/frozen stable 193 + candidate-related 124. Node TAP test fail/cancel/skip 0. 조건부 비해당 workflow steps(ADR008 scope/실패 trace upload) skipped는 시험 skip 아님. Node22.16.0/Playwright1.56.1/Chromium141/WebKit CI Ubuntu24.04. PWA 양 엔진 및 root/subpath 5개 시나리오씩: 3.3.9→3.5.0, 구버전 writer conflict, 3.4.0→3.5.0, 3.4.1→3.5.0, 이전 shell 손실/혼합 방지. 누락/손상/잘못된 PNG MIME, 정확한 캐시 복구, 사용자 동의, offline/failed update 포함. 18 boot fault 시험 유지. 이전 실패 46692069666/46693062440/46693745502/46801495117 보존.
## 결과물
- QA artifact 15567246483: https://github.com/sowhatareyoudoing/vocab990/actions/runs/46802583757/artifacts/15567246483 ; 408949 bytes, digest sha256:166f041a8c193349346594c321de74d5579bba81c841bed86ecb31e53293bfef. 4 버전 ZIP + SHA256-MANIFEST.json; V3.5.0 ZIP SHA256 d2aa5ccc6b9375b11ab6c61785e0cf6830afcf19d68ef3220097eb094db9f32a. CI build/re-extraction check passed.
- screenshot artifact 15567116840: https://github.com/sowhatareyoudoing/vocab990/actions/runs/46802583757/artifacts/15567116840 ; 814311 bytes, digest sha256:1391415b4c3fbec73eda53c76d24aae1a5f2b90090b2fedce69c2b760edb9e63. 14 files uploaded (each engine home/library/analysis/settings/recall/answer/complete). 생성 및 업로드 로그 확인. 별도 ZIP 다운로드/픽셀 전수 검토 미수행. 두 artifact 만료 2026-12-09 KST 12:26~12:27.
## 남은 승인 및 위험
실제 iPhone Safari/PWA 및 OS 홈 화면 아이콘 캐시, safe-area/VoiceOver/OS 큰 글자, 물리 기기 모션, 실사용 학습 기록과 운영 smoke/독립 QA NOT RUN. 200% root font 모의는 OS 접근성 검증이 아님. 전체 WCAG 적합성·장시간/multitouch 모든 경우 보장 아님. 280ms guard는 안전 설계값. BUG-PWA-001 P0는 별개 기존 문제로 OPEN 유지(이번 WebKit observer 회귀와 동일 원인 단정 금지). pinned actions Node20→24 강제 실행 경고, CI 성공; 추후 action upgrade 별도 검토. 실제 승인된 오프닝 영상/음향 미통합, 별도 승인 필요. 구버전 자동 롤백 금지: 3.5.0 최초 성공 쓰기 이후 구버전 writer가 보호 차단할 수 있음. 00이 별도 독립 QA/실기기/출시 조건 승인하기 전 main merge, 운영 배포, 사용자 설치 금지. 사용자에게 반복 수동 시험 요청 없음.
**최종 판정: 자동화 품질 게이트 PASS / 출시 HOLD.**
