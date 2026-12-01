# TEST_CHECKLIST — 릴리스 검증 기준

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

이번 문서 작업: 정적 코드/트리/커밋 분석 수행; 실제 브라우저, 자동화 실행, iPhone 시험 미수행. 체크박스는 이후 작업의 실행용이며 통과 기록이 아니다. 테스트 데이터는 별도 origin/프로필 사용. 실제 백업 공개 금지.

## 변경마다
- [ ] 기준 HEAD 및 변경 파일 목록, 의도하지 않은 변경 없음.
- [ ] JS 문법 검사(인라인 script 추출 후 node --check), manifest JSON 및 SVG 검증.
- [ ] 자동 테스트(구축 예정): 고정 시계, scheduler·ID·저장·마이그레이션·세션.
- [ ] 실행 콘솔 오류/네트워크 오류 확인, 관련 문서와 버전 갱신.
- [ ] 롤백 경로와 원본 백업 검증.

## 기능/데이터 회귀
- [ ] 신규/기존 사용자 시작, 온보딩 4단계·스킵·재보기·reduced motion.
- [ ] 목표 점수 경계/직접 입력, 신규 목표 정수 1~100, 시험일 월말·윤년·미설정.
- [ ] 스키밍 known/learn, 목표 도달 및 후보 소진, 빈 큐, 팩별 시작.
- [ ] 연상 자료 on/off, 답 공개 전 뜻/예문/이미지 비노출, 발음/예문 발음.
- [ ] 기억 확인 전 평가 불가, 연속 정답 1→2→4→8→16→32→60일, 오답 10분, 기기 시간/시간대.
- [ ] 일시정지/재실행/재개, 세션 대체 취소/승인, 단계 끝 및 undo 동작 정의 확인(현재 마지막 카드 전환 후 undo 초기화).
- [ ] 북마크, 한국어/영어 검색·순위·빈 결과, 필터 및 취약 단어.
- [ ] 집계는 연상/복습 카드 처리 수와 일치; known/seen/due 및 최근 7일 확인.
- [ ] JSON 백업/복원 정상, 취소 시 무변경, 오류/미래 버전/ID 손상/잘못된 세션 거부(현행 미흡, 수정 후).
- [ ] ID 재정렬/추가 후 동일 단어 기록 유지(현행 위치 기반이므로 개선 후 시험), 저장 용량 오류, 원본 유지.
- [ ] 새 기기/스토리지 삭제 후 복원 절차.

## 실제 브라우저 및 iPhone
- [ ] Safari 및 데스크톱 브라우저 화면/콘솔; iPhone Safari 및 홈 화면 PWA 각각 기록.
- [ ] HTTPS 첫 설치, 온라인 초기 캐시→비행기 모드 재실행, 재연결 및 이전 캐시 갱신.
- [ ] 기존 기록 있는 이전 버전에서 업데이트 후 기록/북마크/설정/세션 보존.
- [ ] 320/375/390/430px 등 뷰포트, 가로/짧은 화면, Safe Area/키보드/확대 글자.
- [ ] 오프닝 중 스킵/탭 연타/백그라운드 복귀/오류 fallback; 체크 굵기와 잔상/잘림.
- [ ] VoiceOver, 터치 영역, 포커스 순서, 대비, reduced motion.
- [ ] 100/500/1,000/4,000개 테스트 데이터로 시작/검색/렌더/저장 성능 측정(향후), 기기 및 측정치 기록.
- [ ] 영상 채택 시 무음 자동재생 실패/저전력/오프라인/포스터 및 스킵 검증.

## 결과 기록
날짜(KST) / 앱 버전 / SHA / 환경(OS·브라우저·기기) / 테스트 항목 / 예상 / 실제 / PASS·FAIL·NOT RUN / 증거 / 후속 이슈.
릴리스 게이트: 데이터 손실/앱 실행 불가/세션 손상은 차단. 미수행 실제 기기 시험은 미검증으로 표시. 문서 전용 변경은 파일 diff 및 기존 실행 파일 blob 동일성 확인을 우선하며 런타임 시험 통과를 주장하지 않는다.

## QA-01 기준 시험 결과 (2026-12-01)
feature/data-safety · 실행 기준 c78e5ab · Node v22.16.0 · TZ=Asia/Seoul · 실제 코드 발췌 VM/가짜 storage. `VOCAB_SOURCE=excerpt.html node --test tests/baseline.test.cjs` (로컬 임시 발췌, GitHub에는 커밋하지 않음). 발췌 6087/226 UTF-16 code units FNV-1a 288dd2de/5f0e1f2c 일치. 로컬/원격 테스트 blob b52fcb86566f2266edbaf383c6a3f6c74eee7570 일치.
| 구분 | 결과 |
|---|---|
| 정상 기준 (ID, defaults, skim/reload, 전이, 일정, undo/북마크, restore, 빈 큐) | PASS 8/8 |
| KNOWN 기존 결함 (손상 raw 덮어쓰기, 미래/invalid backup, 경계 cursor, 저장 실패, 공유 저장소 stale writer) | 재현 5/5 = 안전성 FAIL 5 |
| 예상 외 assertion 실패 | 0 (검증 범위 한정) |
| 전체 script/SW/manifest 문법 및 Playwright Chromium/WebKit | NOT RUN |
| CI 및 실제 iPhone Safari/PWA, 오프라인 업데이트 | NOT RUN |
로컬 DNS 차단으로 npm/Playwright 설치 불가. package-lock.json 미생성; 네트워크 환경에서 생성·검토하고 npm ci 적용 필요. CI push 결과는 확인 불가(조회 도구 PR run 범위 제한). npm test는 저장소 루트의 실제 index.html을 읽도록 설계. KNOWN은 결함의 존재를 검증하는 시험이며 수정 이후 안전 assertion으로 전환. P0 릴리스 게이트 미충족.

## ADR-002 실행 결과 및 릴리스 차단 (2026-12-01)
2026-12-01 ADR-002 구현 기준: main 9da0b852c5346edc90176e77da75ffdcea678941 (V3.3.9 유지), feature/data-safety 코드·시험 SHA 464d3a9e458d1450f5ef801fdb32160acf3769f3. Draft PR #1 검토/CI 전용, main 병합 및 배포 금지. main 관리 이력만 feature에 병합(44a59236, 병합 전후 파일 diff 0). 실제 사용자 데이터 없음.
CI run 46611074405(44a59236) 직접 job/log 확인: 기존 Node 13(8 정상/5 결함 재현), 신규 Node 33(안전 30+catalog 3, SHA-256 포함), 기존 브라우저 2, 신규 Chromium/WebKit 8 PASS, fail/skip 0. npm lockfile을 해당 CI에서 생성하고 npm ci 성공 검증 후 커밋(69944b86), 직접 의존성 Playwright 1.56.1 및 core/optional fsevents의 registry/integrity 확인. CI run 46612073063(9e88faf)에서 커밋된 lockfile npm ci, 문법, 기존/신규 Node 및 일반 브라우저 모두 PASS. HTTPS PWA는 Chromium 150초 시간초과(취소), WebKit context.setOffline(true) 후 page.reload 내부 오류(FAIL), 0/2 PASS. 원인 확정 아님. SW 소스 V8 mock 4/4 PASS는 브라우저 시험 대체 아님. 이후 aac8a9c에서 확인 시점 raw/prev 재검사, 원본 크기 제한, 복구 UI, 테스트 정리 보완, release marker -2. 464d3a9에서 실제 origin 소켓 단절 방식과 단계 진단 시험 추가. 최신 CI 결과는 별도 기록 필요(이 문서 작성 시 미확정).
별도 Node baseline 13(5개 역사적 KNOWN)과 신규 안전성 시험을 혼동하지 않는다. 신규 CI에서 기존 결함 대응 safety assertion을 확인했으나 최신 수정 SHA 재검증 및 iPhone 필수. Playwright WebKit은 실제 iOS Safari/PWA 아님. HTTP loopback 일반 smoke, HTTPS self-signed loopback PWA 시험, 실제 외부 HTTPS 기기 시험을 구분. actual offline context 실패를 origin network outage 시험으로 대체했다고 은폐하지 않는다. 464d3a9는 추가 진단 시험으로 실제 비행기 모드 대체 아님.
실제 시험 배포 계획: 총괄 승인 후 별도 HTTPS origin(별도 호스트명, 기존 origin 동일 경로 금지), 먼저 c78e5ab V3.3.9 배포 및 합성 학습/설정/북마크/세션 생성, 같은 QA origin에 candidate 배포, Safari 및 홈 화면 PWA 각각 기존 기록 비교/복원/오프라인/재실행/다중 탭/Web Locks/저장 실패/업데이트 실패 시험. 실사용 기록 사용 금지. 시험 끝까지 main 및 서비스 origin 유지.

후속 CI 46613356808(464d3a9): Node 기준 13/13, 신규 34/34(원본 확인 경계 추가 포함), 기존 브라우저 2/2, 신규 8/8, committed npm ci 및 문법 PASS. HTTPS PWA origin 단절 시험 WebKit PASS, Chromium은 waiting worker 확인 후 업데이트 적용 버튼 표시 20초 timeout FAIL. 로그에서 실제 실패 위치 확인(142524106454). 물리적 오프라인 emulation 실패 이력 유지. 후속 수정은 foreground에서 registration.waiting 재조회(3초 간격, 로컬 API/네트워크 요청 아님), statechange/foreground 및 활성화 전 최신 registration 확인. release marker v3.4.0-data-safety-3. 수정 후 CI 결과 확인 필요. 실제 iPhone 미검증/P0 미완료.
