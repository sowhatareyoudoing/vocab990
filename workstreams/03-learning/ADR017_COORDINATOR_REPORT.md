# VOCAB 990 — ADR-017 최종 담당 검증·인계 보고서
보고일: 2026-12-03 KST
보고자: 03. 학습 시스템·FSRS
수신: 00-2. 개발 총괄 및 로드맵
버전: v0.5.0-alpha.2
브랜치: feature/learn-fsrs
**판정: 승인 범위의 독립 구현·실행 증거·위험 평가·인계 문서 완료 / 부분 검증 종료 승인 요청 / ADR-017 QA HOLD / V3.5.0 출시 HOLD.**
본 문서는 이전 진행 중 보고를 대체한다. 전체 QA PASS 또는 결함 해소, 통합 승인, 실기기 검증이나 출시 완료를 의미하지 않는다.

## 1. 기준 및 변경 범위
원 승인 ADR017_PERSISTENCE_TASK.md blob fe11f240e8609ee4f1e33ffaecae833f4af4fee6. 독립 저장 엔진 검증 기준 a90099fb782b81f91c7d3d6c54c3a5131f41ccf0; 최종 실행 후보 f56e1e97251b658800c21a60313dd3b9e8eef30f. 기준 이후 실행 코드 차이는 담당 remaining-browser-qa.cjs와 전용 workflow뿐, 나머지 세 경로는 문서. FSRS/영구 저장 엔진 계약 변경 없음. main 읽기 전용 확인 9fbe2a2f51086868a487c9c2c51f43db53cfbd63. 운영 V3.4.1, 실제 사용자 자료, 실제 IDs/키/스키마, 04/05/06/ADR-023 Phase3, main 병합·배포 변경 없음. 동결 46개 및 기존 기준 보존. 보고서 커밋은 [skip ci] 문서 전용이며 새 시험 면제가 아니라 검증된 실행 코드에 관한 증거 기록이다.

## 2. 구현 범위 및 검증된 기준
FSRS6-core-v0.2.0, 21 params, pinned ts-fsrs 40d46835e2b96d1e92c097d5f21342ff56605f26 (MIT), binary-due-first-v1, retention0.9, lapse10분 실험 정책 유지. source-derived oracle 비교이며 전체 ts-fsrs 패키지/실제 학습효과 동등성 주장 아님. 독립 synthetic localhost IndexedDB: 원본 보존·staged→intent→active/restore-staged·uncertain recovery, atomic event/revision/session/memory/count/projection, multi-tab CAS 및 eventId 재시도, read-only rescue, append-only journal, paged replay, versioned JSON/frame/byte backup, settings/bookmarks 및 non-graded observations, 검증용 checkpoint. 단일 authoritative DB; 원본 외부 guard 유지. 기존 raw/prev/legacy/metadata 보존, unverified known 및 기존 due 유지, 첫 적격 회상부터 기억 갱신, 가짜 기억/grade/history 금지. 실제 사용자 데이터 및 운영 schema 미적용.
동일 기준 CI #72 (Run46909308501): native Node22.16.0 beta11/11 suites, 46/46 locked blobs, negative lock detection, FSRS4390 numeric checks maxError0, 120000 transitions PASS, ADR017 91/91 groups (27+16+8+12+8+12+8). 연구 정책 승격 HOLD.
Chromium141.0.7390.37 / WebKit26.0 실제 브라우저 각각19/19 기능 그룹 및 100000회 회상, 102000 commands, 4000 memory, 12000 catalog cards, 1000 sessions, 0 claims, revision102002/sourceRevision7, strict durability 관측, 양쪽 integrityStatus/stressStatus PASS. 원본/복원 전체 SHA256 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14 일치. 전체 #72 FAILURE (WebKit telemetry INCOMPLETE), Chromium SUCCESS. 단일 CI 호스트 측정: Chromium/WebKit append median2.3/3ms, p95 13.6/4ms, max143.3/29ms, cold replay2241.7/2244ms, backup3243.3/3192ms, restore51312.6/20150ms, JSON45140335 bytes. 성능은 기기 결과 아님. strict durability가 전원 차단 보장은 아님.

## 3. 잔여 실제 시험 결과 및 장애 분류
| 항목 | Chromium | WebKit |
|---|---|---|
| StorageManager (#72/#76) | COMPLETE / permission false | INCOMPLETE / 세 API UNSUPPORTED |
| 실제 학습 write QuotaExceededError (#76) | NOT RUN | NOT RUN |
| 초기 이관 직후 SIGKILL (#77) | FAIL | FAIL |
| 위 SIGKILL 후 기존 IDB 및 rescue SHA (#77) | PASS | PASS |
| 위 원본 누락 시 write 차단 (#77) | PASS | PASS |
| 정상 initial close 이후 SIGKILL (#77) | PASS | PASS |
| 명시적 별도 프로필 rescue import (#78) | PASS | PASS |
| 독립 shell 완전 offline cold start (#76/#77) | PASS | FAIL |
| WebKit Cache.put 최소 대조 (#78) | 해당 없음 | FAIL |
| WebKit literal SW server-stop sub-observation (#78) | 해당 없음 | PASS (복합 시험 FAIL) |
| WebKit literal SW offline-flag 대조 (#78) | 해당 없음 | FAIL |
#76 Run46926689977: 두 작업 FAILURE. Chromium CDP 1MiB override 응답 수신했으나 32MiB filler 저장 및 실제 recall commit 성공; WebKit bounded32MiB도 성공. Native quota error 미재현, physical ENOSPC와 injection 구분. Chromium offline: 서버 정지, network offline, persistent profile 새 실행, cache control, 원본 해시·중복·후속 commit PASS. WebKit 미지원 StorageManager secure context의 ephemeral/persistent 양쪽에서 확인. estimate는 사용량/한도 추정이며 persisted/persist false는 permission 부여 아님. 대체 logical byte/count 측정은 실제 origin quota가 아니다.
#77 Run47014547573: 두 작업 FAILURE. 즉시 SIGKILL 뒤 localStorage source/fence 모두 누락, IDB8개 store 및 read-only rescue hash 정확히 보존, source missing 후 write 차단 및 hash 불변. 작은 fixture의 데이터 손실은 관찰되지 않았으나 정상 재개 FAIL. Initial clean close 후 새 recall을 추가한 settled case는 두 엔진 모두 SIGKILL 후 source/fence/IDB/중복/새 commit PASS. 시간/저장 경계 관련 증거이며 특정 브라우저 내부 원인 또는 일반적 crash durability 보장 아님.
#78 Run47015851100 (정확한 commit f56e1e97251b658800c21a60313dd3b9e8eef30f): Chromium143945023328 SUCCESS, WebKit143945023240 FAILURE, overall FAILURE. scope guard PASS, 기존 beta/100k jobs SKIPPED. 양쪽 실제 run77 구조 백업을 별도 empty synthetic profile에 명시적으로 import: 원본/복원 hash 9fba7f107a5a452b6f1e95686ca31ce93dbde276d0af1a069b653eff45aa6e76, revision4/events2/count1, staged write blocked, activation, clean reopen, duplicate idempotence PASS; 후속 recall revision5/events3/count2 hash0e504c453044ed50536eaeeb05b15f57b36672cc1895e4f7300df02e822547a3. 원래 crash profile은 수정하지 않음. 이것은 별도 복구 성공이며 최초 이관 직후 장애 해소 아님.
WebKit #77 active controller/cache name exists but page and worker keys empty, full cold offline navigation internal error. #78 minimal test independent of learning assets: page/worker Cache.put followed by keys[]/value null in both cases. HTTP server stopped without emulation: literal worker response200, correct marker/body hash and zero origin network succeeded in same running context, composite FAIL due cache. Offline flag alone: same cache problem and navigation internal error. No exact internal bug identification; no workaround declared. Full offline gate remains FAIL. Neither a synthetic literal response nor warm offline transaction proves cold launch of actual PWA.

## 4. 안전한 종료 및 미해결 위험
기존 기준 완화 금지. QA HOLD를 유지하고 00-2에 부분 검증 종료/인계 여부 결정 요청. 아래 사항이 필요한 경우 별도 승인 또는 안전한 시험 환경 확보 후 진행:
- R1 initial activation crash (FAIL, 통합 차단): 외부 원본/보호 표식과 IDB는 하나의 transaction이 아니다. source/fence 누락 또는 noncooperative old writer 가능 시 자동 재개·자동 원본 복원 금지. 원본과 IDB 구조 백업 별도 보존, 쓰기 차단, 명시적 forward recovery. 실제 활성화 프로토콜 설계 시 independent preactivation durable evidence, old-client closure 검증 및 crash boundary를 먼저 정의; 단순 대기시간/close 강제/guard 생략은 해결책 아님. 별도 설계 승인 후 scoped regressions and 100k if execution contract changes.
- R2 WebKit offline (FAIL, 통합 차단): 최소 재현과 실측 실패 보존. 지원 환경 확보 후 cache body SHA, controlled cold launch, offline emulator와 actual network loss 분리, production shell과 합성 shell 구분. 기존 PWA/SW 변경 금지. WebKit port 제한이라고 확정하거나 실제 Safari에서도 실패한다고 단정 금지.
- R3 WebKit storage telemetry (INCOMPLETE): 실제 iPhone 지원 확인 전 임의 PASS 또는 가상 quota 금지. logical backup bytes, event counts, read-only host profile bytes 등 대체 진단은 별도 지표. persisting permission/durability/eviction 구분.
- R4 actual quota/physical disk exhaustion/OS eviction (NOT RUN): injected quota/abort PASS와 구분. Bounded32MiB에서 quota 재현 실패; shared host 또는 실제 개인 기기 가득 채우기 금지. 필요 시 disposable limited-volume host with external backup, verified quota failure on learning transaction, exact pre/post hash and retry. Intentional origin clear는 실제 OS eviction 아님.
- R5 exact in-flight process kill/physical power cut (NOT RUN): page close/acknowledged SIGKILL과 구분. verified commit boundary and pre/post state only, external backup and idempotent retry. 실제 전원 차단 보장 없음.
- R6 performance: 100k browser JSON restore verified; native frame/byte stress does not establish persistent 100k streamed IDB restore. optional250k, actual peak browser memory, direct long-task stats, checkpoint save/read performance on device NOT RUN/not measured; heartbeat proxy not main-thread proof. 100k full replay~2.24s on CI only. Maintain full replay and compact checkpoint revision invalidation; do not skip old log validation, drop history or promote tail-only optimization absent trusted design and measured need.
- R7 iPhone/real migration/integration NOT RUN (separate approval). Synthetic host evidence cannot establish device durability, deployment or TOEIC improvement.
No further blind rerun or feature growth recommended under ADR017. No changes to acceptance gates. Reopen only for a specified fix, new supported environment or approved next design.

## 5. 후속 담당자 기술 인계 (제안 계약; 운영 구현 승인 아님)
Repository branch feature/learn-fsrs; authoritative tested engine baseline a90099f, diagnostic runner f56e1e9. Read ADR017_PERSISTENCE_TASK.md, LEARNING_SPEC.md, INTEGRATION_CONTRACT.md (earlier proposed contract), PERSISTENCE_ADR017_REPORT.md, ADR017_REMAINING_QA_REPORT.md and this final evidence first; older reports retain chronological context; this final decision supersedes earlier pending statuses. Review latest main and 04/06 contracts before implementation.
- persistence/domain.cjs, simulator/model-v2.cjs, supplement.cjs: immutable typed event payloads, global monotonic time/revision, eligible recall only, non-graded observations not memory/daily/cursor changes. Known legacy claims remain unverified. No real word/sense/card ID allocation or 1-to-many history duplication; 04 mapping/05 answer exposure/06 storage constraints are preserved.
- persistence/database.cjs and idb-kernel.cjs: transaction complete acknowledgement; revision CAS; eventId exact payload dedup; exclusive same-profile card claim; blocked on drift/unknown commit; reopen/readback before retry. 8 stores meta/source/cards/events/memory/sessions/claims/daily. Synthetic localhost only, separate from production. No old writer closure proof from caller flag alone.
- paged-replay.cjs, verified-checkpoint.cjs, frame-backup.cjs, frame-restore.cjs, byte-transport.cjs, node-file-transport.cjs: validated deterministic replay, bounded stream framing, strict integrity and staged restore; SHA256 is integrity not authentication. Full history retained. Export rescue even if guard blocks, only after internal replay checks. Preserve existing data and original backups; import into verified empty target, confirm source/raw/revision/hash, explicitly approve activation; no automatic replacement/rollback or deleting original data; no downgrade that discards new events.
- QA: Node22.16.0 and pinned Playwright from existing npm lock. Existing dedicated branch workflow .github/workflows/learning-persistence-qa.yml. Full normal path: beta/verify.cjs, migration/migration-proof.test.cjs and seven persistence native groups as workflow, browser-qa.cjs <engine> --stress. Targeted path explicitly labeled only, baseline scope guard, remaining-browser-qa.cjs modes --recovery-diagnostics and --artifact-recovery. Prior #78 uses #77 exact synthetic artifact; do not depend indefinitely on expiring Actions artifacts. Preserve logs, hashes, metadata and download artifacts under approved retention; do not claim separate archive validation if only CI logs checked. New run should be intentional, not docs-only repeat. #73–75 invalid YAML failures, #76–78 real targeted failures retained.
- Future iPhone approval plan: record model/iOS/version, Safari vs standalone, origin/pinned SHA; use independent synthetic profile, verified external backup; exact source/revision/hash and 4k/100k history cold-start/backup/restore; Home Screen airplane mode launch, force quit after commit, uncertain commit idempotence, local storage capability, safe quota and recovery where reproducible. Avoid production PWA deletion/reinstall/actual data migration, do not intentionally exhaust personal device. Physical eviction/power cut remain NOT RUN unless controlled separately. Coordinate 04 vocabulary, 05 grading/exposure, 06 migration/PWA, 00 integration approval.

## 6. 검증 자료 및 종료 요청
- #72 https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501 (FAILURE; full baseline)
- #76 https://github.com/sowhatareyoudoing/vocab990/actions/runs/46926689977 (FAILURE; capability/quota/process/offline)
- #77 https://github.com/sowhatareyoudoing/vocab990/actions/runs/47014547573 (FAILURE; crash source/fence and IDB rescue isolation)
- #78 https://github.com/sowhatareyoudoing/vocab990/actions/runs/47015851100 (FAILURE; both rescue imports pass, WebKit minimal failures)
- #77 artifacts Chromium15674449080, WebKit15674114536; #78 Chromium15676466081, WebKit15676510970 listed available at reporting time; raw logs inspected. Detailed measurements and limitations in ADR017_REMAINING_QA_REPORT.md.
00-2 승인 요청: 현재 담당 범위의 개발·부분 검증·기록 및 인계 제출 완료를 인정하고, 잔여 실패/미실시 항목을 통합 전 차단 조건으로 유지할지 및 별도 후속 승인 여부를 결정해 달라. 이 요청은 전부 PASS 또는 출시/운영 통합 승인 요청이 아니다. 담당자는 자체 종료 승인하지 않는다. ADR017 QA HOLD 및 V3.5.0 출시 HOLD 유지. 사용자에게 즉시 추가 실기기 시험 또는 앱 변경 요구 없음.
