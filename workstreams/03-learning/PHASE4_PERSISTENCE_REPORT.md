# ADR-023 Phase 4 독립 저장 안전성 검증 보고서

2026-12-03 KST · 00-2 개발 총괄 제출 · learning v0.5.1-alpha.1

**부분 완료 / ADR-017 QA HOLD.** 준비 단계의 증거 보존과 중복 요청 처리, 구 writer 재진입 검출, 명시적 구조 복구를 구현하고 양쪽 엔진에서 검증했다. 최초 준비 직후 SIGKILL에서 원본 세 키 보존은 양쪽 모두 실패했다. 구 클라이언트의 재진입을 폐쇄할 수 없어 후보는 학습 쓰기 활성화를 제공하지 않는다. V3.4.1 운영 및 V3.5.0 출시 HOLD 유지.

## 실행 기준과 변경 경로

| 항목 | 값 |
|---|---|
| 브랜치 | `codex/adr023-phase4-persistence` |
| 승인 기준 / 동결 feature/learn-fsrs | `a9220323501a593de093864a9eea274af6981679` |
| 기존 엔진 / 최종 ADR-017 진단 | `a90099fb782b81f91c7d3d6c54c3a5131f41ccf0` / `f56e1e97251b658800c21a60313dd3b9e8eef30f` |
| 1차 실행 | `46bff0b03bea63cff7aae197208bee6034479b27` · [실행 47022077837](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022077837) · FAILURE |
| 최종 실행 | `2b166acf5b05c6ee58b23e420c350c39e32f6b43` · tree `0fbfc984198b3114dd90a3151c599db4eeae55c3` · [실행 47022686929](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929) |
| 비교한 main | `9fbe2a2f51086868a487c9c2c51f43db53cfbd63` |

실행 변경은 새 전용 workflow `.github/workflows/learning-phase4-qa.yml` 및 `workstreams/03-learning/phase4/` 아래의 `preactivation.cjs`, `recovery.cjs`, `fixture-bundle.cjs`, `fixture.cjs`, `server.cjs`, `browser.cjs`, `crash.cjs`다. 최초 보고 커밋 `2bdf4775baefac4e155c6d5260a9f78f218dc860`은 본 문서와 [프로토콜](phase4/PROTOCOL.md), [시험 명세](phase4/TEST_MANIFEST.md) 3개만 추가한다. 보고 커밋은 이 문서의 Git 이력에서 식별하며 최종 CI 판정을 반영한 문서 수정 SHA는 총괄 인계 메시지에 기록한다.

## 이관·복구 구현과 실패 원인

1. 준비 요청은 실제 구 writer와 동일한 Web Lock을 획득하고 원본 raw·prev·legacy와 catalog를 검증한다. 동결 엔진의 strict IDB transaction이 완료된 후 revision 0의 snapshot을 검증한다. 동일 입력의 재요청은 동일 sourceHash를 반환했다.
2. 기존 V3.4.1 구현을 두 번째 탭에서 열었다. lock 점유 중에는 후보 준비가 거부됐고, lock 반환 뒤 구 writer는 revision 7에서 8로 커밋했다. 후보는 변경 원본과 누락 원본 모두 보호 상태로 전이했다. 잠금 획득·표식·한 번의 일치 판정으로 이전 writer의 영구 폐쇄를 입증할 수 없다.
3. Linux의 소유 PID·PPID·프로세스 그룹을 확인하고 브라우저 그룹만 SIGKILL했다. 새로 쓴 localStorage 세 키는 준비 전과 준비 응답 직후 모두 두 엔진에서 사라졌다. 직후 시험의 IDB 준비 증거는 전·후 바이트 해시가 일치했다. 원본을 먼저 정상 종료한 대조군에서는 세 키가 보존됐다. 서로 다른 저장소의 durability 경계가 직접 관찰됐다. 브라우저 내부 flush 구현 및 물리 전원 차단의 동등성은 미검증이다. [Chromium 경계 로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146470) · [WebKit 경계 로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146578)
4. 준비 증거는 정확한 sourceHash를 지정해 읽기 전용으로 내보낸다. 별도 loopback origin에서 외부 digest, 내부 digest, 전체 snapshot·단계·revision을 확인한 뒤 전용 IDB에 보관했다. 변조 거부, 중복 무효과, 전체 바이트 재조회, 대상 localStorage 비어 있음과 원본 보호 상태를 두 엔진에서 확인했다. 합성 준비 증거 SHA-256은 `1d2d0f82c6e8a945385df84c40f2f42f8de995d1e64f67b04b0c3d95e5c44cf4`이다. 응답 유실 시험은 완료된 prepare를 같은 입력으로 재호출한 조건이다.
5. #77의 기존 active 구조 백업은 별도 빈 프로필에서 명시적으로 복구했다. 두 엔진에서 revision 4, events 2, count 1을 복원했고 중복 명령 후 해시가 그대로였다. 다음 명령 후 revision 5, events 3, count 2를 확인했다. 이 결과는 동결 엔진의 복구 시험에 해당한다. [Chromium](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146511) · [WebKit](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146464)

## 실제 회귀 및 대규모 저장·복원

| 항목 | 결과 |
|---|---|
| Node 22.16.0 동결 회귀 | beta 11/11, blob 46/46, 저장·이관 관련 91/91, 변조 복제본 검출. FSRS-6 4,390건 최대 오차 0, 상태 전이 120,000건. [native 로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146427) |
| Chromium / WebKit 대규모 저장 | 각 엔진의 동결 correctness 19개 그룹과 stress 통과. 각 100,000 recall, 102,000 commands, 12,000 cards, 4,000 memory, 1,000 sessions, revision 102002. 원본 source revision 7 유지. [Chromium](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146655) · [WebKit](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146485) |
| 전체 백업 SHA-256 | 두 엔진에서 원본·복원본 모두 `12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14`. source hash `0ebfb5a1e761b2be919c301df14c1b77217c4b7325f5cf6090e734b258d63a8a`. WebKit stress job의 최종 실패는 별도 StorageManager 검사에서 발생했다. |
| 후보에서의 신규 학습 명령 | 활성화 HOLD. 위 대규모 값은 동결 active 엔진을 실제 재실행한 결과다. 후보의 활성화 이후 성능이나 안전성은 미검증이다. |

## WebKit 오프라인·저장장치 검증

Windows 및 Ubuntu의 pinned Chromium과 WebKit에서 임시 프로필과 loopback HTTP 서버를 사용했다. 실제 서버를 내리고 프로필을 재실행한 시험과, 새 프로필에서 서버 종료에 Playwright offline flag까지 적용한 시험을 분리했다. HTML과 fixture script를 넣은 독립 worker로 두 파일의 응답 출처와 실제 SHA를 비교했다. [Chromium 후보 로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146536) · [WebKit 후보 로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146561)

| 항목 | Chromium | WebKit |
|---|---|---|
| 서버 종료 후 cold relaunch | worker 응답·두 파일 실제 SHA·준비 증거·페이지 및 worker 캐시 SHA 일치 | 내장 응답·두 파일 실제 SHA·준비 증거 재조회 성공. 페이지와 worker의 cache body는 모두 누락되어 복합 검사 FAIL |
| offline flag 추가 | PASS | navigation internal error, FAIL |
| 실제 StorageManager | estimate와 persist/persisted 결과 측정 COMPLETE. false 응답 그대로 기록 | 세 API 미지원, INCOMPLETE |
| 제한된 저장 압력 | 32 MiB 상한 내 학습 쓰기 성공. native QuotaExceededError 재현 NOT RUN. | 32 MiB 상한 내 실제 학습 쓰기 성공. 학습 transaction의 native QuotaExceededError 재현 NOT RUN |

WebKit의 내장 shell은 서버 종료 조건의 부분 개선이다. 실제 Safari, 독립 실행 PWA 및 운영 환경에서 같은 결과가 나오는지는 미검증이다. export 크기를 물리 사용량 또는 quota로 환산하지 않았다. 물리 ENOSPC, OS eviction, 정확한 transaction 진행 중 kill, 실제 전원 차단은 NOT RUN. 실제 iPhone, 운영·QA 배포, 사용자 데이터 이관은 미실행이다.

## CI와 증거 보존

최종 CI 47022686929는 2차 시도까지 종료됐으며 종합 판정은 **FAILURE**다. 첫 시도의 Chromium remaining 작업은 Ubuntu 패키지 색인을 받던 중 90분 제한에 도달해 취소됐다. 시험 본문과 결과 파일 생성은 미실행이었다. 해당 작업 하나만 같은 실행 SHA에서 재시도했다. StorageManager와 서버 종료 후 콜드 재실행은 PASS, 최초 SIGKILL 후 원본·표식 무결성 검사는 FAIL이다. 32 MiB 제한에서 실제 학습 쓰기가 성공해 native quota 오류 판정은 NOT RUN이다. [첫 시도 원본](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146585) · [단일 작업 재시도 원본](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/144088792456)

- #77·#78 원본 ZIP 4개를 내려받아 승인 SHA-256 4/4를 재확인했다. [Actions 보존본](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/artifacts/15679407886)의 외부 SHA-256은 `f1cd98656ff02855e159c22272c760552c8a1607017bd94aee42151eaf2c184a`다. 별도 Windows 폴더 `vocab990-adr023-phase4-evidence`에도 보관하고 원본 각각을 다시 해시했다. [보존 작업](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146241)
- 원본 artifact ID / SHA-256: 15674449080 / `2763d3be437abea99b4ae69737bbd3311ca7699d9e2a620fee51694ae39ea4c8`, 15674114536 / `b758392939c17c604ecb8a1b4dc57bbec0b73f543addac39f4946365cc0b308c`, 15676466081 / `316259418e022403422a437eb3428f267afb60184663e0d1d19bee03f60b4a88`, 15676510970 / `f3a1d3303d00530e4233fdcc40132aea33cc60f95f6d5b20af3aa607a5259e8a`.
- Phase 3 날짜 후보 ZIP·안정판 ZIP·manifest 로컬 SHA-256도 3/3 승인값과 일치했다. 이전 ADR-017 #72·#76·#77·#78의 실패 기록을 보존했다. 초기 Windows 시험에서 시험용 lock 해제와 구 writer commit이 경합한 실패가 있었고, 잠금 해제 Promise의 실제 완료를 기다리도록 시험을 수정한 뒤 두 엔진에서 구 writer commit과 후보 거부를 재확인했다.

## 총괄 판정 요청

독립 브랜치의 준비·증거 복구 기능만 부분 검증으로 접수하고 ADR-017 QA HOLD를 유지할 것을 요청한다. 활성화 검토에는 기존 설치·오프라인 재진입까지 포함한 writer 퇴역 계약이 필요하다. R2·R3에는 지원 대상 WebKit에서의 cache body·오프라인 재실행·StorageManager 증거가 필요하다. V3.5.0 출시, Phase 5 통합 및 실제 기기·데이터 접근은 별도 총괄 결정 사항이다.
