# ADR-028 Phase C 기술 인계서 및 재현 절차
2026-12-03 KST | L01 → L00 / Phase C 담당자 / 00-2 총괄
목표: Phase B 제한적 독립 기술 시제품의 검증된 상태를 넘기고 C–E 권리 및 공정 비교를 위한 사용 경계를 명시한다. 이번 문서는 실제 샘플 선정, 신규 원천 수집, 언어 검수, 코드 변경을 수행하지 않는다.
## 1. 고정 참조
Repository sowhatareyoudoing/vocab990, feature/lexical-engine-adr028. 검증 코드 실행 SHA 53bc4b47ff9e341a1119774e1cce70a450bc505b, [CI47075645572](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47075645572) SUCCESS, Node22.16.0, Linux hosted runner. 최종 보고 PHASE_B_FINAL_REPORT.md, CI 확정 ADR027_REGRESSION_REPORT.md. 이전 승인 ADR027 baseline 31ef6c6563be2b7298d4454601081d5c1897c554; frozen suite b7b266e6634a05e4bd9de6f739b3dbd238ee5793. 코드 경로 workstreams/04-vocab/lexical-engine/. 실행 SHA와 이후 문서 전용 체크포인트를 혼동하지 않는다. 
읽기 우선순위: ADR028_LEXICAL_ENGINE_TASK.md, QC_RELEASE_CONTRACT.md, PHASE_B_FINAL_REPORT.md, REVIEW_PACKET_CONTRACT.md, REVIEW_DELTA_CONTRACT.md, SYNTHETIC_LEDGER_CONTRACT.md, ANCHORED_STORAGE_CONTRACT.md. 권리 검토 시 PHASE_A_CHECKPOINT.md와 CATALOG500_THIRD_PARTY_NOTICES.md 및 관련 역사 핀을 참조. 대용량 원장·패킷을 채팅에 전체 복사하지 않고 필요한 ID/필드와 요약만 추출한다. 기존 source snapshots 원본은 내부 참조만; 외부 전송/재배포 금지.
## 2. 실제 입력과 시험 전용 입력 구분
B1은 exact pinned genesis만 수용. 500/616/25, 4 source snapshots/6 pins, 1147 events. B3 및 B4 읽기 전용. B2/5/6/7-1은 고정 기준 위 합성 HOLD 시험만. B2 exact qc-direct-v0521 evidence admission 대상 6 slots, 610은 HOLD_NO_B2_EVIDENCE; 실제 언어 수정과 QC 승격 금지. B7-2 SCALE_FIXTURE_ONLY는 가상 fixture-word/slot/ref ID로 분리되고 B1/B2가 입력을 거부한다. 4000 합성 성능은 전체 실제 엔진 확장 인증이 아니다.
| 모듈 | 인터페이스/주의 |
|---|---|
| verify-baseline.cjs / migrate-baseline.mjs | 입력 pin/hash/identity, stdout NDJSON; original never written |
| audit-migration.cjs / audit-csv.cjs / audit-history.cjs | 독립 field/ID/CSV/history 비교, 역사 pin은 full Git history 필요 |
| replay-genesis.cjs | replay(genesisBytes) -> state, checkpoint; canonical/hash |
| build-risk-queue.cjs | build(genesisBytes), HIGH first then original priority and stable IDs; 고위험 휴리스틱, QC 아님 |
| build-review-packets.cjs | manifest/packet/template/all [max size 5..10] [0-based index]; verify-packet/set/response; packet metadata only, original source refs retained |
| validate-review-delta.cjs | validate(genesisBytes,canonicalEnvelopeBytes); 1..100 changes, exact fields, B1 parent/prior hash, separate fixture actors, mode SYNTHETIC_ONLY/HOLD; no real apply |
| synthetic-ledger.cjs | read/submit; local real os.tmpdir child lexical-b5-*, exact B5 current parent; append APPLY/CANCEL/RESTORE, retry NOOP; immutable B1 |
| export-review.cjs | make/verifyFiles/exportFiles, os.tmpdir child lexical-b6-*; 11-file internal-only projection, legacy non-atomic |
| anchored-storage.cjs | readTrusted/publish/verifyPublished; independently retained exact checkpoint and lexical-b7-out-*; preferred atomic internal bundle for test; no production |
| synthetic-scale.cjs | isolated fixture stages only; not production input/validator |
| adr027-regression.cjs | frozen/sidecar offline suites, read-only, no source fetch |
## 3. 재현 절차 (향후 승인된 재검증 시에만; 이번 단계 미실행)
아래 명령은 이미 성공한 전용 CI의 핵심 재현 절차이며 이번 B7-4에서 실행하지 않았다. 별도 clean checkout/worktree에 검증 SHA를 고정하고 기존 branch/working data 변경 금지. Git 전체 이력 사용, Node22.16.0; npm install/paid API/credentials 불필요. 이미 존재하는 repo clone에서 다음을 별도 임시 영역에서 실행한다. CI 원문 .github/workflows/lexical-engine-adr028.yml 이 권위 있는 전체 명령과 환경(allowed-path/negative copies/clean-tree checks)을 정의한다. 전체 CI를 반복해야 할 때만 해당 원문을 사용한다.
```bash
# Existing clean clone, Git objects for exact commits must already be available.
git worktree add --detach /tmp/vocab990-b7-repro 53bc4b47ff9e341a1119774e1cce70a450bc505b
cd /tmp/vocab990-b7-repro
set -euo pipefail
test "$(git rev-parse HEAD)" = 53bc4b47ff9e341a1119774e1cce70a450bc505b
test "$(node -v)" = v22.16.0
e=workstreams/04-vocab/lexical-engine
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node "$e/verify-baseline.cjs"
node "$e/migrate-baseline.mjs" > "$tmp/genesis.ndjson"
node "$e/migrate-baseline.mjs" > "$tmp/repeat.ndjson"
cmp "$tmp/genesis.ndjson" "$tmp/repeat.ndjson"
printf '%s  %s\n' 5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a "$tmp/genesis.ndjson" | sha256sum -c -
node "$e/audit-migration.cjs" "$tmp/genesis.ndjson"
node "$e/audit-csv.cjs" "$tmp/genesis.ndjson"
node "$e/audit-history.cjs" "$tmp/genesis.ndjson"
node "$e/replay-genesis.cjs" "$tmp/genesis.ndjson" > "$tmp/state.json"
node "$e/build-risk-queue.cjs" "$tmp/genesis.ndjson" > "$tmp/risk.json"
node "$e/build-review-packets.cjs" "$tmp/genesis.ndjson" manifest 8 > "$tmp/manifest.json"
node "$e/build-review-packets.cjs" "$tmp/genesis.ndjson" packet 8 0 > "$tmp/packet.json"
node "$e/build-review-packets.cjs" "$tmp/genesis.ndjson" template 8 0 > "$tmp/response.json"
node "$e/build-review-packets.cjs" "$tmp/genesis.ndjson" verify-packet "$tmp/packet.json"
node "$e/build-review-packets.cjs" "$tmp/genesis.ndjson" verify-response "$tmp/packet.json" "$tmp/response.json"
git diff --exit-code
test -z "$(git status --porcelain)"
```
Expected genesis bytes 4880387, stateSha256 2efe56d1becaa7ff12840ef8f402868cdb3e495abef304ad7fa0108615e1596c; B1 checkpoint digest 3cc4ecdd38def5b5b14fc772183db9d60386a31eb8d2af4f7bcb7aee74121147; B4 default size8 => 63 packets, standalone bytes3771424, no network transfer. Template has holds NOT_RUN for all packet slots and delta null. Do not submit an actual language review as B2 fixture. For anchored read/publish use independently retained trial checkpoint exact canonical UTF-8 LF (no wrapper), not freshly derived from potentially shortened ledger. See B7-1 contract; no actual mutation needed for Phase C.
Full relevant offline regression (future authorized reproduction only; same e/tmp from above):
```bash
node "$e/test-migration-negative.cjs" "$tmp/genesis.ndjson"
for suite in replay-genesis validate-review-delta build-risk-queue build-review-packets synthetic-ledger export-review anchored-storage; do
  LEXICAL_GENESIS="$tmp/genesis.ndjson" node --test "$e/$suite.test.cjs"
done
node --test "$e/synthetic-scale.test.cjs"
git worktree add --detach /tmp/vocab990-adr027-frozen b7b266e6634a05e4bd9de6f739b3dbd238ee5793
node "$e/adr027-regression.cjs" frozen /tmp/vocab990-adr027-frozen
node "$e/adr027-regression.cjs" sidecar .
git diff --exit-code 31ef6c6563be2b7298d4454601081d5c1897c554 HEAD -- . ':!workstreams/04-vocab/lexical-engine/**' ':!.github/workflows/lexical-engine-adr028.yml' ':!workstreams/04-vocab/ADR028_LEXICAL_ENGINE_TASK.md' ':!workstreams/04-vocab/ADR028_PILOT_REPORT.md'
git -C /tmp/vocab990-adr027-frozen diff --exit-code
git diff --exit-code
test -z "$(git status --porcelain)"
```
Expected 23+2 migration, 133 node regression, 4 scale, 245+303 ADR027, 23 release rejections; no external Python source acquisition steps. Actual tests use temp fixtures and clean them; after reproduction close all child processes, remove only disposable worktrees with git worktree remove (no force; check clean first), delete only own temporary outputs, preserve logs and real files. Reproduction shell block is illustrative local procedure, not a newly tested script. Do not re-run needlessly or push a report-only change to cause CI.
## 4. Phase C rights register — proposed schema, not a clearance determination
Use current ADR027 historical notices/pins read-only, then check each official license/terms at exact version and document evidence. Suggested registry per source/version: sourceKey, publisher, canonicalURL, version/revision, retrievedAt (actual or null), blob/hash (if legally retained), locator, access/body status, documentGroup/lineage, license identifier/terms URL, notice/attribution/change marking, separate acquisition/internalUse/derivativeData/distribution verdict (ALLOW/RESTRICTED/DENY/UNKNOWN), rationale and restrictions, approvalRef, reviewer, checkedAt, expiry/recheck, status. UNKNOWN or unapproved -> no new collection/import/external transfer/release; preserve historical records as HOLD. Never invent a version/date/hash, assume public access grants reuse, or retroactively relabel pending rights.
| 검토 대상 | 확인해야 할 범위 (현재 추가 인증 NOT RUN) |
|---|---|
| WordNet3.0 / OEWN | exact release/license/notice, redistribution/derived gloss & data terms; OEWN unresolved, no fetch before clearance |
| CMUdict / IPA-dict | revision/license/notice, derivation lineage (not independent evidence); full data copying rights |
| NGSL/TSL1.2 | exact license/version and CC BY-SA attribution/change/share-alike scope; no whole list import/republication absent approval |
| MW/Collins/Cambridge 및 기관 자료 | source-specific dictionary/website copyright/terms, exact body/locator, source lineage, minimal citation, no bulk bodies/audio |
| ETS / Apple | test content/trademark/permissions and app distribution review; no actual test acquisition/affiliation; Apple distribution review before release |
기존 권리 판정·메타데이터와 신규 권리 검토를 분리; 새 원천이 필요하면 사용 범위, 파일/데이터 범위와 권리 및 비용·저장 방식 기록 후 총괄 승인. 유료 서비스, external inquiry, scraping, 우회, 미확인 자료 재배포 금지.
## 5. C–E 비교 시험 인계
총괄 지침상 고정 30개 기존 표제어: 일반 10, 다의어/발음 10, 전문/미해결 10. first100과 나머지 모두 포함; 실제 위험도/출처 공백 고려, 중복 없이 선정하고 표제어·기존 ID·슬롯·선정 기준·동일 필드/근거·예상 검증을 결과 평가 전에 고정한다. 이번 문서는 샘플 ID를 선정하지 않는다. B2 6개만 합성 제안 가능하므로 나머지 pilot을 합성 delta 적용으로 검증했다고 주장하지 말 것. 허용되지 않는 응답은 HOLD 기록/검수 finding으로 비교하고 필요시 별도 설계·총괄 승인; 기존 B2를 임의 완화하지 않는다.
같은 30개/동일 scope/필드/합법 근거/ADR027 gate에서 기존 방식 vs 새 방식 비교. 역사 기준에서 실제 일치하는 항목과 불일치·비교 불가를 구분하고, 실제 측정 시간과 과거 보고 시간을 구분한다. 입력/출력 byte proxy와 실측 작업 시간, tool calls/AI steps/human steps, unresolved counts, 오류(POS/meaning/IPA/stress/variant/grammar/연어/예문/번역/source/rights/ID), 중단/retry 결과 기록. 비교 대상과 분모·누락·미실시를 명시하고 token 비용 추정 금지. 별도 AI reviewer가 방법을 모르게 평가할 수 있으면 사용하되 독립 인간과 명확히 구분. 독립 참고 기준과 소스 계보 검토; 실제 고위험은 두 직접 독립 사전/정확 문맥, 표준 direct primary + independent crosscheck, 완전 학습 필드/권리 요구 그대로. 불충분은 HOLD. 실제 출제 빈도/순위/커버리지 null.
채택 기준: 관측된 중대한 ID/provenance/rights/data-loss/release gate 실패 0, 기존 요구사항 대비 알려진 미해결 회귀 없음, 동등 QC 조건의 반복 수동 I/O 또는 실측 노력 감소. 비교 근거/독립 평가 부족 시 INCOMPLETE, 자동 채택 금지. 비밀 노출 등 Phase C–E adversarial 검증 미실시 항목 포함. 최종 pilot 보고 ADR028_PILOT_REPORT.md는 비교 자료/권리 registry/샘플 manifest/실행 SHA·CI/제약/채택 또는 거부안을 포함하고 00-2가 판단.
## 6. 담당 범위와 금지
L00/Phase C 담당자는 권리·언어 품질·비교 계획/평가, L01은 승인된 기술 구현/CI 담당. 실질 코드 변경 필요 시 별도 승인·분리 작업. 기술 부채: memory/IO profiling, 전체 실제 엔진 4000 가상 처리, 신뢰 anchor 인증/갱신, Node24-native action pin 검토, 일반 secret detector, 운영 내구성. 본 단계 실행 없음. 실제 4000 구축, 신규 영구 ID, 실제 언어 검수 반영, 외부 자료 수집/재배포, 운영 통합, main 병합 및 배포 금지. Phase B 기술 PASS는 채택 승인 아님. Phase C–E 완료 후 별도 00-2 결정 필요. F–H 미승인.
