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
