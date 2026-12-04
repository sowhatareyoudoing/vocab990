# ADR-020 ui-3 진단-only 구현 및 시험 계획 — HOLD
2026-12-02 KST · 06 · fix/v3.5.0-qa. exact ui-2 aa6060ea15cc0463f999a91a8c3105be97defed9 동결. 운영 V3.4.1 무변경.
## 결정 및 증거
WebKit 301994 (REOPENED, 2026-11-28 유사 blur 제보), 317153 (RESOLVED FIXED, comment2 black-translucent deprecated 및 comment5 설치시점 차이 제보), 313800 (NEW, viewport 차이 제보) 확인. https://bugs.webkit.org/show_bug.cgi?id=301994 / 317153 / 313800. 실제 기기 원인 및 fixed 버전 단정 금지. https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ apple-touch-icon 우선 및 다중 설치 정책, 기존 icon 갱신 보장 아님. 실제 기존 설치 metadata/OS 상태 계측 없이 status-bar meta/Safe Area/padding 수정 금지. 이번 ui-3는 진단-only, 실제 ui-2 animation/cleanup 유지. 별도 workaround 미적용. 신규 icon preview 이미 PASS, 실제 신규 설치 NOT RUN, 기존 미갱신은 예외 후보(00 판단).
## 구현
HTML/실행 모듈/실제 controlling worker 상수 독립 수집. 전용 MessageChannel, random 128-bit nonce, captured controller object identity 및 controllerchange, 1500ms bounded timeout; active/waiting/installing states 별도 bounded getRegistration; UNKNOWN/불일치 명시. Worker scoped window/nonce/port 확인 후 read-only reply; 기존 activation handshake 그대로. boot/recovery/settings 일반 흐름 details, on-demand capture, 3초 지연 상단 측정, explicit copy/선택 fallback, no overlay. whitelist geometry/stylesheet/meta only; no UA, URL, nonce export, personal or learning data, storage reads/writes, network, telemetry, reload/activation. env fallback sentinel distinguish resolved zero/unknown. CSS DOM metrics cannot observe physical OS compositing; screenshots separate. No remote inspector access.
## 시험 계획
Frozen 447 (79+114+124+130 exact ui-2). Candidate 130 existing equivalents +4 actual HTTPS ui-2→ui-3 update/offline worker reply/data unchanged, +9 synthetic browser/read-only tests =143; total expected 590. Browser isolation statusbar omitted/default/black/black-translucent, viewport cover/default, root transform and nav backdrop separate, scroll, PNG screenshots; no OS chrome claim. Local capture failure/mismatch never initiates writes or reload; release mismatch report instruct stop, existing product protection unchanged. Real-device ui-3 unknown/mixed or blur persists STOP, no further changes. Only one authorized QA redeployment after all gates, same origin. Existing backup reuse if unchanged, user confirms closure. 
## Runtime SHA256 (CI independent verification pending)
index.html 79fe09aa0b50dced3a988785250495ae2c7b563f8664e91d4650b430d3ca33a2
data-safety.js 801ffebfb69fb649a2dc493529b2a4e1da03f8241b6f3f3675a54b7ad41b2613
manifest.webmanifest b498992fbb0c19bc2dc5d459b517ec1b75f26d1a9e92a2a9b6fafb3de49f489b
icon.svg 5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8
engram-xv-icon-512.png df0f8b837d2eb8f0b88311d6364b853edbce807c0a7934327a9f8a6b56753c4a
engram-xv-icon-192.png 790165f5a62367e3a2c3b6f45eece5b498c9da3b29b82037ba13e29b0234ea97
engram-xv-apple-touch-icon-180.png f5732a53b29595817799d56443c73dc048e5c296159a0bc05b0f6664401999e1
engram-xv-icon-maskable-512.png 95d8f1a027e86f8a93c98d7607ae922fa693f2dfb961868594c61257be6f0e33
sw.js 234ab6bc8eddfadb92a1fe0a07d6adbe3255a388c35000257ae0792ff3f0399c
