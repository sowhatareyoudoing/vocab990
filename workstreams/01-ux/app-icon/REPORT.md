# ENGRAM XV 연결망 V. 앱 아이콘 — 작업 보고
2026-12-01 KST · feature/ux-01-app-icon · 통합 HOLD
기준 main a109d0e965ec69900ea1468addd24fb21ae3bb84.
자산/명세/검증기 커밋 4cbcddb17d41f2158b5aa9226fc5fb9040360d3f.
## 결과
첨부 원본 스크린샷 직접 crop, 색상 보정 및 Lanczos 리사이즈. AI 생성 결과 미사용. 1024/512/192/180 PNG 및 maskable 512 PNG, SHA-256·Git blob 명세, 독립 manifest 후보, Node 검증기, 운영 통합 계약 등록. 실제 픽셀 기반 홈 화면 모의 미리보기 및 120/80/58px 축소 비교는 채팅 ZIP에 제공.
## 실제 시험
로컬 Node v22.16.0: node --check verify-icons.cjs PASS; node verify-icons.cjs PASS 5/5 PNG 해시·Git blob·signature·IHDR·8bit RGB·해상도 + manifest 참조/타입/목적 PASS. 검증기/asset-hashes.json/manifest.candidate.json도 GitHub tree와 로컬 Git blob SHA 일치(각각 701b9a7e9a876178092f252d97c5d8b820d9026f / f57121a83592095f93af57ca4310fdf7f77f721a / d45fb8bad12a6d569bf412f93d0d740496a6d8bd).
GitHub create_blob 및 커밋 tree 직접 확인: 5/5 PNG blob SHA 동일. 원형/축소된 실제 픽셀 렌더 직접 검토. Maskable 모든 nonblack 픽셀 최대 반경 197.035px < 204.8px(최초 실패 후 여백 보완). 원본은 스크린샷 기반이므로 1024px는 보간 업스케일이며 실제 네이티브 1024px 렌더가 아님. 색상은 원본 G/B·발광 세기 유지, 명목 accent #CCFF00으로 R 채널 보정; 밝기별 색 다양성 유지.
## 보호/미수행
main 대비 신규 파일 모두 workstreams/01-ux/app-icon 아래. 운영 index.html, manifest.webmanifest, sw.js, icon.svg, data-safety.js 무변경. V3.4.1 후보 브랜치·02·06 무변경. 배포/병합 없음. GitHub Actions, 실제 설치된 PWA/Service Worker 갱신 시험, iPhone 실기기, App Store 심사 NOT RUN. 통합 시 최신 승인 runtime 기반 해시 재생성/바이너리 검증/기존 데이터 및 업데이트 회귀 시험 필요. 기존 사용자 아이콘의 OS 캐시 즉시 갱신 보장 금지. 운영 앱 삭제/재설치 불필요. 별도 총괄 승인 후 UI·UX 통합 시 이식.
