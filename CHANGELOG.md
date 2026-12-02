# CHANGELOG

## Unreleased — 2026-12-03 KST (관리 문서 / 독립 후보)
작성·갱신: 2026-12-03 KST | 담당: 00-2 개발 총괄 | 승인 상태: 사용자 지침 23–27에 따른 문서 관리 구현, 운영 통합·main 병합 미승인.

- Docs: 사용자 지침 23–27 기반 영구 지식 관리, MASTER_HANDOVER/DECISION_LOG/KNOWN_ISSUES/USER_REQUIREMENTS 추가, 기존 상태·시험·로드맵·변경 기록 보완. AGENTS.md는 ADR-023 담당. 문서 브랜치의 변경은 앱 버전 증가·출시가 아니다.
- ui-4: 독립 실행 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5, 상태표시줄 black-translucent 메타 제거 및 릴리스·SW 해시 갱신, 740/740 기존 검증. ui-4 QA 배포 및 iPhone NOT RUN. ADR-025 최신 보고 530c96f, 마지막 HTTPS ui-3. 상세 [TEST_CHECKLIST](TEST_CHECKLIST.md).
- 기타 후보: FSRS 독립 정합성 PASS/계측 CI FAIL, 삽화 Draft PR #3 CI SUCCESS, 실제 영상 원본 부분 실패, 어휘 미출시. 운영 포함 아님. [PROJECT_STATUS](PROJECT_STATUS.md).
- 운영 V3.4.1 및 데이터 계약 유지. main 병합·정식 배포 없음.

---


문서 기준: 2026-12-02 (KST) · 운영 V3.4.1 · 출시 커밋 e19e4a8e3b5300d8e8853c403e32cb64c379b3dc

기준 저장소 커밋 메시지에서 정리한 이력. 과거 버전별 동작을 재실행 검증한 것은 아님. 실제 날짜가 확인되지 않은 과거 항목에는 날짜를 추정하지 않는다.

## V3.4.1 — 정식 출시 (2026-12-02)
- Fixed: 부팅 방어·오류 안내, 저장/복원 중단 및 안전한 재확인, SW bounded recovery/무결성, BUG-UI-001 시험일 입력창, BUG-UI-002 줄바꿈.
- Data: schema2/legacy24-v1/영구 ID/학습 알고리즘/저장 키 유지. 아이콘·오프닝 등 신규 기능 제외.
- Tests: 최종 PR CI 46686182801 193/193 PASS, QA 5/5, 실제 QA PWA 및 Safari 신규 실행, 운영 5/5 및 alias 2/2, 사용자 운영 PWA 핵심 smoke PASS. 전체 개인 JSON 비교/운영 Safari 독립 시험 NOT RUN; 운영 세션 별도 확인 없음.
- Released: PR #2 merge e19e4a8e3b5300d8e8853c403e32cb64c379b3dc, Pages 46689394409 SUCCESS, 운영 응답 46689614537 SUCCESS. release v3.4.1-stability-1.
- Known issue: BUG-PWA-001 P0 OPEN, 원인 미확인/재발 가능. ADR-011 해당 릴리스만 차단 해제. 상세 PROJECT_STATUS ADR-011.

## V3.4.0 — 정식 출시 (2026-12-01)
- Added: 영구 ID, 스키마 2, legacy 원본 보존 이관, 검증된 백업/복원, revision 및 Web Locks 기반 저장 보호, 릴리스 자산 무결성 및 캐시 복구.
- Tests: 68/68 자동화 PASS, QA iPhone 핵심 시험 PASS, 운영 5/5 SHA-256 및 URL alias 2/2 PASS.
- Released: PR #1 merge 2c8696b82f05e8f38ba540ffcfce0a44ec52019b, Pages 46648418483 SUCCESS.
- Known issue: 운영 PWA 최초 실행/강제 종료 후 검은 화면 FAIL; iPhone 재시동 후 V3.4.0 실행 및 핵심 smoke 사용자 확인 PASS. 근본 원인 미확인, BUG-PWA-001 추적 제안. 운영 JSON 전체 비교/내부 SW 계측/운영 Safari 별도 smoke NOT RUN.
- ADR-007: 정식 출시 인정, 문서 재배포 CI 46650681670 SUCCESS 확인. BUG-PWA-001 P0 OPEN 정식 등록, V3.4.1 부팅 안정화 우선(분석 승인, 실행 변경 미승인). 기존 P0 출시 전 완료 유지.
- UI 두 결함 및 신규 기능은 이번 출시 제외. 자세한 승인 및 증거는 PROJECT_STATUS의 ADR-006 참조.

## V3.3.9 — 문서 관리 체계 (역사적 기록, 2026-12-01)
- README 보강 및 명세, 디자인, 로드맵, 이력, 학습과학, 데이터 스키마, 테스트, 현황 문서 추가.
- 앱 실행 파일, SW, manifest, 아이콘, 단어 ID 및 저장 키 변경 없음. 런타임 버전 V3.3.9 유지.

- ADR-001: 06번 분석 접수, DATA-01/02 및 QA-01/02 설계/테스트 기반 승인, 목표 V3.4.0, UX-02 분리 진행 및 데이터 보호 릴리스 게이트 결정. 실행 코드 변경 또는 테스트 수행 없음.

- ADR-002: 상세 설계 검토 및 DATA-01/02 동시 구현, QA-01 신규 안전성 시험, 이후 QA-02 개발 승인(feature/data-safety 전용). 기준 CI run 46607319420 성공 확인, 기존 5개 결함 미수정, 실제 iPhone 미검증. V3.4.0 배포/병합은 미승인. 이번 main 변경은 문서 전용.

- ADR-003: 후보 127973a 구현 결과 검토, CI 46613890624의 Chromium PWA FAIL/WebKit PASS 확인, 원인 진단·수정 및 조건부 격리 HTTPS 실기기 시험 계획 승인. 정식 배포/병합 미승인, main 실행 코드 변경 없음.

- ADR-004: 정확한 후보 95634d8 CI 46618835960 64/64 PASS 직접 로그 확인, 독립 HTTPS 시험용 패키지 및 사용자 수동 시험 승인. 실제 iPhone 및 P0 최종 완료 미검증, main 병합/정식 배포 미승인. 이번 main 변경은 문서 전용.

- ADR-005: 06번 실제 iPhone 핵심 시험 결과 인정, 잔여 파괴적/중복 수동 시험의 자동화 대체 승인(실기기 NOT RUN 유지), 최종 통합·운영 경로 검증 및 최소 실기기 확인 지정. UI 두 결함 V3.4.1 후보, UX-01-MOTION 등록. main 실행 파일 무변경, 정식 배포/PR 병합 미승인.

## V3.3.9 — c78e5ab
- 절제된 light-traced 로고, 액체 효과 제거, 두꺼운 완료 체크 복원.
## V3.3.8 — 8dd2b2d
- 기하학적 로고 효과 및 순차 완료 애니메이션.
## V3.3.7 — c28d68c
- 스파크 및 불규칙 액체 채움 실험(이후 제거).
## V3.3.6 — 40d1752
- SVG 윤곽선 및 상승 채움, 전환 개선.
## V3.3.5 — 8453a27
- 경과 시간 기반 한글 타이핑 및 로고 공개.
## V3.3.4 — 7ecd155
- 순차 웰컴 타이핑.
## V3.3.3 — ff8132a
- 목표 라벨, 카드 미리보기, 강조색.
## V3.3.2 — cd5e852
- 고대비 팔레트, 제작자 표시, 전환, 목표 점수 편집.
## V3.3.1 — ec14f9d
- 온보딩 전환, 시험일 프리셋, 실시간 카드 미리보기.
## V3.3 — 255ceb7
- 첫 실행 온보딩, 통합 카드, 정답 숨김 스키밍.
## V3.2 — 986978a / ec5dcf6
- 블랙 대비, 표제어 검색, 버전 라벨.
## V3 초기 — 8b6726a / 021d5e8 / 7a472fd / 7255188 / cac9a5f
- 어휘 미리보기, PWA manifest/아이콘/SW, 24개 벡터 삽화와 모바일 UI.
## 최초 커밋 — a521fd8
- 저장소 초기화.

향후 형식: 버전/날짜, Added/Changed/Fixed/Data migration/Tests/Known issues, 커밋 또는 PR. 문서만 변경 시 런타임 버전 유지.

---

## 06번 개발 브랜치의 이전 시험 이력 (역사적 기록)
아래 기록은 당시의 상태이며 최신 승인 및 검증 상태는 위 ADR-004/005 및 후속 시험 보고를 우선한다.

## Unreleased — feature/data-safety (V3.4.0 목표, 2026-12-01)
- Added: DATA_SAFETY_SPEC.md, Node VM 기준/결함 재현 테스트, Playwright Chromium/WebKit smoke, syntax 검사, GitHub Actions QA, 개발용 package 및 ignore 설정.
- Docs: 17개 과거 커밋 ID 매핑 조사, 신규 저장/백업/이관/복구/동시 실행 설계, 관리 문서 갱신.
- Tests: Node 22.16.0 발췌 VM 정상 8 PASS, 기존 결함 5 재현(안전성 FAIL), 예상 외 0. 전체 JS/SW/manifest 검사, CI, Playwright, iPhone/PWA NOT RUN. DNS 제한으로 lockfile/브라우저 설치 미완료.
- Runtime/Data migration: 없음. V3.3.9 유지, main 병합하지 않음. 실제 구현 승인 대기.


## Unreleased — V3.4.0 개발 후보 (ADR-002)
- DATA-01: 고정 문자열 ID, Map 조회, 자산 ID 이관. 기존 24개 내용 보존.
- DATA-02: v2 schema/legacy SHA-256/검증/복구/backup, Web Locks+revision+raw 비교, 단일 논리 action 저장. 기존 5개 결함 안전 assertion 통과(44a59236, 9e88faf).
- QA-01: V3.3.9 기준 SHA 별도 실행, 신규 Node 33/브라우저 8 PASS, 커밋된 lockfile npm ci PASS. 후속 raw 확인 race assertion 추가.
- QA-02: 버전 고정 cache/동의/복수 탭 차단, HTTPS PWA CI 46612073063 FAIL(1 실패+1 취소); 네트워크 단절 진단 시험 추가. 실제 iPhone 미검증.
- main V3.3.9 유지. Draft PR #1은 검토 전용. 배포 및 P0 완료 미승인.

후속 CI 46613356808(464d3a9): Node 기준 13/13, 신규 34/34(원본 확인 경계 추가 포함), 기존 브라우저 2/2, 신규 8/8, committed npm ci 및 문법 PASS. HTTPS PWA origin 단절 시험 WebKit PASS, Chromium은 waiting worker 확인 후 업데이트 적용 버튼 표시 20초 timeout FAIL. 로그에서 실제 실패 위치 확인(142524106454). 물리적 오프라인 emulation 실패 이력 유지. 후속 수정은 foreground에서 registration.waiting 재조회(3초 간격, 로컬 API/네트워크 요청 아님), statechange/foreground 및 활성화 전 최신 registration 확인. release marker v3.4.0-data-safety-3. 수정 후 CI 결과 확인 필요. 실제 iPhone 미검증/P0 미완료.


## Unreleased — V3.4.0 ADR-003 (release v3.4.0-data-safety-5)
- Diagnosed: Chromium 설치 fetching 정체, 실제 waiting null/DOM 미생성, async wait predicate 오류. 네트워크 내부 원인 미확정.
- Fixed: 순차 full-body fetch, 실제 waiting assertion, SHA-256 release asset 검증/온라인 동일 릴리스 복구, canonical root 및 혼합 모듈 차단, 별도 이관/업데이트 동의, 학습 중 적용 차단, 활성화 전 cache/client 재확인.
- Data: 이전 동일 3.4.x stable patch/schema2 읽기·백업 지원; future/unsupported 버전 거부. 저장 키/ID/학습 스케줄러 불변.
- Tests: 46617129594 SUCCESS; 46618156421 SUCCESS(기존 Node 13, 신규 37, 기존 browser 2, 신규 8, HTTPS PWA 4). 실제 hidden→visible/물리 비행기 모드 및 iPhone NOT RUN. CI package HOLD 생성. main/운영 배포 변경 없음.

## V3.4.1 안정화 구현 승인 당시 기록 (ADR-008, 역사적)
- 진단 CI 46653885237 11/11 취약 경로 재현(제품 수정 검증 아님). 근본 원인 미확정, BUG-PWA-001 P0 OPEN.
- fix/v3.4.1-stability에서 부팅·저장 취소/재시도·SW 방어 및 UI-001/002 최소 구현 승인. 기존 68+11 역사적 시험 및 후보 회귀 보존. 운영 실행 변경/병합/배포 미승인.
