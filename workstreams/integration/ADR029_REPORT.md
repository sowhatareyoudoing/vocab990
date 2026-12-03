# ADR-029 · v3.5.0-ui-5 통합 후보 검증

**독립 개발 후보 / 최종 CI 14개 작업 SUCCESS / 출시 HOLD.** 실제 ui-4 앱의 부팅·기록 보호·라우팅 위에 APOTHEOSIS의 선택적 재생을 연결했다. 원본 ZIP·MP4는 확보하지 못했다. 실제 원본 재생과 권리 확인, iPhone은 NOT RUN이다.

## 기준과 변경

- 개발 브랜치 `integration/v3.5.0-opening-adr029`, 지시서 HEAD `1e8d346127a733aa79d80af1549476096bc06e0f`, ui-4 실행 기준 `a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5`, gate 원본 `1459701b6080fe7cc5145d2161e05ead87d4d598`. **최종 실행 SHA `07271a74198fec32e1e0aea788a0169b39af5adb`.**
- `index.html`에 gate-v2를 선별 반입했다. 선택 미디어 준비는 data-safety 모듈 로드 전에 시작한다. 실제 host가 안전하게 열린 시점에만 한 번 launch하며 준비가 끝나지 않았으면 즉시 기존 앱으로 진입한다. 기존 세션 우선, 복구·보호 진입 시 중단, 새로고침 및 뒤로가기 navigation은 cold 재생을 생략한다. 설정에 들어가면 수동 재생을 준비하고 기존 ‘오프닝 다시 보기’ 버튼과 온보딩 전이를 유지한다.
- read-only 어댑터는 현재 origin과 경로의 기존 전용 cache에서 승인된 파일명·digest 키를 조회한다. full 200, 부분 응답 부재, 길이, SHA-256, 해상도·길이·버퍼를 확인한다. 미디어를 다운로드하거나 캐시를 생성·수정하는 공급 경로는 후보에 넣지 않았다. 새 설치에는 영상이 없을 수 있다. 4K 우선, 재생 전만 FHD 대체. modal dialog·키보드 건너뛰기·초점 복귀·reduced motion과 사용자 동작에 의한 음소거 해제를 연결했다. watchdog 5000 ms, native ended와 mediaTime ≥4.89 및 마감 전 조건으로만 완주 처리한다.
- `data-safety.js`는 RELEASE만 ui-5로 변경했다. `sw.js`는 release cache 세대와 두 SHA만 변경했다. APP 3.5.0, schema 2, legacy24-v1, 영구 ID 24개, 기존 학습·백업·동의 절차 유지. 선택 영상은 필수 shell에 포함되지 않는다.
- 신규 파일은 `.github/workflows/adr029.yml`, `workstreams/integration/adr029-host.cjs`, `workstreams/integration/adr029-update.cjs`이다. 증거 커밋은 이 보고서와 `adr029-evidence/`의 PNG 7개다. main·원본 브랜치 병합, 배포, 기존 QA 서버·사용자 데이터 접근은 수행하지 않았다.
- 실제 SHA-256은 index.html `e0f49894f2444055f6c80d4443844ed1195d2591238e0c04f1001b8d669459b0`, data-safety.js `556b4cca4cd4aaf8541ae51aff43e5182cd1fd4621854d4d5fd1af40e5b18d98`, sw.js `b135021ad4b01afc6b0af5e11b1552dbc1164eb13d1552eb598cda0ab11f632d`이다. 네 ENGRAM XV PNG의 승인 Git blob 4/4, manifest와 icon.svg 바이트, shell 내부 고정 SHA 8/8 일치.

## CI 원본과 집계

[최종 Actions 실행](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47087891507). 동결 워크플로 및 기존 시험 파일은 변경하지 않았다. 새 워크플로는 read-only 권한과 고정 action SHA를 사용한다. 동결 job은 각 승인 ref, ui-5 job은 push의 정확한 SHA를 checkout한다.

| 구분 | PASS 실행 수 | 세부 내역 |
|---|---:|---|
| 과거 동결 및 ui-4 | 740 | 79 + 114 + 124 + 130 + 143 = 590, ui-4 72 + 60 + 18 = 150 |
| ui-5 Node / 브라우저 기본 회귀 | 100 | Node 72, browser 28 |
| ui-5 HTTPS PWA | 36 | 기존 PWA 32 + ui-4→ui-5 별도 4. V3.4.1 등 기존 경로 및 root·/vocab990/, 사용자 동의, 원본·prev·legacy 보존, offline 쓰기·재시작 검증. [로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47087891507/job/144188749013) |
| ui-5 UI | 17 | ADR012/016/020 및 ADR024 실제 HTTP 레이아웃 2개. ‘ui-3에서 상태 표시줄 태그만 달라야 한다’는 ADR024 단독 변경 검사는 ui-4 고정 job에서 유지하고 ui-5에는 새 diff 범위·자산 검사를 적용했다. |
| 오프닝 | 97 | 기존 gate 시험 47개를 두 runner에서 재실행. 실제 host 종합 시험 3회(Chromium·Chrome·WebKit). [Chromium/Chrome](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47087891507/job/144188748762) · [WebKit](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47087891507/job/144188748899) |

ui-5 관련 합계는 **250회**다. 중복 실행을 포함한 TAP 수다. Windows에서는 최종 후보의 reduced motion·느린 cache 조회·손상 응답·저장소 읽기 차단·READY 이후 reload를 두 엔진에서 별도로 10/10 확인했다. 최초 저장 완료를 기다리지 않은 Windows WebKit reload에서는 보호 종료(host-stop)를 한 번 관찰했다. 원인 확정 및 실기기 일반화는 보류한다.

## 실제 재생 관측

각 행은 합성 FHD 수동 재생 / 4K cold 재생 순서다. cold 성공 경로는 QA 서버에서 data-safety 응답을 지연해 **미디어가 먼저 준비된 조건**을 만들었다. 일반 기기의 cold 재생 성공률은 측정하지 않았다.

| 엔진·시험 자산 | native ended / mediaTime | launch→ended ms | 첫 프레임 ms | dropped/total |
|---|---|---|---|---|
| Playwright Chromium · VP9/MP4 | true / 4.9s 양쪽 | 4876.2 / 4867.2 | 28.0 / 28.3 | 0/294 · 5/294 |
| Chrome · H.264/AAC | true / 4.9s 양쪽 | 4941.1 / 4941.0 | 56.9 / 52.4 | 0/294 · 1/294 |
| WebKit · H.264/AAC | true / 4.9s 양쪽 | 4901 / 4902 | 9 / 16 | 0/294 · 0/293 |

정지 주입은 mediaTime 0에서 deadline 종료. 실측 경과는 Chromium 5000.2, Chrome 4999.2, WebKit 5001 ms였다. 끝난 것으로 집계하지 않았다. 실제 host에서 FHD 선재생 대체, 무음 시작·명시적 소리 켜기, Escape, pagehide 이벤트, 미디어 오류·재생 거부, 재생 중 보호 전환, 원본 문자열 불변을 확인했다. 320/375/390/430 너비와 844×390 가로, 글자 확대 시 수평 넘침을 검사했다. OS 수준 강제 종료·실제 BFCache 왕복·iPhone 동적 글꼴은 별도 미검증이다.

## 실패 이력과 판정

초기 [CI 47086324759](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47086324759)의 영상 job은 FFmpeg 미설치로 시작하지 못했다. [47086706538](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47086706538)에서는 준비 대기 timeout이 발생했다. [47087336127](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47087336127)에서 pinned Linux Chromium이 H.264/AAC 조합에 빈 canPlayType 및 decode 오류를 반환함을 확인했다. 해당 조합의 완주는 계속 미검증이다. 최종 실행은 pinned Chromium에서 호환 합성 VP9 경로, 별도 Chrome과 WebKit에서 합성 H.264/AAC 경로를 검증했다. 합성 manifest 치환은 별도 HTTP 시험 서버의 응답에서만 수행하며 배포 후보의 승인 해시에는 영향을 주지 않는다.

기존 원본 Chromium 단독 시험의 2/4 완주·deadline 실패 2건은 원래 기록으로 유지한다. BUG-UI-003, BUG-PWA-001, 별도 BUG-UI-004, 실제 설치 상태 표시줄 흐림, 원본 영상 권리 및 iPhone 검증은 OPEN이다.

## 스크린샷·재현

[Chromium 합성 VP9](adr029-evidence/adr029-chromium-synthetic.png) · [Chrome 합성 H.264](adr029-evidence/adr029-chrome-synthetic.png) · [WebKit 합성 H.264](adr029-evidence/adr029-webkit-synthetic.png). 단색 시험 프레임이다. [Chromium 온보딩](adr029-evidence/chromium-reduced.png) · [WebKit 온보딩](adr029-evidence/webkit-reduced.png) · [Chromium 보호](adr029-evidence/chromium-blocked.png) · [WebKit 보호](adr029-evidence/webkit-blocked.png).

[원본 영상 없는 ui-5 정적 패키지](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47087891507/artifacts/15709491590). 압축을 풀어 별도 loopback origin에서만 열고 합성 기록으로 확인한다. 영상 cache가 비어 있으면 지연 없이 온보딩 또는 기존 홈이 표시된다. Chrome/WebKit H.264 경로는 아래 명령으로 재현할 수 있다. pinned Chromium의 대체 VP9 생성 명령과 HTTPS 전체 시험은 [전용 CI](../../.github/workflows/adr029.yml)에 있다.

~~~bash
git checkout --detach 07271a74198fec32e1e0aea788a0169b39af5adb
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install playwright install --with-deps chromium webkit
export RUNNER_TEMP="$(mktemp -d)"
git archive 1459701b6080fe7cc5145d2161e05ead87d4d598 workstreams/02-opening | tar -x -C "$RUNNER_TEMP"
python3 "$RUNNER_TEMP/workstreams/02-opening/synthetic-ci.py" "$RUNNER_TEMP/adr029-fixtures"
node workstreams/integration/adr029-host.cjs webkit
npm run test:pwa
node workstreams/integration/adr029-update.cjs
~~~

재현 환경은 독립 Ubuntu checkout, 전체 Git 이력, Node 22.16.0, 잠금 파일 기준 Playwright, FFmpeg·ffprobe·Python·OpenSSL이다. 영상 없는 일반 시작, 새 프로필 및 합성 상태만 사용한다.
