# Phase 4 시험 명세

실행 기준 커밋 `2b166acf5b05c6ee58b23e420c350c39e32f6b43`, 승인 부모 기준 `a9220323501a593de093864a9eea274af6981679`. Node 22.16.0, package-lock.json의 Playwright 1.56.1. 신규 의존성 없음. Ubuntu 작업별 세부 명령 및 exact SHA 검사는 [.github/workflows/learning-phase4-qa.yml](../../../.github/workflows/learning-phase4-qa.yml)에 있다.

| 시험 | 입력·경계 | 합격 기준 |
|---|---|---|
| native | beta/verify, migration-proof, domain, paged replay, frame/byte transport, supplement/checkpoint, telemetry 및 변조 복제본 | 동결 시험 전부 통과하고 변조 사본은 정확한 blob mismatch로 실패 |
| candidate / writer | 기존 V3.4.1 writer를 별도 탭에서 열고 lock 점유·해제·commit | 점유 중 준비 거부, 반복 준비 동일, 구 revision 진전 검출, 변경 원본 재준비 거부, 원본 누락 시 보호 |
| candidate / 명시적 복구 | 원본이 변경·누락된 준비 증거를 별도 loopback origin으로 복사 | 변조 거부, 중복 무효과, 전체 바이트 일치, 대상 localStorage 비어 있음, 원본 보호 판정 유지 |
| crash | 소유한 Linux 브라우저의 PID·PPID·PGID 검증 후 프로세스 그룹 SIGKILL | 준비 전, 준비 직후, 원본 정상 close 후 준비 각각 재실행. 원본 raw·prev·legacy 일치 필요. 준비 증거·원본 누락 보호 여부 별도 기록 |
| candidate / cold | 실제 서버 종료, 프로필 재실행. 별도 프로필에서 서버 종료와 offline flag 병행 | worker 응답과 실제 두 자산 SHA, 준비 조회, 온라인·콜드 페이지/worker cache SHA 전부 일치 |
| storage | Chromium/WebKit 실제 navigator.storage | estimate의 유효 usage/quota 및 persist/persisted의 boolean 응답. 미지원은 INCOMPLETE |
| remaining / 장애 | 동결 runner의 독립 합성 프로필, 32 MiB 상한, Chromium CDP quota override 포함 | 실제 학습 commit이 QuotaExceededError를 반환해야 실제 quota gate를 충족. 주입 오류 및 filler 바이트만으로 판정하지 않음 |
| restore | digest 확인한 #77 원본 artifact를 빈 별도 프로필에 명시적으로 복구 | 기존 데이터·guard·복구 해시, 중복·다음 명령, 원 장애 프로필 보존 |
| stress | 동결 엔진 양쪽 브라우저에서 실제 IndexedDB 100k recall | 102k commands·4000 memory·1000 sessions 및 원본/복원 full backup SHA 동일. capability 실패와 stress 판정 독립 |
| evidence | #77/#78 원본 ZIP 네 개 | 각각 총괄 승인 SHA-256과 일치. 로컬 및 Actions 보존 |

물리 ENOSPC·OS eviction·정확한 transaction 실행 중 SIGKILL·물리 전원 차단·실제 iPhone은 미실행. 실제 사용자 프로필·운영 서버·ui-4 접근 없음. 고정 시험 결과 및 CI 원본은 [결과 보고서](../PHASE4_PERSISTENCE_REPORT.md)에 기록한다.
