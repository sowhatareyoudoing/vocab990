# ADR-016 후보 구현 및 검증 계획 — HOLD
2026-12-02 KST · 06 · fix/v3.5.0-qa · v3.5.0-ui-2.
## 근거와 결정
- 사용자 실제 화면에서 헤더 흐림 지속 및 기존 녹색 V. 아이콘 확인. WebKit 공개 이슈 [301994](https://bugs.webkit.org/show_bug.cgi?id=301994) 2026-11-28 comment20: CSS filter/fixed 요소 없는 최소 PWA에서도 iOS27.2.1 standalone 상단 blur, Safari 선명; 제보이며 VOCAB 원인 증명 아님. [317153](https://bugs.webkit.org/show_bug.cgi?id=317153) comment2 black-translucent deprecated 설명, beta 설치 시점 차이 제보 및 이후 FIXED. 실제 현재 기기 iOS 버전 미확인. UI-1의 root animation fill both/transform, 기존 nav backdrop 및 safe-area/OS overlay 별개 가설. 실제 iOS 시스템 합성 재현 전에는 status-bar/viewport/padding 변경하지 않음.
- ui-2: 정적 brand row 분리(기존 DOM 배치 유지), 동일 240ms opacity/translateY 콘텐츠에만 적용, root class animationend/cancel/400ms fallback 및 재렌더 정리, reduced-motion 유지. 기존 280ms 입력 보호, 오류/저장/학습, SVG/PNG, manifest, safe area 및 기존 opening 불변. 전체 앱 blur 원인 해결로 선언 금지.
- [WebKit 설치 아이콘 우선순위](https://webkit.org/blog/13878/) apple-touch-icon 우선 및 동일 앱 복수 설치 지원 설명, [Apple iOS27 설치 절차](https://support.apple.com/en-hk/guide/iphone/iphea86e5236/27/ios/27). 기존 설치 자동 아이콘 변경을 보장하는 공식 경로 확인 못함. 앱 자산/참조 결함 미발견, 아이콘/manifest/ID/경로 변경 없음. Safari 추가 화면 미리보기(추가 누르지 않음) 먼저 확인, 실제 신규 설치 별도 동의 필요.
## 검증
- frozen 317 = 79 historical +114 stable341 +124 exact ui-1. 별도 현 후보 124 기존 대응 + 4 same-release-ui1→ui2 HTTPS update/offline + 2 engine A/B. 기존 시험 assertion 완화 금지. A/B: 실제 Chromium/WebKit 문서 root/brand/animation, normal/reduced, cancellation/timeout, nav backdrop 및 padding 단일 변수, geometry/viewport/DPR 기록. CI Linux WebKit은 iOS system chrome/OS icon cache 시험이 아님. 실제 기기 검증 전 BUG-UI-003/ICON-001 OPEN.
- 현재 변경 범위 runtime 3 파일 (index, data-safety release marker only, SW marker/hash), QA CI/test/build/doc. 정확한 승인 ui-1 PNG/manifest/legacy icon 동결. 후보 SHA와 CI raw logs 및 package hash 후속 기록. CI 미완료/실패 시 QA 재배포 금지. main 운영 V3.4.1 유지.
## Runtime SHA-256 (CI 독립 확인 예정)
index.html fb9ec241dfa1013a81e537ab0f34e1afc1580f113b91949e810115ad10ec1e2d
data-safety.js d412f752b42a29c5d4acd3df71bf6403e776297c0c4c05c9b13f60668f5c84fa
manifest.webmanifest b498992fbb0c19bc2dc5d459b517ec1b75f26d1a9e92a2a9b6fafb3de49f489b
icon.svg 5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8
engram-xv-icon-512.png df0f8b837d2eb8f0b88311d6364b853edbce807c0a7934327a9f8a6b56753c4a
engram-xv-icon-192.png 790165f5a62367e3a2c3b6f45eece5b498c9da3b29b82037ba13e29b0234ea97
engram-xv-apple-touch-icon-180.png f5732a53b29595817799d56443c73dc048e5c296159a0bc05b0f6664401999e1
engram-xv-icon-maskable-512.png 95d8f1a027e86f8a93c98d7607ae922fa693f2dfb961868594c61257be6f0e33
sw.js 0df72a0c5d90f975e089ac2adfbb2b1310c227d7b202c1f4302590ac05a02e99
## 다음
실제 동일 QA origin ui-1 hash 재확인 및 합성 백업/종료. Safari vs 기존 standalone 정지 헤더/scroll, 실제 iOS 및 추가 미리보기 확인(새 설치 금지), 수정 후보 검증 후 최소 재QA. root/OS 원인 분리 미완료, 픽셀 개선 여부 미확인. QA 재배포 조건 충족 후만 진행. main 병합/운영 배포/삭제/rollback 금지.
