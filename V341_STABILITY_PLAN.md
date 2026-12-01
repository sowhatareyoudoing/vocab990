# V3.4.1 안정화 구현 계획 — ADR-007
작성: 06 / 2026-12-01 KST. 상태: 설계·재현 단계, runtime 구현·배포 HOLD.
기준 3e88e045fcf9b386e7d718da9f3197ef369397d2, 운영 V3.4.0 / v3.4.0-data-safety-5. 현재 운영 파일 5개 동결. 00 승인 전 main 및 runtime 변경 금지.

## 1. 사실과 한계
ADR-006 운영 첫 실행/강제 종료 후 재실행 FAIL(검은 화면), iPhone 재시동 후 정상 및 기존 주요 기록/오프라인 학습 사용자 확인 PASS. iPhone 14 Pro Max, iOS 27.0.1(사용자 보고). 정확한 WebKit 프로세스/콘솔/SW 상태 없음. 원인 미확정, BUG-PWA-001 P0 OPEN. 데이터 손실 증거 없음은 전체 JSON 동일성 입증이 아님.
index.html L144 빈 main/nav 뒤 외부 blocking module, L171 module guard는 로딩 종료 후에만 표시, catalog/locks 등 초기 동기 예외는 retryOpen의 try 밖, L183 retryOpen의 finally에서 첫 render, storage digest/lock await 무기한 가능. setupUpdates의 자체 대기는 일반 렌더와 병행이므로 단독 원인이라고 단정하지 않음. sceneCurtain/animation.finished와 iOS launch/process 정체는 가설; 장애 화면은 DOM 내용 자체가 없는 상태인지 입증하지 않음.
sw.js ensureShell은 모든 필수 캐시 읽기/해시/복구를 navigation 전에 await. 12초 abort는 download fetch/body 경로 중심, CacheStorage 및 crypto promise 전체의 hard deadline이 아님. old worker exact bytes 정책 때문에 구 자산 누락 후 새 배포된 서버에서 old bytes 재구성 불가 가능. 정상 상태에서는 이 정책 유지. WebKit standalone OS launch/렌더러 hang은 페이지 코드가 실행되지 않으면 해결 불가.

## 2. 진단 결과 (frozen baseline)
진단 커밋 8b7ec18f37b1aa40b14926c8760e281cd4427531, CI 46653885237. Node job 142665005082 SUCCESS 5/5, freeze 5/5. PASS는 역사적 취약점 재현이지 제품 합격이 아님.
- 빈 정적 shell 확인.
- 실제 V3.4.0 store.open 합성 legacy + digest gate: stop() 뒤 digest 완료 시 KEY 한 번 쓰기 및 unblock 재현. stop은 cancellation 아님.
- 기존 v2 read 검증 정체: stop 이후 늦은 unblock, raw 불변/쓰기 0 재현.
- 실제 worker 함수 VM + CacheStorage mock: 두 ensureShell 호출에서 하나의 pending cache open 공유; rejection 후 repairPromise 정리 확인.
- 실제 worker 함수 VM + fake newer response: old expected hash 불일치 거부, cache write 0.
- Browser 진단 job 142665004663 SUCCESS, 6/6(Chromium 3, WebKit 3), fail/cancel/skip 0. 원본 로그 확인. Loopback HTTP secure context에서 SW 차단한 page-level fault isolation(/vocab990/): 모듈 요청 지연/locks getter 예외/digest pending 모두 실제 #app 빈 텍스트와 신규 저장 없음 재현; 지연 해제 시 정상 진행. Node+browser 합계 11/11 재현 PASS. 격리 HTTPS 기존/신규 worker end-to-end 및 실제 iPhone 장애 재현 NOT RUN.
첫 진단 commit 4efa3e9의 async wrapper Promise 객체 동일성 assertion을 실제 cache.open 호출 1회로 교정. 제품 코드 변경 없음.
기존 68개 시험은 그대로 보존, 이번에는 재실행하지 않음. 직접 컨테이너 DNS 제한으로 실제 파일은 GitHub CI에서 재현. 테스트 전용 workflow는 개발 브랜치 push 한정, deploy 없음.

## 3. P0 부팅 방어 설계 (구현 승인 요청)
- 정적 HTML 안에 접근 가능한 초기 문구/상태 영역, nav 숨김, no-script 안내. 외부 모듈 전 독립 bootstrap script; 모듈 로드 실패/구문 오류/초기 예외/Promise rejection을 구분. 이벤트 오류 문자열을 그대로 사용자 로그/외부에 저장하지 않음.
- BOOT_STATIC → MODULE_LOAD → CATALOG_CHECK → STORAGE_PROBE → CONSENT_REQUIRED(필요시) → VALIDATE → COMMIT(승인된 신규 생성/legacy 이관만) → RENDER → READY/PROTECTED. SLOW/ERROR는 대체 표시; app 콘텐츠의 성공 또는 보호 화면 렌더 확인 후 shell 제거. 기존 onboarding 로고/모션 및 성공 화면 그대로.
- 예시 시간 정책: 활성 화면 약 2초에 지연 안내, 15~20초에 확인/복구 화면(실측 후 조정할 제안). consent dialog 대기는 별도, background timer throttling/복귀 elapsed 재평가. timeout은 UI 상태이며 작업 취소 성공과 동일하지 않음. JS 실행 불가/문서 응답 전/메인 스레드 정체 시 앱 표시 보장 못함.
- 안전 retry: probe는 raw/legacy/prev 읽기만, schema/hash/ID 검증과 기존 raw 동일 확인. 기존 v2 정상 검증 시 자동 저장/버전 스탬프 금지. legacy 또는 완전 신규 상태 생성은 별도 명시 조건/동의 흐름에서만, 기존 정상 온보딩 동작 보존. timeout/오류 시 ready/allowed=false, 단일 실행 토큰으로 초기화 세대 관리; stale completion은 UI adopt/allow/update를 못함. store.open 내부 read/write 경계에도 토큰 검사 필요: await lock/digest 후 및 동기 write 시작 직전, 원본 raw/legacy/prev 재확인. stop() 단독 금지. 동기 setItem 이미 실행되었으면 취소 불가; 결과 불명은 재읽기 전 재시도·추가 쓰기 금지, 원본/후보 보존. 진행 중인 write가 settle하지 않은 상태에서 새 쓰기 시작 금지. 안전한 재확인은 읽기 전용, 명시적 복구/이관 동의 별도. reload 반복·초기화·자동 복원 금지.
- 보호 화면은 모듈이 없어도 실행 오류 안내가 가능하도록 최소 의존성으로 유지; raw export는 읽기 가능할 때만, 검증된 백업과 미검증 raw 명확히 구분. 원본 파일이 없거나 읽기 실패 시 정상 빈 데이터로 취급 금지.
- 로컬 in-memory 진단 whitelist: release, 단계, 오류 코드, 경과시간, visibility, standalone 여부, SW controller/installing/waiting 상태(가능할 때), 데이터 내용·URL query·raw/stack·개인정보 제외. 사용자가 복사할 경우에만 전달, 외부 telemetry/저장 데이터 변경 없음.
- worker: fetch navigation의 bounded recovery response(기존 503 보호 HTML 확장), cache read/hash/download/write 각 단계 구분; repair single-flight 유지, timeout 후 동일 작업을 재시작하지 않음. abort 가능한 네트워크만 실제 abort, await 중 cache/digest는 취소 불가. install/activate 검증 실패는 fail-closed, 캐시 변경 전후 및 activation 전 재검사, 미완료 설치 성공 금지. 다음 release 설치 요청은 명시적 registration.update() 또는 브라우저 정상 lifecycle 활용; 기존 cache가 온전하면 기존 실행/동의 흐름 유지. 구 캐시 누락+신규 서버는 mixed asset 금지, 보호 화면과 안전 종료/재실행 안내. 이미 배포된 3.4.0 SW 복구 HTML은 원격에서 바꿀 수 없으므로 이전 worker의 갇힘 여부를 별도 HTTPS 시험에서 확인하고 필요 시 추가 승인(강제 skipWaiting/등록 해제/삭제 금지). 새 worker라도 실제 활성화는 기존 sole-client 및 상태 확인 유지; 브라우저가 모든 기존 client 종료 후 정상 활성화하는 경로는 별개.
- 기존 저장 키/format/schemaVersion/datasetVersion/24 IDs/복습 및 backup validation 유지. APP=3.4.1과 새 release ID(제안 v3.4.1-stability-1), index/module/sw marker 정합성. cache 해시 4개와 배포 5개 SHA256 재생성. manifest/icon은 필요 없으면 바이트 유지. 새 데이터는 기존 patch writer에 의해 거부됨; 구버전 자동 복귀 금지.

## 4. UI 최소 범위
UI-001: 설정 화면 date input에만 별도 class와 block/width/max-width/min-width/box-sizing, 필요한 경우 WebKit appearance 및 내부 date value 정렬 검토. onboarding .dateRow 및 일반 입력, 레이아웃 토큰 무변경. 원인 후보는 native date intrinsic size; 실제 iOS CSS 계측 미수행. 320/375/390/430 CSS px, Chromium/WebKit bounding rect, horizontal scroll, date picker/변경/저장 및 iPhone 1회 확인.
UI-002: index.html의 restore(두 곳), repairLegacy, recoverSnapshot에서 literal backslash+n 4개 확인. 실제 개행으로 최소 수정, 사용자 확인 문구/승인 순서/validation 및 쓰기 경로 그대로. 대화상자 실제 message newline/취소 후 raw 불변/승인 후 정상 복원 regression.

## 5. 시험 및 CI 계획
역사적 68개 원본은 정확한 3.4.0 SHA에서 모두 재실행하여 보존. patch checkout에 동일 assertion의 current-runtime suite 재실행; hardcoded APP 3.4.0→3.4.1 mock/future version rejection은 고정 3.4.0 fixture→실제 3.4.1→future 3.4.2로 일반화, 이전 writer 거부와 read-no-write 유지. 기존 테스트 삭제·skip·assert 완화 금지. frozen diagnostic 11개는 baseline checkout에서 실행; 신규 patch에서 반대 안전 assertion 작성.
ADR-005 freeze 95634d8 절대 비교는 이번 3.4.0 historical job에 유지. V3.4.1 개발 gate: 기준 diff allowlist(index/data-safety/sw, approved tests/docs; manifest/icon unchanged), semantic checks/4 pinned hashes/3 release markers/appVersion/schema/dataset/catalog/syntax, full tests, push trigger fix/v3.4.1-stability + PR main. 승인 시 candidate exact SHA와 PR virtual merge/5 file byte freeze를 재지정. CI 조정도 승인 후. QA artifact script 현재 legacy+V3.4.0-candidate 이름 고정 → V3.3.9 및 V3.4.0 baseline, V3.4.1 candidate 3 ZIP (exact git SHA/manifest/re-extract). build only HOLD.
신규 safety assertions: initial static content before module completes; missing/malformed/wrong module; catalog/locks access throw; sync and rejection; no JS; delay and late completion; consent cancel/timeout, retry double click, generation stale, writes 0 before consent or after cancellation; V2 raw/legacy/prev byte equality; unsupported future; rendering exception; normal/onboarding/reduced motion regression. SW: cache open/match/crypto delayed/reject, corrupt cached bytes, old cache missing/new server, offline unavailable, bounded recovery, no duplicate repair or mixed bytes, failed candidate/sole client/explicit activation. Real HTTPS root and /vocab990/ in Chromium/WebKit; V3.3.9→3.4.0 historical and 3.4.0→3.4.1, optional direct 3.3.9→3.4.1, online/offline/reopen. New safety tests PASS only if protection confirmed; existing failure reproduction separately.
Actual iPhone isolated origin only after approval: old QA data backup, 3.4.0→3.4.1 launch/relaunch/update, one background/offline learning+reopen, date/restore dialog quick check. No actual records or production destructive tests, no repeated full manual suite. Actual root cause remains unverified unless original symptom reproduced and evidence links cause. Release requires 00 decision on defense sufficiency and remaining risk.

## 6. Implementation sequence and gates
1. 00 approve P0 design and scope including store startup guards and SW recovery.
2. P0 boot + storage guard logical commits, then SW bounded recovery, then each UI fix separately. Keep diagnostics separated. New release markers/hashes and CI tests; no new schema/learning/design.
3. Full historical and candidate CI, exact-head artifact, independent QA iPhone only with approval.
4. Report results incl FAIL/NOT RUN and unresolved cause; no main merge or production deploy until separate 00 approval.
References: MDN Window error/unhandledrejection and setTimeout (background throttling), Using Service Workers; WebKit storage policy and home screen lifecycle. General platform documentation is not evidence of actual iOS 27.0.1 fault.
