# ADR-015 — V3.5.0 UI/아이콘 통합 인정 및 독립 QA 조건부 승인
2026-12-02 KST. main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 운영 V3.4.1 유지. tested a9bf0865b172b632311f279cf8fcd8acda973233, report head 51268dcda6f4798e5287900fd52431a495de0399 (FINAL_VALIDATION.md 1개 차이, skip ci 보고용). main 대비 tested 8 ahead/0 behind, 21 경로 변경 승인 범위. 열린 PR 없음. runtime 4개 수정+4 PNG 추가, legacy icon.svg 유지. 5 PNG(1024 보존용 포함) 승인 원본 Git blob 5/5 일치 직접 확인. SW 8 pinned assets/PNG signature+IHDR+MIME, 3.4.0/3.4.1/3.5.0 명시적 호환 정책과 manifest 읽음. 전체 소스 독립 재실행/보안 전수 감사 아님.
CI 46802583757 exact tested SHA SUCCESS. 5개 원본 job TAP 직접 대조: historical143192483534 79, stable341143192483039 114, baseline143192483468 72, browser143192483362 48, integrated-ui143192483482 4; 317/317, fail/cancel/skip 0. 193 frozen baseline/124 candidate 분리. 이전 실패 이력 보존. ResizeObserver 회귀 해결 인정, 기존 BUG-PWA-001 P0 OPEN 원인 미확인. 별도 출시 위험 심사 필수.
## 승인 정확한 결과물
QA artifact15567246483, 408949 bytes, outer SHA256 166f041a8c193349346594c321de74d5579bba81c841bed86ecb31e53293bfef, expires 2026-12-09 12:26:54 KST. V3.4.1 baseline ZIP e4357408e1ff8866eec8f5bf52f7ba584a2b9c25b74cd919fabb0bf02d138ddf; V3.5.0 candidate ZIP d2aa5ccc6b9375b11ab6c61785e0cf6830afcf19d68ef3220097eb094db9f32a. CI build/re-extraction 및 SHA manifest 로그 확인. candidate HTTPS 9 파일(8 pinned+SW) SHA256:
index.html 917398fc084160748b794df0f281787cdf4b09afe1314e9300425ab4eab17d96
data-safety.js?release=v3.5.0-ui-1 d4001149a417db2ef741a59b0493b8989cbcbb087174f477c28f0f046855a7dd
sw.js 4cd12de331063c10c6c0e933578557c63336a9f1053e652fba70c0e16aaec4c6
manifest.webmanifest b498992fbb0c19bc2dc5d459b517ec1b75f26d1a9e92a2a9b6fafb3de49f489b
icon.svg 5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8
engram-xv-icon-512.png?v=1 df0f8b837d2eb8f0b88311d6364b853edbce807c0a7934327a9f8a6b56753c4a
engram-xv-icon-192.png?v=1 790165f5a62367e3a2c3b6f45eece5b498c9da3b29b82037ba13e29b0234ea97
engram-xv-apple-touch-icon-180.png?v=1 f5732a53b29595817799d56443c73dc048e5c296159a0bc05b0f6664401999e1
engram-xv-icon-maskable-512.png?v=1 95d8f1a027e86f8a93c98d7607ae922fa693f2dfb961868594c61257be6f0e33
Screenshot artifact15567116840, 814311 bytes, outer SHA256 1391415b4c3fbec73eda53c76d24aae1a5f2b90090b2fedce69c2b760edb9e63, 14 files uploaded, expiry 12/9 12:27:52 KST. 00 ZIP 직접 다운로드/전수 픽셀 검수 NOT RUN. 01 또는 06 다운로드 후 hash 검증 및 실제 화면 검토, 문제만 보고. 
## 06 담당 독립 QA (01 협조)
기존 고정 QA origin https://vocab990-qa.pages.dev/ 한정. 기존 QA가 정상 V3.4.1이면 합성 기록 재사용, 재설치/전체 이전 버전 시험 반복 금지. 현재 QA 서버 5 hashes 확인, 합성 외부 backup 보존. 정확한 artifact outer/inner zip, 파일 allowlist, 9 SHA 검증 및 upload 후 실제 HTTPS 응답 9/9 + PNG MIME/query, alias 확인. 검증 workflow는 별도 qa branch/read-only, 승인 후보나 main 변경 금지. 불일치/만료/권한/비용 발생 시 STOP; 만료 시 exact tested SHA CI 재생성. 운영 개인 데이터/개인 backup 외부 전송 금지. 01은 화면 및 artifact 검증 지원; 공유 runtime 수정 금지.
실제 iPhone 최소 단일 세션: V3.4.1→3.5.0 PWA 업데이트/동의, 최초·종료 재실행/foreground 복귀, 기록·북마크·목표·시험일·중단 세션 보존, 합성 기록 1개 학습 및 저장·offline 재실행/재연결, 새 홈/라이브러리/분석/설정/학습 카드 화면 및 레이아웃/중복 터치/완료, 실제 아이콘 표시(기존 OS cache 지연 별도), Safari 독립 실행, 실제 iOS 기기/버전 기록. 가능하면 reduced motion/큰 글자/VoiceOver 핵심 조작 확인, 미수행 명시. OS 아이콘 갱신 보장 금지, 기존 앱 삭제/재설치/데이터 초기화 금지. 합성 QA만. 새 설치 아이콘 시험이 필요하면 기존 QA 기록 보호 후 별도 사용자 동의, 운영 삭제 금지. 3.5.0 writer 기록 이후 구버전 자동 rollback 금지. 실패/보호 화면 시 추가 쓰기 중지, 비파괴 진단/보고. 기존 전체 시험 수동 반복 금지. 운영 백업/병합/출시 별도 ADR. 
## 오프닝 결정
02 head aefe2611369986246d634323019b151c6af705e4 여전히 4K normal ended timeout 및 muted retry timeout FAIL, 실제 HTTP/SW/실기기 NOT RUN. UI QA를 늦추지 않기 위해 이번 후보에 영상 통합하지 않는다. ENGRAM XV/APOTHEOSIS 디자인/원본 동결 유지. 02 독립 검증 보완 및 exact assets 확보, 이후 별도 통합 승인. 03/04/05 별도 브랜치 작업 유지. 이번 QA 승인만으로 main PR merge/production deploy/신규 기능 추가 금지. 출시 승인 전 00 재검토. 
