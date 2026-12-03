# PROJECT_STATUS — 개발 총괄 인수인계

## ADR-028 — Phase C 최종 종료 및 제한적 D 준비 승인 (2026-12-03 KST)
C1 49d05c388f0185c852786664f07c3e29c9796aec, C2 1e0e8cc0bf32b9a3b07e9c1d803b2490320494f3, C3 834e7388934e74941b3f6c9499c2a72d5a97aac1, C4 f5bf50fbeb87a3a3a2a9c7dff3f96e62904c56af 모두 COMPLETE WITH HOLD. C2 163/163 HOLD, actual use 0; C3 500/616, 6 synthetic-only/167 historical-link not admitted/443 no-direct-link, WordNet 497 words/613 slots CMU500/616 candidate only. C4 coordinator fetched report, contract, source review, JSON at frozen commit 8b4713d7275a414506375ed7048c703fe2a207f6 and final head; JSON equality, all 5 input blobs exact, 30 unique words/35 unique slots, six cells each5, all sibling slots/POS/grades/B2 class/candidate counts match C3, B2 6/15/14, all six B2 and three WordNet gaps included, legacy8 (ID0 valid), four proposal refs, T8/U26/W1 1, WordNet32/35 and CMU35/35 candidates, 35/35 HOLD/NOT_RUN. Four new C4 files only; frozen sample blob b2f96f420a3a7f4c8f303a69249b93a79de35934. C4 selection algorithm independent rerun, raw source files possession/hash, exact source/entry rights, actual lexical QC and independent reference not verified. C4 bounded research English Wiktionary, GCIDE0.54, Moby Pronunciator II, Commons/Lingua Libre and 18 context candidate URLs remain HOLD, no new source approved.
Decision: Phase C closes with unresolved rights retained. Approve D preparation only (D0 coordinator label): L00 exact sample-specific source/version/locator/lineage/rights and minimal permitted evidence/reference plan, metadata-only, no body/recording acquisition or actual review, request explicit per-use approvals; prioritize Wiktionary and independently originating pronunciation/context candidates; if rights/independence gaps unresolved mark INCOMPLETE, no repeated broad investigation. Conditional A existing 30/35 metadata only. Request C now approved limited L01 technical read-only resolver/evidence binding validation/metadata packet extension and synthetic negative tests + frozen regressions on separate branch from f5bf50f, no modification to B2/frozen Phase B/ADR027/runtime, no real source admission/production delta/apply/ID assignment, no new dataset downloads/paid API/external transfer. Scope minimal, preserve all existing pins and failure logs, report exact SHA/CI. D actual paired lexical evaluation and reference content freeze require separate approval after technical/rights readiness; E NOT RUN, F-H unapproved. Main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63, ADR027 31ef6c6563be2b7298d4454601081d5c1897c554 unchanged. Existing ADR029 HOLD unchanged.

## ADR-029 — Codex 한도 도달 후 총괄 독립 검증 (부분 완료)
2026-12-03 KST | codex/adr029-private-original-qa HEAD 8a35cca5554cd1248c91c17603e13ab3715da09a, 이전 9787eb58e7c6f83bab4efdcb64c038f3ca607003; ui5 frozen report 9610f1204681d096214656393d6b34c527c1f6b1 기준 신규 7개 파일(전용 CI + private-original build/measure/supply-store/supply-test/supply.html/supply.js), 기존 runtime 원본 변경 없음. CI47095061652 15/15 jobs SUCCESS, earlier47093891513 SUCCESS. Generated private package identity v3.5.0-ui-5-private-1, isolated HTTPS origin/path, dedicated media IDB. 총괄 Artifact15711863077 실제 다운로드, 325415 bytes SHA256 eac8b42d035aafefa8b5dab7604ceec02d7cefce445e0e2845fde41edd6f2706 exact metadata match, CRC pass, SHA256.json internal 12/12 exact and file set; no original media in package. User original ZIP sha256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025 exact and CRC pass. Actual supply.js Git blob 08999fd3dcf03691dde60d23a04f6e1c550d5997 verified; independent Node22.16.0 vm using real original ZIP, real WebCrypto/DecompressionStream and simulated DOM/in-memory store: both 4K/FHD exact pins, same-length tamper rejection preserving both, wrong-size rejection preserving both, FHD-only, clear 5/5 PASS. Not actual browser/IndexedDB transaction verification. Actual HTTPS loopback Chromium144.0.7559.96 launch attempted; navigation ERR_BLOCKED_BY_ADMINISTRATOR before supply page. Browser integration/original playback/natural cold launch/offline/real audio/iPhone NOT RUN, environment blocker retained; no bypass. Windows/Mac or authorized browser runner needed, can automate using existing measure.cjs without Codex; actual test result distinct from GitHub synthetic CI. No private asset upload, no runtime changes, no CI rerun, no deployment. V3.5 HOLD / main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 remains. 

## ADR-029 — APOTHEOSIS 동결 원본 확보 및 무결성 PASS
2026-12-03 KST | 00-2 총괄. 사용자가 비공개 VOCAB990_APOTHEOSIS_FINAL.zip 첨부. 실제 bytes 4,338,913, SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025, ADR021 승인 ZIP과 exact match. ZIP CRC 전체 정상, 내부 manifest 기재 5개 파일의 SHA256/bytes 전부 관측값 일치. 4K 2,561,082 bytes SHA256 14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388, FHD 935,152 bytes SHA256 a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07, ffprobe 양쪽 H264/AAC, 2160x3840/1080x1920, 60fps/294frames/4.900s, FFmpeg 전체 decode exit0 양쪽. 원본 파일 재인코딩·변경 없음. 이전 단독 축소 MP4와 구분. 원본 확보/무결성/기술적 디코딩 PASS, 실제 ui5 브라우저 재생·자연 cold start·음향 청취·iPhone·권리/배포 적합성·공급 경로 NOT RUN/HOLD. 원본 ZIP/MP4/음원/생성 스크립트는 공개 GitHub에 등록하지 않음. 다음: Codex가 승인된 비공개 로컬 자산에 접근할 때 exact ui5 07271a74198fec32e1e0aea788a0169b39af5adb 기반 격리 원본 시험 및 공급 경로 설계 검토. 현재 코드 변경·CI·QA 배포·main merge 없음. 기존 ui5 report HEAD 9610f1204681d096214656393d6b34c527c1f6b1 동결; V3.5 HOLD, V3.4.1 운영 유지. 별도 실제 배포 권리 및 기기 검증 필요.

## ADR-029 — ui-5 격리 통합 완료 승인 / 원본·실기기 HOLD
2026-12-03 KST | 00-2 총괄. integration/v3.5.0-opening-adr029 최종 실행 07271a74198fec32e1e0aea788a0169b39af5adb, report HEAD 9610f1204681d096214656393d6b34c527c1f6b1. CI47087891507 attempt1 completed SUCCESS 14/14; 총괄 원본 14 jobs의 TAP 집계 확인: frozen 740/740=590+150, candidate250/250=72 node+28 browser+36 HTTPS PWA+17 UI+97 opening(47x2 gate+3 actual-host composite); 990 execution count not unique tests. 실행 이후 ADR029_REPORT.md+PNG7만 추가. 구현 변경은 index.html (dialog + gate/host hooks), data-safety.js RELEASE only, sw.js release and 2 hashes, dedicated adr029.yml + host/update tests; 승인 범위 일치, 24 ID/schema2/legacy24-v1 유지, shell8/8 log, icon4 blobs unchanged per diff, main/source/QA unchanged. UI/motion/icon reuse ui4. actual host synthetic FHD manual /4K cold: Chromium VP9 4876.2/4867.2ms, Chrome H264/AAC 4941.1/4941.0, WebKit H264/AAC 4901/4902; native ended true/mediaTime4.9 all6. Cold success uses delayed safety-module response and seeded cache, not natural launch rate. stall deadline 5000.2/4999.2/5001ms, not ended. Pinned Chromium H264 decode failure retained, not certified. Earlier CI47086324759,47086706538,47087336127 preserve failures. Windows10/10 reported, not separately reproduced; OS kill/BFCache actual/iPhone dynamic type NOT RUN. Cache lookup only: ux02-optional-apotheosis-v1 verified full200/length/SHA/metadata, no video download or provisioning/cache write. On fresh install assets absent -> skip/safe host entry, no actual visual playback claim. Original private ZIP/MP4 access, rights, exact hash, original actual host replay, natural cold boot, safe provisioning and offline availability, actual iPhone remain gates. Existing source original 2/4 Chromium with 2 deadline failures maintained. Artifact15709491590 adr029-node outer SHA256 6ec0d2eb4721eb82e6190e516a1ae2bf13b39587f0e745c6a6d9268f542b40df size320104 expires2027-03-03T10:37:26Z; confirmed log/metadata, not downloaded/rehashed. Distinguish frozen QA artifact15709921309 expires2026-12-10; do not mistake for ui5. Evidence report https://github.com/sowhatareyoudoing/vocab990/blob/9610f1204681d096214656393d6b34c527c1f6b1/workstreams/integration/ADR029_REPORT.md .
Decision: ADR-029 authorized isolated implementation/synthetic validation COMPLETE; ui5 next integration QA candidate, not approval for real QA deployment or final release. Freeze exact execution/report; no repeated CI/runtime change, no original publication. Next obtain approved private original ZIP from user-controlled storage; verify SHA/rights and propose isolated actual-media provisioning/test path (no learning storage modification) under separate approval. 06-2 may preserve evidence and review test plan only; original playback/device/HTTPS deployment separate approval. BUG-UI-003/BUG-PWA-001/BUG-UI-004 OPEN, V3.5 HOLD, V3.4.1 main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 and existing QA ui4 unchanged. L00 C independently; no expansion of scope.

## ADR-029 — UI·ENGRAM XV·motion·APOTHEOSIS 격리 통합 승인
2026-12-03 KST | 사용자 요청으로 4개 기능의 격리 통합 개발 승인, Codex 사용 가능 재개. 신규 integration/v3.5.0-opening-adr029, exact ui-4 검증 실행 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5 기반, 명세 커밋 1e8d346127a733aa79d80af1549476096bc06e0f, workstreams/integration/ADR029_UI_OPENING_TASK.md. 새 branch runtime과 ui4 exact 동일(명세 1개 추가만 확인). 목표 내부 후보 v3.5.0-ui-5 (release 아님). UI/아이콘/모션 기존 통합 재사용; opening source 1459701b6080fe7cc5145d2161e05ead87d4d598 선별, gate-v2/원본 동결/5초 제한/host protection/safe fallback, actual app host integration and dedicated CI. Synthetic 166/166 historical, original Chromium2/4 historical; original binary private, repo 미포함, 현재 접근 미확인; 합성 시험과 원본 시험 분리, 공개 등록 금지. No new learning storage/schema/FSRS/LEXICON/visuals/auth/date/status redesign. Existing ui4 740/740, BUG-UI-003/BUG-PWA-001/BUG-UI-004 remain OPEN; V3.5 HOLD, V3.4.1 main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 maintained; existing QA no change. Codex sole runtime editor; this chat has no Codex execution tool, user to launch task with repository/branch/manifest; implementation and CI NOT RUN, no deployment. L00 rights work independent (branch observed advancing separately). New actual media access/rights, iPhone test, QA/prod deploy and main merge separate gates. No user-data edits or reset.

## ADR-028 Phase B 종료 승인 / Phase C L00 인계
2026-12-03 KST | 00-2 총괄. lexical-engine v0.1.0-alpha.1 제한적 독립 기술 시제품 COMPLETE/PASS 승인 (태그/정식 릴리스 아님). feature/lexical-engine-adr028 문서 체크포인트 3591c63ffc8b9ec2eec711c8ee0586ca64d352fe, 검증 실행 53bc4b47ff9e341a1119774e1cce70a450bc505b. CI47075645572 completed SUCCESS, 4/4 jobs (baseline144146053518, sidecar144146054022, scale144146054060, frozen144146054177); 이전 총괄 원본 로그 검토와 이번 메타데이터/보고서/변경 내역 확인으로 인정. 실행 이후 문서 3개만 변경: PHASE_B_FINAL_REPORT.md, PHASE_C_HANDOFF.md, ADR027_REGRESSION_REPORT.md (workstreams/04-vocab/lexical-engine/). ADR027 548/548=245+303, B1~B7-1 133/133, migration negatives23/23+controls2/2, separate release rejection23/23, scale4/4 (8 runs, embedded 112 negative assertions/24 simulated recovery, not additive). 첫 CI47075532854 FAILURE(래퍼 진단 기대치), 이전 실패 모두 보존. Phase A 고정 마이그레이션 기술 완료/권리 잔여 PARTIAL. 500/616/25, genesis1147 events SHA256 5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a, original state 2efe56d1becaa7ff12840ef8f402868cdb3e495abef304ad7fa0108615e1596c. B2 합성 제안 가능 6/616, 610 HOLD_NO_B2_EVIDENCE (역사 근거 부재 의미 아님); 모두 HOLD, 신규 ID/AI QC pass/human/release-ready 0, 실제 시험 빈도/순위/coverage null. 4000 fixture-only PASS, 실제 전체 엔진 NOT RUN; max RSS1265300 KiB, core942532 KiB; memory/IO optimization deferred. B7-1 Linux local temp only: multi-field SIGKILL4/4, forced race2/2, trusted tail1/1, atomic bundle SIGKILL5/5, incomplete/repro2/2. Legacy B6 non-atomic retained. Anchor authentication/storage/update, host/power-loss/distributed FS, scale real SIGKILL, general secret detection NOT RUN. Node22.16.0 test runtime, forced Node24 action observed compatibility, native action upgrade separate approval. External retrieval/probe3 NOT RUN; linguistic/human QC and rights not certified.
**결정/담당:** L01 Phase B 업무 종료; 추가 코드/시험 반복/의존성 변경 중단, 기술 지원은 별도 승인. L00 Phase C 공식 원천별/버전별 이용 권리 등록 및 30개 기존 표제어 비교시험 사전등록 준비 승인. Acquisition/internal use/derivative/distribution 별도 ALLOW/RESTRICTED/DENY/UNKNOWN 및 조건·공식 근거·계보·notice·version·checked date 기록; unknown fail closed. 공개 공식 라이선스/약관 열람·필요 최소 인용/메타데이터 기록만, 신규 데이터셋 다운로드·일괄 원문 수집·외부 전송/재배포·유료 API·외부 문의 미승인. WordNet/OEWN/CMUdict/IPA-dict/NGSL/TSL 및 사전·기관/ETS/Apple 권리 분리; 역사 기록 유지. 30개 기존 IDs 10 일반/10 다의·발음/10 전문·미해결, first100/나머지 포함, 동일 필드/합법 근거/판정/계측 계획 사전등록; 결과 평가·실제 변경 반영은 D/E 별도 착수, B2 완화 금지. L00은 feature/lexical-engine-adr028 최신 HEAD 및 ADR028_LEXICAL_ENGINE_TASK.md/PHASE_C_HANDOFF.md/QC 계약 확인, 허용된 lexical-engine 문서/메타데이터만 추가하고 총괄에 권리 판정·미확인·획득 승인 요청·pilot manifest 보고. C–E 비교 결과 전 채택 HOLD; F–H 미승인; actual expansion/IDs/integration/main merge/deploy 금지. ADR027 동결 31ef6c6563be2b7298d4454601081d5c1897c554, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 변경 없음. V3.4.1 운영, V3.5.0 HOLD 및 기타 기존 QA 판정 불변. 이번 총괄 기록은 docs/knowledge-management 문서만, 실행/CI 재실행 없음.

## ADR-023 Phase 4 — 부분 완료 및 종료 / ADR-017 QA HOLD
2026-12-03 KST | 00-2 총괄. Codex의 부분 검증 결과 접수 및 승인 범위 업무 종료. 독립 codex/adr023-phase4-persistence HEAD 5ba82800bb8bbda9eb72c0b0a9848392056cd0cc, 실행 2b166acf5b05c6ee58b23e420c350c39e32f6b43; 실행 이후 보고서·프로토콜·시험 명세 3개 문서만 변경 확인. CI47022686929 attempt2 completed FAILURE, 13 jobs 6 success/7 failure. 최초 Chromium remaining job143968146585 패키지 준비 90분 제한 취소, 재시도144088792456 동일 SHA: storage capability PASS (persist false), native quota NOT RUN, immediate process-kill source/fence FAIL, offline cold start PASS. 총괄 원본 로그143968146470/143968146578: 양 엔진 before-prepare/immediate SIGKILL raw/prev/legacy 세 키 없음, immediate IDB rescueMatches true, writable false, HOLD_SOURCE_CHANGED, settled PASS. 후보 offline Chromium pass, WebKit embedded two response SHA PASS subobservation, page/worker cache body null and server-stop composite FAIL, emulation internal error FAIL (logs143968146536/143968146561). Codex 보고: 양 엔진 구 V3.4.1 writer lock 해제 후 rev7→8 실제 commit, 신규 쓰기 활성화 금지; explicit prepared evidence 복구/중복 무효과/변조 거부 PASS, 별도 frozen active recovery rev4→5 PASS. 동결 Node91/beta11/blob46, FSRS4390 maxerror0/120k transitions, 각 100k recalls/102k commands, backup SHA256 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14은 담당 최종 보고 결과 인정(이번 총괄 원본 로그 전수 재집계 아님), 후보 active 성능 아님. WebKit StorageManager INCOMPLETE; actual QuotaExceededError/ENOSPC/OS eviction/exact in-flight kill/physical power/iPhone NOT RUN. 보존 artifact15679407886 log143968146241 외부 SHA f1cd98656ff02855e159c22272c760552c8a1607017bd94aee42151eaf2c184a 확인; #77/#78 ZIP4/4 및 Phase3 패키지3/3 로컬 재해시 Codex 보고 인정(총괄 바이너리 재다운로드/재해시 미실시). 초기 CI47022077837 및 모든 실패 보존. [최종 보고서](https://github.com/sowhatareyoudoing/vocab990/blob/5ba82800bb8bbda9eb72c0b0a9848392056cd0cc/workstreams/03-learning/PHASE4_PERSISTENCE_REPORT.md). 
결정: 독립 후보 및 feature/learn-fsrs a9220323501a593de093864a9eea274af6981679 동결, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 보존, V3.4.1 운영/V3.5.0 HOLD. 동일 시험 재실행·운영/QA 배포·실기기/실데이터 이관·Phase5 미승인. 후속 검토는 기존 오프라인 설치 포함 구 writer 퇴역 계약 및 원본 내구성, 안전한 복구, 실제 지원 환경의 WebKit 오프라인/저장 증거를 갖춘 별도 설계 승인 후. 잠금/표식/재시도만으로 퇴역 또는 내구성 보장 불가. 이번 종료는 해결 또는 출시 승인 아님.
---


## ADR-028 — L00 초기 검토 접수 및 Phase A 착수
2026-12-03 KST | 00-2 총괄. L00의 사용자 전달 초기 보고 접수 및 기존 승인 범위 이해 확인. 총괄 원격 조회: feature/lexical-engine-adr028 HEAD 0bab44aceb418c61e8b6cc1c37a7a5e27196b07a, 승인 명세 blob 0ae0bc897dc1ae4b9345fcb0085f52a2a1e8c205, 보고와 일치. ADR027 feature/vocab-release-adr027 HEAD 31ef6c6563be2b7298d4454601081d5c1897c554 유지, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 유지. 초기 확인 COMPLETE; Phase A 기준선 독립 검증 NOT RUN, Phase B–E NOT STARTED. 신규 엔진 구현/시험/채택 미실시. Phase A 착수 지시: 불변 기준 SHA/원본 해시/기존 CI 근거/ID와 필드·품질 계약/권리·변경 허용 경로/마이그레이션 설계 검토, baseline 및 설계 기록을 신규 브랜치에 등록, 기존 시험 불필요한 재실행 금지. 한 작업 단위씩 진행하고 Phase A 결과 제출 후 B 진행 판단(기존 A–E 권한 변경 없음). F–H·실제 데이터 확장·영구 ID·통합·출시 미승인. 원격 보존 확인은 branch protection 또는 향후 쓰기 차단 보장 아님. V3.4.1 운영, V3.5.0 HOLD.
---


## ADR-028 — VOCAB 990 LEXICON 신규 개발 방향
2026-12-03 KST | 00-2 총괄 | 사용자 동의에 따라 ADR-028 독립 반자동 어휘 생산 엔진 pilot 승인; ADR-027 일시 보류. 적용/출시/확장 미승인.
ADR027 v0.5.21 31ef6c6563be2b7298d4454601081d5c1897c554: 500/616, direct145/173, first100100/100, targeted48/100, partial80 unlinked, release-ready0/human0. 실행 CI47047047696 SUCCESS, 548/548 담당 기록, report-only47047246229 SUCCESS. ADR027 일시 보류, 04-5에 중단 전달 필요. 새 feature/lexical-engine-adr028 생성 및 명세 0bab44aceb418c61e8b6cc1c37a7a5e27196b07a 등록 완료, 엔진 구현/시험/새 ChatGPT 프로젝트 개설 미실시. [명세](https://github.com/sowhatareyoudoing/vocab990/blob/0bab44aceb418c61e8b6cc1c37a7a5e27196b07a/workstreams/04-vocab/ADR028_LEXICAL_ENGINE_TASK.md).
---


## 04-5 인수인계 — v0.5.20
2026-12-03 14:57 KST | 00-2 총괄 | 04-4 대화 한도 도달 → 04-5 인계. 기존 ADR-027 승인 승계만, 신규 범위·출시·통합 승인 아님.
HEAD c71243b3a74b31f8ac9d9f6f8580a755383677fa, first100 direct100/100 and targeted44/100, direct143/500·171/616, partial82 unlinked, release-ready0. CI47042692906 SUCCESS 527/527 by prior convention, report-only47042829380 SUCCESS. v0521부터 짧은 배치 재개. [인계](VOC04_HANDOVER_04_5.md).
---


## 04-4 인수인계 — v0.5.14 부분 진행
2026-12-03 KST | 00-2 총괄 | 04-3 대화 한도 도달 → 04-4 인계. ADR-027 기존 승인 승계; 신규 개발 범위·출시·통합 승인 아님.
HEAD 4049dadd9e5a18efd25720f100ddd99d6f64ed57, first100100/100, direct133/500·157/616, partial96 unlinked, release-ready0. v0513 392/392 담당 보고, 최신 CI47032288395 SUCCESS metadata 확인, v0514 전용 validator/보고 미완. [인계](VOC04_HANDOVER_04_4.md).
---


## 12:43 KST 최신 개발 상태
2026-12-03 12:43 KST | 00-2 총괄 | 사용자 보고 Codex 한도 도달, 06-2 완료. 원격 검토에 따른 일시 중지/종료 기록; 신규 구현·통합·배포 승인 아님.
Codex Phase4 일시 중지, CI 미종료/실패 일부 확인. 06-2 및05 종료 기록 확인. 04-3 v0.5.12 first100 근거 연결100/100, 전체125/500, 출시 적격0. [상세](STATUS_20261203_1243.md).
---


## Codex Phase3 종료 및 Phase4 현재 상태
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase3 후속 업무 종료 인정, Phase4 독립 저장 안전성 개선 승인. 운영 통합/출시/main 병합/보호 설정 미승인.
A #4 3dab4b19… 일상114/114 동결193/193, B #5 9ccff7ee… QA package CI47018541726 SUCCESS, C #3 merged ff99c0ec… CI952/952. Phase4 독립 개선 승인/아직 구현 미확인, 03 종료 상태 유지, 04-3 ADR027 계속. [상세](ADR023_PHASE4_PERSISTENCE_TASK.md). main/V3.4.1 및 ui-4 유지, V3.5.0 HOLD.
---


## 04-3 인수인계 — VOC-04 v0.5.9
2026-12-03 KST | 00-2 총괄 | 04-2 대화 한도 도달 → 04-3 TOEIC 단어 데이터베이스 인계. 기존 ADR-027 승인 승계만, 신규 개발 범위·출시 승인 아님.
HEAD 3668980acc1192c50108e9f2d6e478b1e7a9b4a7; 82/500, 99/616 직접 링크; first100 59/100 direct/reviewer, editor100/100, 41 남음. 113 partial unlinked. AI QC proposal/human/release-ready/new ID 모두0. 이전289/289 보고 및 최신 CI47016657657 SUCCESS, sidecar26+18 raw 확인. 동일 승인 범위 계속. [인계](VOC04_HANDOVER_04_3.md).
---


## 03 최신 상태 — ADR-017 담당 종료
2026-12-03 KST | 00-2 총괄 | ADR-017 담당 업무 부분 검증 종료 승인 / QA HOLD / 운영 통합 미승인.
최종 실행 f56e1e97251b658800c21a60313dd3b9e8eef30f, 보고 a9220323501a593de093864a9eea274af6981679. 독립 구현 및 부분 QA/기술 인계 완료. 명시적 복구 양쪽 PASS; 최초 이관 직후 source/fence 누락 FAIL, WebKit cold offline FAIL/StorageManager INCOMPLETE. 실제 quota/OS eviction/in-flight kill/power cut/iPhone/운영 이관 NOT RUN. 기준 저장/FSRS 증거 유지. 후속 Phase4 별도 승인; 현재 03 대기, 04-2/Codex Phase3 후속 계속. [상세](ADR017_FINAL_COORDINATOR_DECISION.md).
---


## ADR-023 Phase 3 최신 상태 (2026-12-03 KST)
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase 3 독립 구현/검증 종료 인정, 아래 후속 범위만 승인. main 병합·운영/기존 QA 배포·보호 규칙 변경 미승인.
A #4 d169bb642677c3f1a79251c3f34d33ebfbfff773 CI47011687153 4 jobs SUCCESS, safety114/114, policy3/3. B #5 9ccff7ee57088c238e7ebcc8abd11c24d9fe816c CI47012086834 195/195, Windows100/100 보고, 실기기 NOT RUN. C #3 8e54befcf8bc2825ad790e768a77fee122a9d12c CI46905491913 browser952/952, Windows952 보고. 세 draft open/미병합 확인. A 보완, B build-only 준비, C 조건부 05 반영 승인(실제 미실시). Phase3 이전 일시 중지 상태는 역사 기록으로 대체. [상세](ADR023_PHASE3_COORDINATOR_TASK.md). main/V3.4.1 유지, ui-4 QA/ V3.5.0 HOLD. 03/04 독립 개발 유지.
---


## 04-2 최신 상태 — ADR-026 종료 및 ADR-027 재개
2026-12-03 KST | 00-2 총괄 | ADR-026 부분 연구 종료 인정, ADR-027 독립 출시용 QC 재개 승인. 운영 통합/출시 미승인.
[최종 연구 보고](https://github.com/sowhatareyoudoing/vocab990/blob/b2cfb2597ab9cc70c85f66b9a57a98b8f689f85b/workstreams/04-vocab/corpus/nlp-v02/VOC03_NLP_V020_REPORT.md); b2cfb2597ab9cc70c85f66b9a57a98b8f689f85b. 최신 실제 Node 33/33+20 산술+21/21 및 6 규모 실행, 전체 CI FAILURE(모델 사전검증). AI holdout 24 lexical/17 sense/10 norm, 개선 lemma23/24 POS22/24 sense13 correct/0 wrong/4 abstain norm10/10. 실제 기출0, 모델 채택 NONE. 신규 독립 QC feature/vocab-release-adr027, 승인 문서 41dcf7b4f93c5aa0891d23c12e8d788836a4564f, base b7b266e6634a05e4bd9de6f739b3dbd238ee5793, [업무 명세](https://github.com/sowhatareyoudoing/vocab990/blob/41dcf7b4f93c5aa0891d23c12e8d788836a4564f/workstreams/04-vocab/ADR027_VOC04_RELEASE_QC_TASK.md). 기존500/64 연결/81 슬롯/first100 41/legacy24 모두 연결/partial113 미연결; release-ready0/human0/new permanent IDs0. v0.5.8 재개 승인, 목표 v0.6.0-alpha.1, 새 QC 구현/실행 미실시. 기존 03/05/Codex 승인 범위 변경 없음. V3.5.0 HOLD 유지.

---


## 04-2 최신 상태 — ADR-018/026 (2026-12-03 KST)
2026-12-03 KST | 00-2 총괄 | ADR-018 초기 독립 시제품/감사 인정, ADR-026 독립 NLP 개선 승인, 실제 기출 BLOCKED, RELEASE HOLD.
feature/vocab-corpus-voc03 c37bec684ac4c46fafe459817a1cd9f56b31a828 동결. 기존 278/278 CI 성공, v0.1.1 V8 통계 20/20 별도; exact head CI 없음 조회. AI 합성 진단 lemma19/28, POS13/28, sense precision7/10 recall7/16, norm6/10. 실제 기출 확보/분석/허가 0, 실제 빈도·순위·커버리지 null. 새 독립 브랜치 feature/vocab-corpus-nlp-adr026, 승인 문서 SHA 37f4c3afdde991b1a366667efcbd3d59d84c6e6c, 목표 v0.2.0-alpha.1; [업무 명세](https://github.com/sowhatareyoudoing/vocab990/blob/37f4c3afdde991b1a366667efcbd3d59d84c6e6c/workstreams/04-vocab/ADR026_NLP_TASK.md). 아직 구현/시험 미실시. 기존 Catalog500/ADR014 유지, 출시 적격 0, 신규 ID 없음. 현재 사용자 추가 작업 없음.

---


## ADR-025 최종 상태 — 이전 ui-3 사전 상태 대체
2026-12-03 KST | 00-2 총괄 | ADR-025 승인 업무 종료 인정, 시각 개선 FAIL, QA HOLD. 실행 후보 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5, 최종 보고서/담당 HEAD 189675e758d074f4fd75bdd1025309262ea59f0b.
독립 QA 서버 마지막 확인 ui-4 (2026-12-03 01:16 KST, [HTTPS attempt 2](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912224/attempts/2)); 기존 설치 iPhone PWA ui-4 MATCH/activated 및 북마크·세션/진도·설정·재실행·경고 없음 5/5 사용자 확인. 9개 단계 8 PASS/1 FAIL, 상단 흐림 기존과 동일, 학습·조작 지장 없음(최신 관찰). 기존 부정적 관찰 보존. 신규 설치 NOT RUN, 독립 이미지 분석/전체 저장 바이트 비교 NOT RUN. 기존 740/740 승인 실행 증거 유지. 최신 담당 브랜치의 추가 CI 46913912161 CANCELLED 및 46914088786 FAILURE는 ADR-025 워크플로 경로 제한 위반. 총괄이 승인 실행 SHA 대비 최종 HEAD 변경 경로 4개(워크플로 1·보고서 3), 런타임 차이 없음 확인. [최종 보고서](https://github.com/sowhatareyoudoing/vocab990/blob/189675e758d074f4fd75bdd1025309262ea59f0b/workstreams/integration/ADR025_FINAL_VALIDATION.md). 운영 V3.4.1 및 main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 유지, V3.5.0 HOLD. 현재 QA ui-4 유지, 추가 배포/업데이트/삭제/초기화/강제 롤백 금지. Codex Phase3 일시 중지; 독립 학습·어휘 QA 승인 범위 유지.

---


## 제품 목표 변경 기록 (2026-12-03 KST)
2026-12-03 KST | 00-2 개발 총괄 | 사용자 명시 방향 승인, 세부 기술 설계 제안·구현/비용/병합/배포 미승인.
TOEIC 전용 App Store 출시 최우선; 수능·TOEFL 현재 제외. 회원가입·Apple/Google/Kakao 로그인 및 보안은 핵심 기능 안정화 후 출시 준비에서 개발. 상세 요구/설계 후보는 [USER_REQUIREMENTS](USER_REQUIREMENTS.md), [ROADMAP](ROADMAP.md). 인증·동기화·iOS 빌드 구현 및 시험 NOT RUN; 서비스 가입/결제/실제 학습 전송 없음. 기존 운영 V3.4.1 및 V3.5.0 HOLD 유지. 아래 기존 상태 스냅샷을 이번 문서 변경으로 다시 시험한 것은 아님.

---


## 2026-12-03 KST — 00-2 총괄 최신 스냅샷 (문서 전용)
작성·갱신: 2026-12-03 KST | 담당: 00-2 개발 총괄 | 승인 상태: 사용자 지침 23–27에 따른 문서 관리 구현, 운영 통합·main 병합 미승인.

운영 main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63; V3.4.1 출시 e19e4a8e3b5300d8e8853c403e32cb64c379b3dc. V3.5.0 HOLD. 이하 기존 기록은 역사적 이력으로 보존. [MASTER_HANDOVER](MASTER_HANDOVER.md) 참조.

| 담당 / 브랜치 | 최신 확인 원격 HEAD | 상태 |
|---|---|---|
| 01 integration/v3.5.0-ui | 51268dcda6f4798e5287900fd52431a495de0399 | ui-1 317/317 기록; 추가 변경 보류 |
| 01 feature/ux-01-app-icon | f22f7f5afa33d68b7ec3d74a08b68a630eeb282b | 승인 아이콘 보존 |
| 01 feature/ux-01-motion | 9289b42e2ab110dc91448fe7f373209cf91f3782 | 독립 이력 보존 |
| 02 feature/ux-02-cinematic-opening | 25a2b4065b971e2e2d2e06c40fcf98bc10d9d7e7 | 실제 원본 2/4, 통합 HOLD |
| 03 feature/learn-fsrs | 3b4904e31478bc749759b6d444170a4520c388be | 실행 a90099fb782b81f91c7d3d6c54c3a5131f41ccf0, 정합성 양 엔진 PASS, WebKit 계측 미지원 CI FAIL |
| 04 feature/vocab-01-02 | b7b266e6634a05e4bd9de6f739b3dbd238ee5793 | 500 후보, 64표제어/81의미 근거 연결, 첫 100 중 41, 독립 인간 검수·출시 적격·신규 ID 각 0 (담당 인계) |
| 04-2 feature/vocab-corpus-voc03 | 20b624d675ecd4e6f0c2e2dcc6a525a219f965c4 | 합성·동결 278/278 보고, 실제 기출 취득/분석 0 |
| 05 feature/visual-05 | 22c5fae2707d6ab8d7ad9425a8a3fbfb18507d58 | 기존 WebKit 실패, Draft PR 수정 검토 |
| 06-2 feature/ios-statusbar-adr024 | 530c96f0553e5dc3bd1b09e8785ee0ac014acf38 | ui-4 승인 실행 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5, QA 서버 마지막 확인 ui-3 |
| Codex governance | 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 | 원격 AGENTS 미구현, 로컬 상태 미확인 |
| Codex fix-ui-004-date | 779a3584338a8fb7e9b78905d8558c5508d0248c | 수정 커밋 있음, 전체 시험 미확인 |
| Codex visual-05-webkit-fix | 8e54befcf8bc2825ad790e768a77fee122a9d12c | Draft PR #3, CI 성공, 미병합 |

증거: [ADR-025 사전 보고](https://github.com/sowhatareyoudoing/vocab990/blob/530c96f0553e5dc3bd1b09e8785ee0ac014acf38/workstreams/integration/ADR025_QA_PREFLIGHT.md); [ADR-017 CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501); [PR #3](https://github.com/sowhatareyoudoing/vocab990/pull/3); [TEST_CHECKLIST](TEST_CHECKLIST.md); [DECISION_LOG](DECISION_LOG.md); [KNOWN_ISSUES](KNOWN_ISSUES.md). 실제 시험 SHA와 보고서 HEAD를 혼동하지 않는다. 이 문서의 조회 시점 이후 원격 변경은 별도 확인. 사용자 컴퓨터 재개 전 Codex 로컬 작업 미확인. 지금 사용자 필수 작업 없음. 운영·QA 서버를 이번 문서 작업으로 변경하지 않는다.

---


문서 기준: 2026-12-02 (KST) · 운영 V3.4.1 · 출시 커밋 e19e4a8e3b5300d8e8853c403e32cb64c379b3dc

현재 상태: V3.4.1 정식 배포 및 사용자 운영 핵심 smoke 확인. BUG-PWA-001 원인 미확인. ADR-011을 최신 출시 상태로 우선한다.

## ADR-011 — V3.4.1 정식 출시 및 운영 확인 (2026-12-02 KST)
- 승인 [ADR-011](https://github.com/sowhatareyoudoing/vocab990/blob/docs/adr010-qa-approval/ADR011_RELEASE_APPROVAL.md), 승인 main a109d0e965ec69900ea1468addd24fb21ae3bb84, 후보 0dd7ab424644884fa56ea7c152eab0fea33fd0db, release v3.4.1-stability-1. 가상 병합 64718f7c22b29a17fb0c27b4b647e1f712c08b2e 및 실제 [PR #2](https://github.com/sowhatareyoudoing/vocab990/pull/2) merge e19e4a8e3b5300d8e8853c403e32cb64c379b3dc: 각각 후보 대비 파일 차이 0개. 신규 아이콘/UI·UX/오프닝/FSRS 등 미포함.
- 후보 CI [46661005417](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46661005417), 최종 PR CI [46686182801](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46686182801) 각각 193/193 PASS(역사적 79, 후보 114=Node 70+browser 44), fail/cancel/skip 0. 역사적 취약 경로 재현은 제품 안전성 PASS와 구분. CI 브라우저 설치 지연 후 성공.
- 독립 QA [46680278670](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46680278670) HTTP200/SHA-256 5/5. QA iPhone PWA 업데이트·최초/재실행·기록/북마크/목표/시험일/세션 보존·물리 offline 학습/재실행/재연결·UI001/002·background→foreground PASS(사용자 확인/일부 화면/합성 백업). QA Safari 독립 신규 실행 PASS, 기존 기록 없음으로 보존 시험 N/A. 기기 이전 보고 iPhone 14 Pro Max/iOS27.0.1, 이번 OS 재확인 없음. 실제 운영 외부 백업 파일 열림 및 앱/탭 종료 사용자 확인, 개인 백업 미수집.
- [Pages 46689394409](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46689394409) build/deploy/report SUCCESS, 배포 revision e19e4a8e3b5300d8e8853c403e32cb64c379b3dc, 운영 https://sowhatareyoudoing.github.io/vocab990/. Pages 설정 API 접근 제한, 공식 build 로그 main/root 확인. [운영 응답 46689614537](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46689614537) 첫 시도 HTTP200/SHA-256 5/5, slashless/index.html alias 2/2 PASS, 검증 전용 브랜치 qa/adr011-production-hash.
- 운영 홈 화면 PWA 최소 smoke: V3.4.1 업데이트 및 정상 실행, 기존 기록/북마크/목표/시험일 유지, 종료 후 재실행 정상(사용자 완료 보고, 독립 계측/새 스크린샷 없음). 운영 중단 세션은 QA에서 보존 확인했으나 운영 smoke에서 별도 명시 확인 없음. 운영 Safari 별도 시험 및 전체 개인 JSON 정밀 비교 NOT RUN; 실제 사용 환경별 세부 증거 미제공. 개인 데이터 미등록.
- BUG-UI-001/002 수정·QA 실기기 확인 완료. BUG-PWA-001 P0 OPEN, 근본 원인 미확인, 방어 개선; 이번 정확한 릴리스에만 출시 차단 조건부 해제. 재발 시 추가 쓰기 중단, 비파괴 진단/백업 보호/총괄 보고, 자동 롤백/삭제/재설치 금지. 후속 신규 통합 별도 승인.
- 승인 runtime SHA-256: index.html d4bb0290b9f0df0b532ff32be1fd66f7a35b6aef7ee381160cea998cb7b26952; data-safety.js dae6029c052b3923de0a51f0da4222c98958ed11332c4455e7e39486e402ee89; sw.js 13cc5418010bf9aff5f005a0f08b6a59d08c356f78cab856a03301bb4ea09577; manifest.webmanifest 24129458237bbe1e3b27a713eb82b7be38491e3eab937f995e9e5e52379a9de7; icon.svg 5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8.
- 이번 관리 문서 갱신은 실행 코드 변경 없음, 문서-only Pages 재빌드 가능. 이전 ADR/실패 기록은 역사적 증거로 보존.

## ADR-006 — V3.4.0 정식 출시 및 운영 검증 (2026-12-01 KST)

- 00번 총괄 [승인 의견](https://github.com/sowhatareyoudoing/vocab990/pull/1#issuecomment-7311376886): DATA-01/02, QA-01/02 및 P0 출시 전 검증 완료 인정, 조건부 정식 출시 승인.
- 승인 main 9e886351855bb21935c4b4239e55735afd1d0bd8, 후보 9831b68118c0b61b600df239cc26ccdf98afa5bd, 가상 병합 605e77418f7f4b2dc65c5ef1abcd20a63426e554. [CI 46644492395](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46644492395) 68/68 PASS(13+37+2+8+8), fail/cancel/skip 0. 하위 경로 HTTPS Chromium/WebKit 4/4. 실제 iPhone QA 다중 탭 및 PWA 복귀 사용자 시험 PASS.
- 사용자가 실제 사용 환경별 외부 백업 보유 및 구버전 앱/탭 종료 확인. 개인 백업 파일은 저장소에 등록하지 않음. PR #1 draft 해제 및 merge commit 2c8696b82f05e8f38ba540ffcfce0a44ec52019b; 승인 후보 대비 파일 diff 0. 실행 파일 5개 동일, release v3.4.0-data-safety-5, schema 2 / legacy24-v1.
- [Pages 46648418483](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46648418483) build/deploy/report SUCCESS; 운영 https://sowhatareyoudoing.github.io/vocab990/. 설정 API 접근 제한, 기존 build/deploy 로그로 main/root 소스 확인.
- [운영 응답 검증 46648832234](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46648832234) SUCCESS: HTTP 200 및 5/5 SHA-256 동일, slashless/index.html alias 2/2. 최초 46648601925는 5개 파일 일치했으나 QA 스크립트의 dot-segment URL 오류로 FAIL, 수정 후 성공. 검증 전용 qa/adr006-production-hash 브랜치는 main 미반영.
- 운영 iPhone 14 Pro Max / iOS 27.0.1(사용자 제공): 첫 실행 및 강제 종료 후 재실행에서 검은 화면(21:46~21:47) FAIL. [장애 기록](https://github.com/sowhatareyoudoing/vocab990/pull/1#issuecomment-7311653558). 기기 재시동 후 실행 성공, V3.4.0 및 기존 홈 화면 집계/일일 목표/시험일/재개 버튼 보존을 화면 및 출시 전 백업 화면과 비교 확인. 이후 북마크 유지, 비행기 모드 학습 1건 및 종료·재실행 후 기록 유지, 재연결 완료를 사용자 확인으로 PASS 기록. 실제 개인 JSON 전체 비교, 내부 SW/visibility 계측 및 운영 Safari 독립 smoke는 NOT RUN. 개인 기록 수치와 원본은 저장소에 기재하지 않음.
- 운영 배포 및 재시동 후 핵심 smoke 완료. 최초 실행 장애는 **BUG-PWA-001(신규 추적 ID 제안, 원인 미확인/재발 위험)** 으로 유지. 수정 완료나 무조건 정상 실행으로 해석 금지. 최초 FAIL 기록을 후속 PASS로 삭제하지 않음. 출시 전 P0 완료 인정 유지, 운영 장애 위험 수용/후속 우선순위는 00번 검토 요청.
- 추가 실행 코드 배포, V3.3.9 자동 롤백, 앱/저장소 삭제 금지. 재발 시 추가 쓰기 중단, 외부 백업 보존, 비파괴 진단, 총괄 보고 후 호환 수정 검토. V3.4.1 UI-001/002 및 UX-01-MOTION/UX-02는 분리 유지. 이번 문서 갱신은 runtime 무변경이며 Pages 문서-only 재빌드가 발생할 수 있음.

## V3.3.9 기준 상태 (역사적 기록)
앱 V3.3.9, main, 24개 샘플, 정적 PWA 기능형 프로토타입. 기준 HEAD 메시지: V3.3.9 refined light-traced logo, remove liquid effect and restore bold completion check.
확인한 파일: README, index.html, manifest.webmanifest, sw.js, icon.svg. 별도 테스트/패키지/데이터 파일 없음. 저장소 읽기/쓰기 권한 확인. 현행 구현은 PROJECT_SPEC/VOCAB_SCHEMA 참조.
구현: 4단계 온보딩, 목표 및 날짜 설정, SVG 오프닝/완료, 4팩, 스키밍/연상/회상, 단순 간격 반복, 검색·북마크·오답 필터, 발음, 재개, 집계, JSON 백업/복원, SW.
미구현: FSRS, 영구 ID, 데이터 스키마 버전/마이그레이션, 정교한 회상 로그/기억 모델, 검증된 대규모 DB, 동기화, 자동 테스트, Blender 영상.
검증 수준: 소스 정적 열람 및 Git 커밋 기록 확인. 배포 실제 버전·브라우저·iPhone 실행/성능·오프라인·데이터 복구는 이번 검토 미수행. 코드 존재는 테스트 통과 아님.

## V3.3.9 기준 기술 리스크 (역사적 기록)
| ID | 우선순위 | 근거 및 문제 |
|---|---|---|
| DATA-01 | P0 | W.id=배열 인덱스, artwork/collKo/concepts도 위치 참조. 순서 변경 시 기록 오연결 가능 |
| DATA-02 | P0 | restore는 r/days/goal만 검사, S 전체 대체. 스키마 버전/이관 부재, 저장 실패 alert만 |
| QA-01 | P0 | 자동 테스트 없음. answer가 마지막 카드의 증가한 i를 먼저 저장하고 finish에서 재저장; 중간 중단 시 경계값 세션 위험. 단계 종료 undo 미지원 |
| QA-02 | P0 | SW cache vocab990-v3-1과 UI V3.3.9 별도. network-first라 이름 차이 자체가 업데이트 실패를 입증하지 않음. 업데이트/오프라인 미검증 |
| ARCH-01 | P1 | 단일 64KB 규모 HTML, 중복 CSS 및 inline handler/innerHTML, 향후 대형 데이터 유지보수·입력 안전성 |
| LEARN-01/02/03 | P1 | 단순 간격, known 복습 제외, 오답 누적, 리뷰 이벤트/실측 기억률 없음. 복습 전량 세션에 부하 상한 없음 |
| VOC-01/02 | P1 | 24개, 난이도 임시, 출처·품질 검수 미기록; 4,000개 성능 미검증 |
| UX-01 | P2 | manifest/아이콘 구 팔레트, 분석 카드만 다크, 실기기 접근성 미확인 |
| UX-02 | P3 | Blender 등 고품질 영상은 실험 계획이며 소스에 없음 |

## 이번 변경 범위
관리 문서 9종만 작성/갱신. 실행 파일 4종(index.html, sw.js, manifest.webmanifest, icon.svg)은 변경하지 않는 범위로 정의. 앱 버전/학습 키 유지. 실제 커밋/파일 동일성은 커밋 diff 및 tree로 확인할 것(이 문서 내에서 아직 수행된 미래 검증으로 주장하지 않음).

## V3.3.9 시점 다음 작업 제안 (역사적 기록)
DATA-01 및 DATA-02 설계와 QA-01 기준 테스트를 우선. 기존 24 ID 매핑 고정, 상태/세션 백업 fixtures 구축 후 이관 구현. UX-02는 분리 실험 가능. 자세한 순서 ROADMAP.

## 채팅/작업 인수인계 규칙
다른 채팅은 최신 main HEAD와 PROJECT_STATUS/PROJECT_SPEC/ROADMAP을 먼저 읽고 영역별 명세를 확인한다. 변경 전 관련 실제 소스 재조회. 완료 시 다음 형식으로 이 문서를 갱신:
- 작업 ID / 목적 / 기준 SHA 및 결과 SHA(자기 참조가 불가한 문서 커밋은 PR 또는 후속 기록)
- 변경 파일 / 앱 및 스키마 버전 / 데이터 영향 및 백업
- 실제 완료 기능 / 미완료 / 결정과 근거
- 테스트 유형별 결과(PASS/FAIL/NOT RUN), 환경·증거
- 남은 리스크 / 다음 작업 / 롤백 방법
작업 상태는 ROADMAP과 CHANGELOG에도 반영. 채팅 기억을 사실 근거로 사용하지 말고 GitHub 최신 기록과 비교. 동시에 작업하는 경우 브랜치/작업 ID 분리 및 충돌 확인.


## 채팅방별 업무 분장 및 다음 작업 (2026-12-01)
사용자가 지정한 채팅방 분장을 적용한다. 상태는 실제 진행 보고를 기준으로 갱신하며 별도 채팅의 작업을 자동 감지하지 않는다.

| 채팅방 | 담당 | 현재 지시 |
|---|---|---|
| 00. 개발 총괄 및 로드맵 | 범위, 우선순위, 버전, 통합 | 관리 체계 운영 |
| 01. UI·UX 디자인 | 화면 및 인터페이스 | 대기, 설계 병행 가능 |
| 02. 오프닝 및 애니메이션 | UX-02, Blender 시네마틱 제작 | 작업 진행, 별도 브랜치 |
| 03. 학습 시스템·FSRS | LEARN-01/02/03 | P0 데이터 계약 이후 구현 |
| 04. TOEIC 단어 데이터베이스 | VOC-01/02 | 고유 ID·스키마 안정화 후 확장 |
| 05. 삽화·연상 자료 | 학습 시각 자료 | 의미/ID 계약 확정 후 제작 |
| 06. 오류 수정 및 최적화 | DATA-01/02, QA-01/02, ARCH-01 | 다음 신규 채팅 착수 |

02번은 Blender 설치 여부 확인 후 로고 시안·렌더 샘플을 제작하고 iPhone 재생, 스킵, 정적/SVG fallback, reduced motion, 오프라인, 파일 크기·로딩을 검토한다. 기존 V3.3.9 오프닝 및 굵은 체크를 보존하고 학습/저장 로직은 변경하지 않는다. 실제 앱 통합은 별도 브랜치에서 검토한다.
06번은 우선 최신 코드·기존 24개 ID 매핑·백업/복원·세션 경계의 위험을 분석하고 테스트 및 마이그레이션 설계를 작성한다. 실행 변경은 00번의 범위 조정 후 진행. 02와 06에서 공유 index.html을 동시에 main에 직접 수정하지 않는다. 각각 최신 main을 기준으로 브랜치를 만들고, 통합 전 최신 변경과 충돌을 확인한다.
통합 순서와 릴리스 번호는 00번에서 결정한다. 각 채팅은 작업 결과를 이 문서와 CHANGELOG에 기록한다. 실제 기기 검증은 사용자 수행 결과와 코드/모의 테스트를 구분한다.

## 총괄 승인 ADR-001 — DATA-01/02, QA-01/02 (2026-12-01)
06번 초기 분석 보고서 접수 및 조건부 승인. 분석 기준 main bedd619fdfd396139ca12c3ddf7d51afe77a07bc; V3.3.9 실행 기준 c78e5ab. 현행 main과 기존 버전 비교에서 9개 관리 문서 외 변경 없음 확인. 실제 사용자 손상 사례나 런타임 테스트 통과는 확인되지 않음.
- 네 과제 P0 유지. 영구 ID v000001~v000024 및 VOCAB_SCHEMA의 기존 0~23 대응을 승인(현재 카탈로그 기준). 향후 ID는 중앙 할당, 재사용 금지, 브랜치 충돌 검사. 구버전 전체의 배열 순서/ID 이력은 06번이 확인할 것. 출처가 불명확하고 매핑이 확정되지 않는 백업은 자동 이관 금지.
- DATA_SAFETY_SPEC.md 신규 작성 승인. 스키마/백업 포맷은 원칙 승인, 세부 필드 및 신규 저장 키는 명세 검토 후 확정. 앱·학습 상태 스키마·카탈로그·캐시 버전 분리. 원본 보존, 검증 후 전환, 멱등, 실패 시 무변경, 롤백/재진입/구버전 동시 실행 정책 필수. 읽기 실패를 빈 데이터로 취급해 덮어쓰지 않음. 새 학습 기록을 잃는 자동 구버전 복귀 금지. 무결성 해시는 인증이나 입력 검증의 대체가 아님.
- Node.js 내장 테스트 러너, Playwright, GitHub Actions 기반 QA-01 승인. 버전 고정, 최소 권한 및 비용 확인, 가짜 테스트 데이터만 사용. 실제 사용자 백업 커밋 금지. V3.3.9의 기존 동작 기준 테스트와 재현 가능한 결함 테스트를 구현 전에 구축. 실패가 예상되는 결함 테스트와 실제 회귀 실패를 구분.
- 06번 브랜치 feature/data-safety 승인. 현재 승인 범위는 상세 명세·테스트 기반/fixtures·CI 구성(기존 앱 실행 파일 무변경)까지. 실행 코드 및 마이그레이션 활성화는 00번 후속 승인 후. DATA-01/02는 동시에 안전하게 활성화; 단일 논리 저장, 세션 경계, 실패·다중 실행, 구버전 SW 및 신규 저장소 충돌을 검증.
- QA-02는 06번 담당. 02번 실제 브랜치 feature/ux-02-cinematic-opening (검토 시 df7a445a)에는 현재 Python 시안 및 관리 문서 변경이 확인됨; 앱 통합은 아직 확인되지 않음. 02번은 시안 및 영상 제작 계속, 저장·ID·SW 변경은 협의. index.html 및 SW 통합은 00번 조정. main 우선 통합은 데이터 보호, 오프닝은 후속 별도 검토. PWA 시험은 실제 서비스와 격리된 origin/프로필 사용(동일 origin 내 경로만 다른 경우 localStorage 격리 아님).
- 차기 안정 목표 V3.4.0(확정 배포 아님): P0 데이터/QA 안정화. Blender 포함 필수 아님. main V3.3.9 유지. IndexedDB 전환과 ARCH-01 대규모 분리는 성능 검토 및 P0 이후. FSRS 및 실제 4,000개 확장은 P0 통과 이후.
- 배포 게이트: 데이터/ID/설정/세션/복습 기록 보존, 잘못된 백업 거부, 저장 실패 안전, 이전 버전 업데이트·오프라인, 자동 및 실제 iPhone Safari/홈 화면 PWA 검증. 미수행 항목은 통과 아님. 실제 기기 검증 방법은 별도 시험 배포 후 결정.
다음 보고: DATA_SAFETY_SPEC.md, 구버전 ID 매핑 조사 근거, 테스트 구조 및 기준/실패 재현 결과, 작업 SHA/변경 목록, 미해결 의사결정, 구현 승인 요청. 이 승인 기록 자체는 앱 실행 코드 변경이나 테스트 실행이 아니다.

## 총괄 승인 ADR-002 — V3.4.0 구현 착수 (2026-12-01)
ADR-001의 후속 구현 범위 승인으로 이전의 실행 코드 변경 금지를 feature/data-safety 내부에서만 해제한다. main 병합/배포는 여전히 금지. 검토 기준 main 5b46944812e70c44e47ddd668f1c4fb5f1616eb5, data-safety fecd99ee94708550dfc0bcfcec8d7d8d7968fa4e (14 commits ahead, 0 behind, 13 files, 실행 파일 무변경). [상세 명세 기준본](https://github.com/sowhatareyoudoing/vocab990/blob/fecd99ee94708550dfc0bcfcec8d7d8d7968fa4e/DATA_SAFETY_SPEC.md) 직접 검토. 17개 역사적 앱 커밋 ID 조사와 Node VM 8 정상/5 결함 재현은 06번 보고 및 명세 근거; 총괄이 전부 재실행한 것은 아님.
총괄 추가 확인: [CI run 46607319420](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46607319420) (fecd99e) completed/success, baseline 및 browser job success. 전체 inline/SW/manifest 검사, npm test, npm install, Playwright Chromium/WebKit 설치 및 smoke test 단계 success. 이는 V3.3.9 기준 검증이며 5개 결함 안전성은 FAIL. 실제 iPhone/PWA/업데이트 및 lockfile 미검증.

### A. 데이터 계약 확정
- DATA_SAFETY_SPEC 채택하되 아래 보완이 우선. vocab990-v3 원본 불변, vocab990-state-v2 단일 authoritative envelope, vocab990-state-v2-prev 직전 정상 복구 스냅샷. format VOCAB990_STATE / VOCAB990_BACKUP, schemaVersion=2, datasetVersion=legacy24-v1, appVersion, revision, UTC 시각, migration, data:{r,days,session,settings} 채택; 복원은 외부 revision 사용 금지. 앱/스키마/DB/cache 버전 분리. 실제 필드 타입·범위·필수/선택·교차 제약을 구현 전 기계적으로 검증 가능한 규칙과 fixtures로 명시.
- 0~23→v000001~v000024 고정, 자산/이벤트 핸들러/검색/발음/온보딩 inventory 참조 전수 이관. 실제 배열 재정렬/추가/retired 및 데이터 동일성 시험. 기존 24개 의미/학습 일정 변경 금지.
- 공식 legacy 설치 데이터는 검증된 매핑을 적용하되 출처 인증으로 간주하지 않음. 외부 무버전 백업은 공식 V3 출처 및 매핑에 대한 사용자 명시 확인과 전체 검증을 모두 충족할 때만 수동 이관; 불명확하면 원본 다운로드/복구 안내, 추측 금지. 존재하지 않았던 설정에만 target=990, introDone=false, visuals=true 등 문서화한 기본값; examPeriod/examUnset 부재는 미정 metadata로 처리. 기존 설정과 날짜를 덮어쓰지 않는다. 소수 goal 등 유효하지 않은 값은 원본 보존, 변경 전 명시 확인 및 변경 내역 표시; 근거 없이 전체 초기화 금지. 세션 경계 자동 전이는 저장된 상태로 확실히 입증할 수 있고 카운트를 증가시키지 않는 경우에만; 불명확하면 사용자 확인으로 세션만 종료할 수 있도록 한다.
- raw 읽기 실패, 부재, 손상 구별. JSON 파서 단계 중복 키(escape 해석 후 동일 키 포함), 위험 키, 미래/unknown 필드/ID 검사, 객체 크기/깊이 제한 및 안전한 렌더링. 정상 legacy에서 실제 생성 가능한 상태는 fixtures로 검증(북마크만 있는 기록 포함). 복원은 preview+확인+revision 재검사+replace. 자동 merge 없음. 원본 v3 및 현재 상태의 외부 백업 내보내기 유지.
- 무결성: migration sourceDigest는 정확한 legacy raw 문자열의 UTF-8 SHA-256(인코딩 조건 명시), 원본 재확인은 가능한 경우 문자열 자체 비교, 변경/삭제도 감지. 백업 선택적 SHA-256은 V3.4.0 필수 아님; 구현한다면 RFC 8785 등 명시한 정규화 규격/UTF-8/해시 범위/테스트 벡터 확정 후 추가하며 포함된 해시는 반드시 검증. 해시로 출처 인증하지 않음. 10 MiB는 파일 입력 상한 후보로만 사용; 초기 구현은 10 MiB 입력 초과 거부, 크기/깊이 제한, 저장 quota 실패 별도 처리. 10 MiB 저장 가능성을 보장하지 않으며 실제 iPhone 측정 후 최종 상한 조정. 유효한 큰 원본은 삭제 금지.
- action 하나의 논리 commit: 후보 복사→검증→lock 및 최신 raw/revision 확인→필요한 정상 snapshot 확보→단일 authoritative setItem→재읽기 검증→UI 확정. 여러 키의 원자성/장애 시 무조건 무변경 보장 금지. snapshot 확보 실패 시 위험 작업 중단; write 성공 여부 불확실/re-read 실패 시 쓰기 중지, 원본 및 후보 보존/내보내기, 중복 재시도 방지 및 재조회. 깨진 신규 상태에서 구버전 자동 복귀 금지. 이전 정상 snapshot은 명시 확인 및 손실 범위 표시 후 복원; 기존 최신 데이터 백업 우선. V3.3.9 코드 revert는 데이터 롤백이 아님; 호환 수정 우선, 역변환은 별도 승인.

### B. 동시 실행
- Web Locks exclusive lock(vocab990-state-v2-write) 및 revision/기대 raw 비교, storage/BroadcastChannel 보조 통지 승인. 초기화/이관/모든 저장/설정/undo/복원/복구를 같은 규칙으로 보호. stale writer는 자동 merge/덮어쓰기 금지, 최신 상태 확인 및 사용자 재시도. lock 미지원/획득 실패 시 임시 읽기 전용+원본 내보내기+명확한 안내 승인; 실제 주 사용 iPhone Safari 또는 홈 화면 PWA가 정상 학습 불가하면 출시 차단. 단순 localStorage 플래그/타임아웃으로 안전한 잠금 주장 금지. IndexedDB 대체는 별도 승인.
- 구버전은 lock 미참여: 업데이트 전 모든 구버전 탭/PWA 닫기 안내, 마이그레이션 전후 및 startup/foreground/write 전 legacy raw/digest 비교, 변경 시 신규 쓰기 정지·양쪽 raw 보존·복구 UI. 감지 불가능 경쟁 구간/교차 저장 영역 한계를 명시; 절대적인 동시 실행 차단 또는 데이터 손실 0 보장 금지. 두 실제 브라우저 context 내 페이지 및 구버전 쓰기 시나리오 시험.

### C. 구현 순서 및 승인 범위
1. feature/data-safety에서 최신 main 관리 문서만 안전하게 동기화(기존 06 작업 보존). 상세 명세에 ADR-002 보완 반영. package-lock.json 생성·검토, npm ci 전환; 네트워크 제한 시 CI에서 lockfile 산출 후 검토/커밋, 무분별한 write 권한/토큰 금지. 기존 CI 성공 결과 기록.
2. V3.3.9 테스트 재현 경로를 기준 SHA/fixture로 유지하고 신규 구현용 별도 안전성 시험 작성. 현재 VM source anchors와 numeric ID 및 저장 키 단정은 신규 코드에 그대로 적용할 수 없으므로 테스트 분리/재작성. 5개 KNOWN은 신규 안전 assertion으로 전환, 기존 기능 8개 의미 동등 보존; 미래 버전/잘못된 ID/커서 독립 시험. 새 모듈 추가 시 문법/CI 검사 범위 확장.
3. DATA-01/02 및 세션 전이 논리 저장 동시 구현 활성화, 5개 결함 수정, 모의·브라우저 회귀. 큰 ARCH-01 분리는 제외하되 데이터 안전을 위한 최소 모듈 분리 허용. 기존 스케줄러와 UI/오프닝 시각 효과 유지(오류/복구 UI 최소 추가 승인).
4. DATA-01/02 검증 후 QA-02 구현 승인: release-specific asset cache, 일관된 코드/자산 버전, 업데이트 중 저장 완료/사용자 동의, 구버전 캐시 관리, 실패/오프라인/롤백 시험. 현재 loopback HTTP smoke는 앱의 HTTPS 조건 때문에 SW 미검증; 별도 HTTPS origin에서 V3.3.9→V3.4.0 업데이트 시험. 실제 서비스와 origin 분리, 합성 기록만 사용. 시험 배포 생성/공개는 총괄 별도 검토. 02번 브랜치와 index.html/SW/자산 공유 충돌 협의; 02번 앱 통합/영상 변경은 이번 범위 아님.
5. 최신 SHA에 대한 CI/Chromium/WebKit 및 추가 P0 시험 결과, 실패 로그/환경, 원본 보존 비교, 잔여 리스크, 별도 시험 배포안 제출. 실제 iPhone Safari 및 홈 화면 PWA 검증 및 총괄 배포 승인 필수.

### D. 제한
main V3.3.9 유지, 실행 구현은 feature/data-safety만. main 직접 실행 수정/병합·정식 배포 금지. FSRS/4,000개 실제 확장/IndexedDB/대규모 구조 분리 보류. 02번 시각 디자인 무변경, 사용자 실데이터 사용/커밋 금지. 필요 시 draft PR은 총괄 검토용으로만 생성 가능. V3.4.0은 목표이며 모든 P0 미완료. 본 기록은 관리 문서 변경 및 CI 결과 조회에 한정.

## ADR-003 — 구현 검토 및 PWA 재검증 / 실제 기기 시험 계획 (2026-12-01)
총괄 검토 기준 main 9da0b85, feature/data-safety 127973a5d0def1bbbf5abbbc6acf0515d2e49f97: 46 commits ahead / 0 behind, 23 files. Draft PR #1 open/draft/unmerged. main V3.3.9 유지. 02번 branch c9096f45는 변경하지 않음.
[CI run 46613890624](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46613890624) 완료 FAILURE. baseline 성공(문법/기존 및 신규 Node), browser job에서 npm ci/Playwright/기준 browser 2/2 및 신규 일반 browser 8/8 성공. PWA 1/2: WebKit PASS, Chromium FAIL. job 142525814194 로그 직접 확인: legacy online → new online/migration → wait for complete candidate; waiting worker 확인 이후 '업데이트 적용' 버튼 visible 20000ms timeout. 앞선 수정에도 동일 증상 재현. 원인은 미확정. 06 보고의 신규 Node 34/34, 결함 5개 안전성 PASS는 해당 자동화 범위만 인정; 실제 iPhone은 NOT RUN. DATA-01/02/QA-01 구현 결과 인정, P0 최종 완료 보류. QA-02 미통과. 정식 배포/PR 병합 금지.
### 다음 승인 범위
- feature/data-safety에서 QA-02 수정·회귀, 필요한 데이터 보호 결함 수정과 추가 검증만 승인. 새 기능/FSRS/실제 단어 확장/IndexedDB/ARCH 대규모 변경 금지. 02 디자인 무변경. CI 전 과정 성공 및 정확한 head SHA의 결과 제출.
- Chromium 실패 원인 진단: registration scope 및 active/installing/waiting 상태, page visibility, ready/busy/study/intro/blocked, #updateNotice 존재·hidden·computed style, 콘솔/네트워크 및 타임라인/trace를 수집(개인 기록 없이). 단순 timeout 증가, locator 우회, 테스트 skip/조건 완화, 강제 skipWaiting 금지. waiting 표시 및 실제 사용자 동의/다중 탭 차단/오프라인/실패 설치 복구를 Chromium과 WebKit 모두 검증. 화면 복귀 및 학습 중 안내 지연/정상 복귀 시나리오 포함. 원인 확정 전 가설로만 기록.
- 추가 코드 검토: 현재 legacy SW의 network-first 특성상 신규 HTML 및 v2 이관이 신규 SW 활성화 동의 전에 발생함(시험도 이 순서). 이관 확인과 SW 전환 동의를 구분하고 과도기 혼합 자산/구버전 쓰기/오프라인 실패/재시작을 검증. 신규 SW의 캐시 누락 시 온라인 복구 경로 확인(현재 503 분기); 자동 구버전 복귀 금지. state/backup validator의 appVersion===3.4.0 고정이 후속 패치 호환을 차단할 수 있으므로 스키마/앱 버전 호환 정책 명시 및 안전한 동일 스키마 이전 버전 읽기 시험. 실제 미발생 장애로 단정하지 않는다. 신규 키+prev 동시 소실은 완전 감지 불가, 기존 raw 자동 재이관 경고와 외부 백업 정책 유지.
- 시험 배포 계획 조건부 승인: 전체 CI green 및 총괄 확인 후 Cloudflare Pages Direct Upload의 전용 고정 HTTPS hostname을 우선 후보로 사용(계정/비용/권한 확인 필요; 실제 주소 미생성). V3.3.9와 후보를 같은 시험 origin에 순차 수동 배포, 운영 sowhatareyoudoing.github.io와 hostname 분리. 같은 호스트 다른 경로/매번 다른 preview URL 사용 금지. 시험 빌드에 필요한 정적 자산만, 토큰/개인 기록 업로드 금지, 운영 브랜치 및 GitHub Pages 설정 변경 금지. 사용자 계정 생성/연결/비용은 별도 사용자 동의. 시험 배포 시 고정 주소·두 SHA·파일 해시/목록·릴리스 식별자·수동 절차 제출; CI 실패 상태에서는 배포 금지.
- 실제 iPhone Safari 및 홈 화면 PWA를 각각 시험할 계획 승인. 실제 서비스 대신 시험 origin, 합성 기록, 백업 다운로드/복원·세션/ID·설정/복습 일정·Web Locks·복수 탭·비행기 모드·재연결·실패 업데이트·quota·UI/오프닝을 검증. Safari와 PWA 저장 공유 여부는 가정하지 말고 각각 기준 버전에서 기록 생성 및 업데이트. 실기기 용량 스트레스는 시험 origin에서만. 주 사용 기기에서 쓰기 불가/기록 손상/필수 오프라인 실패는 출시 차단.
- 다음 보고: Chromium 근본 원인 또는 재현/미확정 증거, 수정 diff와 최종 CI 링크/로그, 두 엔진 PWA 전체 결과, 추가 호환/복구 검증, 시험 배포 패키지 및 주소 계획. 실제 서비스 배포 및 P0 최종 승인은 별도. 문서만 main 갱신.

## ADR-004 — 전체 자동화 검증 통과 및 독립 iPhone 시험 승인 (2026-12-01)
검토 기준 main c3d8af78edc381c9e6b880bc8fbfe83c9658613e, feature/data-safety 95634d8e58e20a1a84c85544ec3154fc5949930d (52 ahead, 0 behind, 25 files), 실행 구현 기준 16d3f808148d1397a81e193229fed980250a5e99, release v3.4.0-data-safety-5. Draft PR #1 open/draft/unmerged. UX-02 c2029c85 무변경.
- 총괄 직접 확인: [CI 46618835960](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46618835960) 정확한 head completed/success. 두 job 및 원본 로그 조회: V3.3.9 Node 13/13(역사적 결함 재현 5 포함), 신규 Node 37/37, 기준 browser 2/2, 신규 browser 8/8, HTTPS PWA 4/4, 합계 64/64, fail/cancel/skip 0. 문법, npm ci, Playwright, 시험 ZIP build/upload 성공. 실패 전용 trace upload 조건부 skip은 시험 skip 아님. 두 headless 엔진의 foreground 로그 background=visible이므로 실제 hidden→visible 미검증. 실제 iPhone/호스팅/물리 오프라인/quota NOT RUN.
- ADR-003의 Chromium 설치 정체 대응 및 추가 안전성 검증 인정. 보고/소스 근거: 순차 본문 완독 다운로드 및 실제 비동기 waiting 조건, SHA-256 기반 정확한 릴리스 자산/캐시 복구, 혼합 코드 차단, 구형 실제 writer 검출, 동일 스키마 이전 patch 호환. Chromium 내부 네트워크의 근본 원인은 미확정. 총괄은 소스 일부와 CI 원본 로그 확인, 전체 테스트 독립 재실행 아님. P0 자동화 게이트 통과, 최종 완료 및 main/정식 배포 미승인.
- [IPHONE_QA_PLAN.md 기준본](https://github.com/sowhatareyoudoing/vocab990/blob/95634d8e58e20a1a84c85544ec3154fc5949930d/IPHONE_QA_PLAN.md), [artifact 15471736951](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46618835960/artifacts/15471736951) 존재/미만료 확인. 2026-12-08 18:40 KST경 만료. 해당 run의 SHA256-MANIFEST.json 및 두 내부 ZIP만 사용. CI 로그상 baseline ZIP SHA256 d4c81d11f50b4725e40429240f5602f9a8ac3ef726d80d2e0c57b1c17a4877c8, candidate 6e08bb5b6754a860c03d1f4343fef4902d1ac21170f34c90dd3bad9268c62d39. 총괄이 ZIP을 직접 내려받아 해시 재계산한 것은 아님.
### 시험 승인
- ADR-003 HOLD를 위 정확한 패키지의 독립 시험용 수동 업로드에 한해 해제. 사용자가 Cloudflare 계정/비용/권한에 동의한 후 직접 고정 QA 전용 Pages Direct Upload 프로젝트 생성 및 업로드 가능. 계정 생성/연결, 비용 발생을 대신 승인하지 않음. 같은 고정 pages.dev hostname으로 baseline 먼저, Safari/PWA 각각 가상 기록 및 백업 확보 후 candidate 업로드. 다른 preview URL, 운영 origin, 실제 데이터 금지. 운영 GitHub Pages 설정 변경 금지. 파일 바이트/HTTPS 응답/주소 및 SHA 기록, 실제 호스팅의 자산 변형/리디렉션 등 실패시 원인 진단. 시험 주소는 아직 없음. 패키지 만료 시 정확한 SHA에서 재생성 및 무결성 검증.
- 06번은 사용자에게 Windows 다운로드/해시 대조/시험 프로젝트 업로드 절차를 단계별 안내하고 IPHONE_QA_PLAN을 실제 기기 기록표로 운용. 시험용 baseline 확인 이전에 candidate 업로드 금지. 실제 iPhone Safari 및 홈 화면 PWA 각각 baseline→candidate; 저장 공유 가정 금지. 데이터/ID/일정/북마크/설정/세션, 마이그레이션·SW 동의, Web Locks, 복수 탭, 물리 비행기 모드/재접속, 백업/복원, 실제 hidden→visible, 실패 업데이트/캐시 복구, quota, 기존 시각/학습 기능 검증. 수행 불가 항목 NOT RUN. 기기에서 cache/quota 등의 직접 조작이 불가하면 대체 검증 방안을 00번에 보고하고 임의 PASS 처리 금지. 필수 시험 실패/미검증 또는 쓰기 불가 시 정식 배포 차단.
- 06은 시험 발견 결함에 한해 수정 제안/검증, 새 runtime SHA/release/자산 digest/전체 CI 및 시험 패키지 재승인 필수. 현 후보를 임의 변경하지 않는다. main 실행 코드/PR 병합/정식 배포/02번 시각 변경/FSRS/대량 단어/IndexedDB/ARCH-01 대규모 작업 금지. 다음 보고: 시험 URL, SHA와 hash, 모델/iOS, 각 환경별 PASS/FAIL/NOT RUN, 합성 기록 비교 및 남은 위험. P0 최종 완료와 배포는 별도 승인.

## ADR-005 — 실기기 결과 인정, 최종 통합 및 출시 게이트 조정 (2026-12-01)
검토 기준 main 6b4c2db2b85ea93d20f92b93e73a5fe9823732da, feature/data-safety 95634d8e58e20a1a84c85544ec3154fc5949930d (52 ahead/3 behind, 25 files), release v3.4.0-data-safety-5. CI 46618835960 exact-head completed/success 재확인. Draft PR #1 open/draft/unmerged, REST mergeable=false, mergeable_state=dirty; main 추가 3개 커밋은 PROJECT_STATUS/ROADMAP/CHANGELOG 문서 변경뿐임을 비교 확인. PR 통합 충돌 해결 필요. 총괄은 이번에 실제 iPhone 시험을 독립 재수행하거나 서버 응답 해시를 직접 재계산하지 않았음.
### A. 시험 결과 인정 및 범위 조정
- 06번 ADR-004 실기기 보고를 근거로 QA origin https://vocab990-qa.pages.dev/ 에서 기준 4/4, 후보 5/5 응답 해시 일치, Safari/PWA 마이그레이션·기록/ID/북마크/복습 일정/설정/세션·실제 비행기 모드/저장/재실행/재연결 PASS 인정. Safari 기존 기록 19/19, PWA 6/6, PWA 세션 IDs 24/24, PWA 백업 8→5→8 및 손상 JSON/미래 스키마 거부. 시험 범위 내 손실/오연결 0. 기기 모델/iOS 미기록, SW 내부 상태 미계측, 실제 청구 미확인. Safari/PWA 저장 영역 독립은 해당 기기의 관찰로만 기록. 정식 앱에서 신규 백업 선택 후 구버전 거부 사례는 보고 근거이며 운영 데이터 전체 보존 증명 아님.
- DATA-01/02 및 QA-01은 기능/자동화/핵심 실기기 범위 합격 인정. QA-02 핵심 실기기 합격 인정하되 최종 통합 및 배포 경로 검증 대기. P0 전체 완료 및 main 병합은 아래 게이트 확인 후 별도 승인. ADR-004의 모든 수동 시험 반복 요구를 위험 기반으로 조정한다.
- 기존 자동화 시험으로 실제 quota 고갈(오류 주입임), cache 삭제/손상, 잘못된 서버 자산/실패 업데이트, 구버전 writer, 스냅샷 복구, unknown ID, Web Locks 미지원, 학습 중 업데이트 지연, Safari 비정상 백업 등 중복/파괴적 수동 검증을 대체하는 출시 판단을 승인한다. 실제 기기 NOT RUN 표기는 그대로 유지, 자동화로 실기기 PASS라고 표시 금지. 실제 iPhone 정상 쓰기 경로는 코드상 lock이 필수인 점과 성공 기록을 간접 근거로 인정, 직접 API 계측/모든 경쟁 조건 보장 아님. 접근성/발음/정량 성능은 후속 UX/ARCH 검증 과제로 기록, 현재 기준의 핵심 기능 장애 발견 시 출시 차단.
### B. 최종 최소 실기기 확인
- QA origin에서만, 모델/iOS 한 번 기록. Safari에서 같은 QA 주소 두 탭으로 복수 실행 후 한 탭에서 북마크 변경, 다른 탭은 복귀/재시도 시 최신 기록 반영 또는 안전 차단을 확인; 덮어쓰기/손실 없어야 함. 홈 화면 PWA는 학습 저장 후 다른 앱 이동 또는 화면 잠금→복귀→기록 및 세션 확인. 필요하면 안전한 재조회. 두 환경의 모든 기존 시험 반복, quota 채우기, 캐시 삭제, 개발자 도구 설치는 요구하지 않음. 미수행 시 사유와 대안 제출, 임의 PASS 금지.
- 정식 서비스는 배포 전 V3.3.9 Safari/홈 화면 앱 중 실제 사용하며 기록이 있는 각 환경에서 외부 JSON 백업을 기기/파일에 저장하고 파일 열림/기록 존재 확인. 사용자 실데이터를 공개 GitHub/QA/채팅에 업로드하지 않는다. 정식 앱 복원 시험/저장소 삭제 금지. 구버전 앱 및 탭 닫기 안내. 기존 신규 백업 선택 사건의 실제 운영 데이터 무변경은 확인되지 않았으므로 현재 기록만 확인하고 임의 초기화 금지.
### C. 통합 및 배포 조건
- feature/data-safety에서 main 최신 ADR-004/005 및 이전 기록을 보존하며 관리 문서 충돌 해결 승인. 강제 push/운영 파일 수정/병합 금지. 검증된 후보의 5개 실행 파일 index.html, data-safety.js, sw.js, manifest.webmanifest, icon.svg 바이트/Git blob SHA 동일성 유지. UI 변경 포함 runtime freeze. 원래 시험한 후보와 통합 후보의 runtime 동일성을 증명.
- 추가 자동화: 현재 HTTPS fixture는 root('/')에 한정됨. 운영 /vocab990/와 동일한 하위 경로/상대 manifest start_url·scope·SW registration scope·자산 URL 및 canonical URL 처리, V3.3.9→V3.4.0, 데이터 보존/오프라인을 Chromium·WebKit 양쪽에서 시험. 동일 origin 내 다른 path/캐시/저장소에 관한 한계를 확인, 시험은 격리 origin/합성 데이터. 운영 환경 자체를 사용하지 않음. 실행 파일 변경 필요 시 중단하고 새 release marker, 4자산 digest, SHA, 전체 CI 및 필요한 실기기 회귀 범위 재승인 요청.
- 최신 main 동기화 후 PR mergeable 확인, 통합 head와 가능한 PR merge 결과의 CI 전체 success, 시험 목록/실패 0, 동일 runtime 확인, 기기 최소 시험/백업 준비 보고. CI 기록과 배포 후보 파일 목록 확보. 실제 운영 병합/배포는 00 별도 명시 승인 후에만. 병합 직후 실제 서버 응답 5파일 SHA-256 및 운영 URL/리디렉션 확인, 사용자 백업 보유 상태에서 신규 버전 정상 전환/기록 보존·오프라인 핵심 smoke 확인 계획을 제출. 오류 시 배포 중단/호환 수정 우선, 자동 V3.3.9 코드 revert 및 데이터 삭제 금지. GitHub Pages 배포 특성상 main 병합이 운영 배포를 유발할 수 있음. 지금 merge 금지.
### D. 후속 작업
- BUG-UI-001 시험일 입력창 카드 경계 초과(기준에서도 관찰), BUG-UI-002 복원 확인 문자열 literal \\n(기능 통과, 가독성 문제)는 현재 보고 범위에서 비차단으로 평가, V3.4.1 최소 UI 패치 후보에 등록. 사용자 요청 없이 학습 알고리즘/저장 구조 변경 금지. 확인 내용이 읽기 어렵거나 조작이 불가능한 추가 증거가 있으면 재분류. runtime freeze 유지, 별도 브랜치에서 재현/검증 및 승인 후 수정.
- UX-01 하위 UX-01-MOTION 전역 모션 개선 등록(P2, 01번 담당, 오프닝 제외). 탭/화면/카드/정답·평가/북마크·버튼/진행률/분석 화면 전환. reduced motion, 빠른 입력/중복 답변·저장, 접근성, 성능, 애니메이션 실패 시 내용 표시 기준. 01번은 설계/목업부터 시작 가능, 앱 실행 코드 반영은 P0 및 안정 버전 이후 별도 승인. 02번 UX-02 독립 유지. 후속 우선순위: V3.4.0 통합→UI 패치 및 ARCH-01/LEARN-01 데이터 계약→FSRS 및 검수 어휘 확대, UX 별도 병행; 실제 개발 승인 단계별. IndexedDB 등 미승인 유지.
- 다음 06 보고: 최신 동기화 SHA/동일 runtime 5개 확인, PR mergeable 및 전체 CI, subpath 양 엔진 시험, 최소 실기기 결과/모델·iOS, 운영 백업 준비 여부(개인 파일 제출 불필요), 배포/실패 대응 계획. 총괄은 사용자 수동 작업을 최소화하는 방향으로 위험 수용 기준을 조정했으며 P0 최종 완료 및 정식 배포는 미확정. 이번 main 변경은 관리 문서만.

---

## 06번 개발 브랜치의 이전 시험 이력 (역사적 기록)
아래 기록은 당시의 상태이며 최신 승인 및 검증 상태는 위 ADR-004/005 및 후속 시험 보고를 우선한다.

## 06번 ADR-001 후속 — 상세 설계 및 QA 기반 (2026-12-01)
기준 main 5b46944812e70c44e47ddd668f1c4fb5f1616eb5, 실행 기준 c78e5ab. feature/data-safety 전용. DATA_SAFETY_SPEC.md(최신 명세 커밋 6db15cb63ab76b9ccd358cdda792a053ba4ddc06), tests/baseline.test.cjs(0322d037), package.json, tests/browser.test.cjs, tests/check-syntax.cjs, .github/workflows/qa.yml, .gitignore 추가. README/VOCAB_SCHEMA/TEST_CHECKLIST/ROADMAP/CHANGELOG/본 문서 갱신. 앱 실행 파일·데이터 키·버전·오프닝 무변경, main 병합 없음. 실제 사용자 기록 사용 없음.
ID 조사: 최초 preview 8b6726a~c78e5ab 17개 커밋의 24개 표제어 순서/배열 ID/저장 키 동일. 최초 a521fd8의 index.html 404; 미확인 외부 백업 자동 이관 금지. 일부 버전 설정 기본값 차이 확인, 명세에 반영.
검증: Node 22.16.0, 고정 시간/TZ=Asia/Seoul, 실제 코드 두 발췌 checksum 일치 후 VM 테스트; 정상 PASS 8/8, 기존 KNOWN 결함 재현 5/5(안전성 FAIL 5), 예상 외 실패 0. GitHub 테스트 blob b52fcb86566f2266edbaf383c6a3f6c74eee7570과 로컬 일치. 전체 JS/SW/manifest 및 Playwright/CI/실제 iPhone/PWA update NOT RUN. DNS 제한으로 npm 의존 설치/lockfile 생성 미수행; workflow push 실행 결과 미확인. NODE/Playwright 직접 버전 고정 및 CI read-only 권한; npm ci 전환/CI 결과 확인 필수.
다음 승인 요청: DATA_SAFETY_SPEC 상세 신규 키/스키마/legacy 기본값 및 출처 불명 백업 정책, Web Locks 미지원 읽기 전용 제안, revision·snapshot·구버전 쓰기 탐지·롤백 및 해시 규격. 승인 후 DATA-01/02 동시 구현, 5개 결함 재현을 안전성 assertion으로 전환, 전이/실패/다중 실행 검증, QA-02, iPhone 실제 시험. V3.4.0은 목표로 유지. DATA/QA P0 미완료, 릴리스 금지. 변경 최종 SHA는 브랜치 이력에서 확인(문서 자신의 커밋 SHA 자기 참조 불가).


## 06번 ADR-002 구현 및 CI 검증 — 중간 릴리스 게이트 (2026-12-01)
2026-12-01 ADR-002 구현 기준: main 9da0b852c5346edc90176e77da75ffdcea678941 (V3.3.9 유지), feature/data-safety 코드·시험 SHA 464d3a9e458d1450f5ef801fdb32160acf3769f3. Draft PR #1 검토/CI 전용, main 병합 및 배포 금지. main 관리 이력만 feature에 병합(44a59236, 병합 전후 파일 diff 0). 실제 사용자 데이터 없음.
DATA-01/02 실행 후보 반영: 영구 ID 고정·기존 원본 보존·v2 데이터 검증/복원·Web Locks/revision·논리 세션 commit·오류 복구. 기존 결함 5개 대응 assertion 및 일반 브라우저 검증 성공(아래 검증 기준 SHA). QA-02 코드 반영, HTTPS 시험 실패/재시험 필요. CSS 및 주요 오프닝 애니메이션 코드 버전 표기 외 동일 확인(44a59236). 02번 디자인/영상 무변경. 단어 24개 값 및 삽화/연어 참조 동일, 가상 추가/retired 시험 통과. 실제 사용자 데이터 없음.
CI run 46611074405(44a59236) 직접 job/log 확인: 기존 Node 13(8 정상/5 결함 재현), 신규 Node 33(안전 30+catalog 3, SHA-256 포함), 기존 브라우저 2, 신규 Chromium/WebKit 8 PASS, fail/skip 0. npm lockfile을 해당 CI에서 생성하고 npm ci 성공 검증 후 커밋(69944b86), 직접 의존성 Playwright 1.56.1 및 core/optional fsevents의 registry/integrity 확인. CI run 46612073063(9e88faf)에서 커밋된 lockfile npm ci, 문법, 기존/신규 Node 및 일반 브라우저 모두 PASS. HTTPS PWA는 Chromium 150초 시간초과(취소), WebKit context.setOffline(true) 후 page.reload 내부 오류(FAIL), 0/2 PASS. 원인 확정 아님. SW 소스 V8 mock 4/4 PASS는 브라우저 시험 대체 아님. 이후 aac8a9c에서 확인 시점 raw/prev 재검사, 원본 크기 제한, 복구 UI, 테스트 정리 보완, release marker -2. 464d3a9에서 실제 origin 소켓 단절 방식과 단계 진단 시험 추가. 최신 CI 결과는 별도 기록 필요(이 문서 작성 시 미확정).
승인 필요: QA-02 재시험 결과, 실제 iPhone 별도 HTTPS 시험 origin(같은 github.io 호스트의 다른 경로 금지), 실사용 기기 Web Locks 및 저장/오프라인/업데이트 확인. 구버전 동시 실행/전체 저장 삭제 위험 잔존. 10 MiB 파일 상한은 quota 보장 아님. 코드 revert는 데이터 rollback 아님. main 및 배포 변경 없음. 모든 P0 최종 승인 대기.

후속 CI 46613356808(464d3a9): Node 기준 13/13, 신규 34/34(원본 확인 경계 추가 포함), 기존 브라우저 2/2, 신규 8/8, committed npm ci 및 문법 PASS. HTTPS PWA origin 단절 시험 WebKit PASS, Chromium은 waiting worker 확인 후 업데이트 적용 버튼 표시 20초 timeout FAIL. 로그에서 실제 실패 위치 확인(142524106454). 물리적 오프라인 emulation 실패 이력 유지. 후속 수정은 foreground에서 registration.waiting 재조회(3초 간격, 로컬 API/네트워크 요청 아님), statechange/foreground 및 활성화 전 최신 registration 확인. release marker v3.4.0-data-safety-3. 수정 후 CI 결과 확인 필요. 실제 iPhone 미검증/P0 미완료.


## ADR-003 — QA-02 원인 진단 및 자동화 검증 (2026-12-01)
main 승인 c3d8af78edc381c9e6b880bc8fbfe83c9658613e 동기화(84b43ef6, 관리 문서 3개 변경만). 구현 및 검증 기준 16d3f808148d1397a81e193229fed980250a5e99, 릴리스 v3.4.0-data-safety-5. Draft PR #1 검토 전용. main V3.3.9, 실제 배포 없음, P0/정식 전환 승인 대기.
- 46613890624(127973a): 재조회 FAIL(Chromium 버튼 20초 timeout), WebKit PASS. 46615973737(84b43ef): Chromium t≈51~20055ms 동안 visible, ready=true,busy=false,study=false,intro=-1,blocked=false, active activated/installing installing/waiting null, localWaiting null, notice/button null. CSS 숨김 아님. 46616673357(9d4fe5f): resolved waiting=false, worker phase fetching, origin에 새 index/module/manifest GET 도달, 마지막 icon GET 미도달. WebKit 4자산 도달 및 정상 waiting/UI. 네트워크 내부 정체의 세부 원인은 미확정. 이전 waitForFunction(async ...)는 Promise truthiness 때문에 실제 waiting=false에도 반환될 수 있음; 실제 evaluate 결과를 20초 한도에서 반복 검증하도록 수정(조건 완화 없음).
- d3bffea / CI 46617129594 전체 SUCCESS: 병렬 fetch 대신 순차 요청+본문 arrayBuffer 완독+새 Response. Chromium 4개 파일 도달, worker complete, 실제 waiting installed 및 표시 DOM(t≈305ms), WebKit PASS. CSS 수정/timeout 증가/강제 활성화 없음. 이후 16d3f80에서 고정 SHA-256 4자산/동일 릴리스 복구, root canonical URL, 12초 총 network abort(실패 처리, 성공으로 간주 안 함), wrong-release module 거부, 학습 중 적용 요청 차단, 이관/worker 전환 동의 분리, 활성화 전 자산·client 재검사. 동시 legacy SW lock 미참여/새 client 경쟁 구간 및 저장소 전체 삭제 한계 유지.
- CI [46618156421](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46618156421) 직접 job/log 확인: baseline SUCCESS, browser SUCCESS, 전체 SUCCESS. 문법, committed npm ci, Playwright install PASS. V3.3.9 Node 13/13(역사적 정상 8+결함 재현 5), 후보 Node 37/37(안전성 33+catalog/hash 4), 기존 browser 2/2, 신규 browser 8/8, 격리 HTTPS PWA 4/4(각 엔진 전체 transition/recovery 및 실제 legacy writer 시험 2개씩), fail/cancel/skip 0. Chromium/ WebKit 실제 waiting, DOM visible, 동의 취소 및 학습 중 hidden→pause 표시, 다른 페이지 활성화 차단, 승인 후 전환, origin socket outage·오프라인 학습·재실행, 필수 각 파일 삭제 및 정확한 온라인 복구, 캐시 전체 삭제 복구, 잘못된 bytes 및 missing+outage 503 복구 UI, 실패 worker rejected, 혼합 module 차단 전 v2 미생성, 실제 V3.3.9 탭 저장 후 v2 raw 보존/재시작 시 block 검증. Foreground bringToFront 호출/visible 및 UI 확인, 두 headless 엔진에서 실제 background visibility=visible로 기록되어 hidden→visible 전이와 물리적 비행기 모드는 NOT RUN(실기기 필수). 테스트 환경은 self-signed 격리 HTTPS, 운영 아님. 실패 trace 보존 설정 추가, 이 성공 run은 실패 trace 없음.
- 앱 버전 정책: Schema 2/dataset legacy24-v1 동일 및 전체 필드 검증 필수. 안정 3.4.x 중 현재 writer patch 이하만 읽기/복원; 미래 patch·다른 minor·prerelease·malformed·schema/dataset 불일치/unknown field 거부. 3.4.1 가상 writer에서 3.4.0 state/backup 읽기, open raw byte 불변, commit 현재 writer stamp/revision 증가/prev 원본, 구 writer의 미래 버전 거부 PASS. 실제 앱 3.4.0 유지.
- CI build-only artifact 15470004496(vocab990-iphone-qa-packages-HOLD, run 46618156421) 실제 생성/업로드 성공. V3.3.9 4개 정적 파일 ZIP 및 후보 5개 정적 파일 ZIP, SHA256-MANIFEST.json(두 Git SHA/파일·ZIP hashes); git show 및 zip 재추출 hash 검증. 정확한 시험 SHA의 artifact만 총괄 승인 이후 사용. 보존 7일(만료 시 동일 SHA 재생성). 시험 origin/Cloudflare 계정 연결/비용/실제 업로드 없음. [IPHONE_QA_PLAN.md](IPHONE_QA_PLAN.md) 참조. 최종 문서-only SHA의 CI 결과는 PR 및 후속 보고 확인.
- main index blob 28ef42c24a0cc85c1dcbdb11273db29b9e906684, SW 661ceb351d8b0fe7f55adc9536ea41a720b9035c 동일. 후보 CSS/주요 opening 애니메이션 코드 버전 표기 외 동일 확인. 실사용 데이터 없음. FSRS/IndexedDB/4,000개 확장/대규모 ARCH 변경 없음. 실제 iPhone, 물리 offline/저장 quota/Cloudflare 전환 NOT RUN. P0 최종 완료·배포 금지.

## ADR-007 — V3.4.0 운영 출시 인정 및 V3.4.1 안정화 우선 (2026-12-01)
총괄 직접 확인: PR #1 closed/merged, merge SHA 2c8696b82f05e8f38ba540ffcfce0a44ec52019b, 승인 후보 9831b68 대비 파일 diff 0. [Pages 46648418483](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46648418483) SUCCESS; [운영 응답 46648832234](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46648832234) SUCCESS 및 job 142647185181 원본 로그 5/5 SHA256, HTTP 200, alias 2/2 확인. 문서-only main 1fd3e93b69e69329bd7927cc29a7c7cefec86ca9의 [Pages 46650681670](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46650681670)도 completed/success. 출시 커밋 대비 3개 관리 문서만 변경. 68/68 출시 전 CI 인정 유지. 운영 iPhone 결과는 06 보고/사용자 확인에 근거, 총괄 독립 실기기 시험이나 개인 JSON 전체 비교/최신 서버 직접 재다운로드 아님.
- ADR-006 운영 출시 완료 인정. 정식 V3.4.0 유지(릴리스 v3.4.0-data-safety-5, schema2/legacy24-v1, 24단어). DATA-01/02 QA-01/02의 출시 전 완료 유지. BUG-PWA-001 공식 등록: **P0(실행 불가/다음 runtime 출시 차단), OPEN, 재시동 후 증상 해소, 근본 원인 미확인**. 첫 실행 및 강제 종료 후 재실행 FAIL을 유지. 재시동 후 정상 실행/학습/오프라인 PASS는 증상 완화 근거이지 수정 증거가 아니다. 현재 동작이 회복됐고 데이터 손실 증거 없음에 따라 운영 유지, 자동 rollback/삭제 금지. 재발 또는 쓰기 오류 시 신규 개발/배포 및 추가 쓰기 중지, 비파괴 진단 우선.
### 06번 후속 범위 — V3.4.1
- 신규 브랜치 fix/v3.4.1-stability를 최신 main에서 분리. 먼저 BUG-PWA-001 소스/로그/실행 초기화 단계 분석, 격리 QA origin에서 V3.3.9→3.4.0 및 3.4.0→패치, 첫 실행/재실행, 오프라인/저속/요청 실패/모듈 오류/저장 읽기 오류/worker 설치/활성화/복귀를 재현 또는 failure injection. 현재 index.html의 빈 main과 외부 module/비동기 retryOpen 전 렌더 부재는 무표시 위험의 소스상 관찰이며 실제 검은 화면 원인 확정 아님. SW/캐시, iOS WebKit 프로세스/홈 화면 launch, CSS/온보딩 및 init exception/Promise 정체는 가설로 분리. 실제 업데이트 장애의 원인 증거와 재현 여부 명시.
- 원인 확인 가능 여부와 무관하게 무표시 시작 상태 방지용 정적 초기 표시/초기화 단계 및 오류/시간 초과 안내, 저장을 건드리지 않는 안전한 재시도, 필요 최소 로컬 진단(릴리스, 단계, 오류 유형, SW 상태, 경과시간; 학습 내용/백업/개인정보/외부 telemetry 금지)을 설계한다. 기존 성공 경로/온보딩/디자인 보존, timeout 시 진행 중 쓰기 취소됐다고 가정하지 말 것, 중복 쓰기/무한 reload/무조건 skipWaiting 금지. 캐시 복구가 이전 릴리스 자산 부재 및 새 worker 대기 시 사용자를 가둘 가능성 검토. 실제 원인 미확인 시 '방어 개선'으로 기록, 원인 수정 완료 주장 금지.
- BUG-UI-001/002는 동일 V3.4.1 후보에 포함 가능하되 별도 논리 커밋 및 회귀 시험. 최소 CSS(설정 날짜 입력 카드 경계/Safe Area/좁은 뷰포트), confirm 등 사용자 문구 literal escape 전수 확인 후 줄바꿈 수정. 저장/백업 검증 및 확인 로직, 학습 방식 변경 금지. P0 장애 방어 먼저, 큰 디자인 개편 제외. 코드 변경 전 계획과 근거 제출, 별도 승인 후 실행 코드 수정; 이 ADR은 분석/재현/테스트 계획 범위 승인.
- CI의 ADR-005 95634d8 runtime freeze를 후속 패치에 그대로 강제하면 정상 변경도 실패한다. 역사적 68시험 유지, 승인된 patch 기준과 자산 해시/릴리스 일관성 검증 및 PR 검증 유지, branch trigger는 새 개발 브랜치에서도 실행되도록 명시적 검토. 테스트 우회/삭제 금지. 새 release ID 3파일과 4자산 SHA256 재생성, schema2/dataset 유지 및 V3.4.0 backup/state 이전 patch 호환 확인. 전체 자동화/격리 HTTPS /vocab990/ 및 root, 실제 iPhone 핵심 시작/업데이트/저장/오프라인 회귀를 위험 기반 최소 범위에서 검증, 운영 배포 별도 승인. 운영에서 destructive test 금지.
### 다른 채팅방 및 운영
- 01번 UX-01-MOTION 설계/목업 시작 승인, 02번 독립 오프닝 제작 유지. 두 브랜치의 앱 통합/실행 파일 변경은 별도 승인. 03번 LEARN-01/02/03 및 04번 VOC-01은 설계/연구/기존 24개 검수만 병행 가능(실제 데이터/코드 변경 금지). 실제 FSRS/ARCH-01/대량 어휘 확장/05번 삽화 통합은 V3.4.1 안정화 후 별도 승인.
- 사용자에게 기존 외부 backup 보관, 추가 전체 반복 실기기 시험 요구 금지. 재발 시 발생 시각/온라인 여부/버전/표시 화면, Safari와 PWA 차이 등 가능한 비파괴 증거만 요청; 앱 삭제/브라우저 데이터 초기화/새 backup 강제 복원 금지. iPhone 재시동은 임시 복구 수단으로만 취급. 실제 운영 데이터는 GitHub/시험 서버/외부 전송 금지.
- 다음 06 보고: BUG-PWA-001 관찰 사실/가설/원인 범위, 재현 로그 및 실패 주입 계획, 안전한 부팅/복구 설계, 두 UI 결함의 최소 수정 범위, V3.4.1 실행 구현 승인 요청. 실제 출시 전후 검증 분리. 이번 main 변경은 관리 문서만.

## ADR-008 — V3.4.1 안정화 실행 구현 조건부 승인 (2026-12-01)
총괄 직접 확인: main 3e88e045fcf9b386e7d718da9f3197ef369397d2, fix/v3.4.1-stability 019d2f304b089428a0bcaee39a0026f498fa914b(4 ahead/0 behind, 변경 4개: V341_STABILITY_PLAN.md, tests/adr007-node.cjs, tests/adr007-browser.cjs, .github/workflows/adr007-diagnostic.yml). runtime 무변경. [진단 CI 46653885237](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46653885237) head 8b7ec18f37b1aa40b14926c8760e281cd4427531 completed/success, 두 job 원본 로그 직접 확인: Node 5/5, Chromium 3/3, WebKit 3/3, fail/cancel/skip 0, frozen 5 runtime 비교 성공. 11개 PASS는 역사적 취약 경로 재현 성공이지 수정/제품 안전성 PASS 아님. loopback HTTP(SW 차단) 및 VM/mock 결과이며 실제 iPhone/원래 검은 화면 원인 재현 아님. 기존 68개 원본 보존, 이번 전체 재실행 미수행.
[V341_STABILITY_PLAN.md](https://github.com/sowhatareyoudoing/vocab990/blob/019d2f304b089428a0bcaee39a0026f498fa914b/V341_STABILITY_PLAN.md)의 분석/구현 범위 인정. BUG-PWA-001 P0 OPEN, V3.4.0 운영 유지. 초기 빈 main, module 지연/초기 예외/digest 지연 및 stop 이후 late migration write/unblock, cache pending/old hash mismatch는 소스/시험 근거가 있는 별도 취약 경로. 실제 운영 장애의 인과관계 미확정.
### 구현 승인 및 필수 조건
- ADR-007 runtime HOLD는 fix/v3.4.1-stability의 승인 범위에 한해 해제. 최신 ADR-008 문서 안전 동기화, 충돌 시 이력 보존, main/운영 변경 금지. 기존 검증 버전과 02번 오프닝/학습 알고리즘/24개 ID/schema2/legacy24-v1/저장 키/backup 검증 정책 유지. runtime 변경 허용 파일 index.html, data-safety.js, sw.js; manifest/icon 바이트 보존. 테스트/CI/관리 문서 및 QA 패키지 생성 스크립트 범위 허용. 추가 runtime 파일/데이터 계약 변경 별도 승인.
- 정적 접근 가능한 초기 표시를 외부 모듈 이전 제공, 최소 독립 bootstrap 및 no-script 안내, 단계/오류/지연/보호/준비 완료 구분, 정상 렌더 확인 후 초기 표시 제거, 정상 경로에 강제 대기/새 오프닝 없음. 약 2초/15~20초는 제안값, 실제 경과시간/foreground 복귀 기준 및 사용자 동의 대기 제외. 초기화 타임아웃·오류·외부 모듈 미로딩·렌더 예외·처리되지 않은 rejection 때 학습/쓰기/업데이트가 안전하게 차단되는지 시험. HTML 자체 미수신 또는 OS/렌더러/JS 실행 불능 시 화면 방어 보장 불가.
- 데이터 안전 최우선: store 수준 operation epoch/token과 단일 진행 작업(잠금 대기 포함), init/migration뿐 아니라 commit/recover/restore/verify/retry 등 late completion이 쓰기/ready/unblock을 바꿀 수 있는 모든 경로 검토. await 이후 및 동기 setItem 직전 유효 세대/lock/expected raw+legacy+prev 확인. 취소된 세대의 후속 쓰기·상태 adopt·UI 허용 금지. 단순 Promise.race/stop만으로 취소로 간주 금지. timeout 이후 이미 실행된 setItem은 되돌릴 수 없으므로 uncertain 상태에서 추가 쓰기·자동 retry·복구 금지, 결과 settle/원본 재읽기/검증 후 명시적 판단. snapshot까지 기록된 경계 및 KEY/PREV 변경 여부, 원본/후보 export 보존 시험. 읽기 전용 재확인은 정상 v2의 revision/version/raw를 바꾸지 않음. 신규 생성/legacy 이관/복구는 기존 명시적 조건과 동의 유지. 동시 탭·구버전 writer 안전성 유지, 자동 병합/초기화/rollback 금지. 읽기 실패와 값 부재 구분.
- SW: bounded navigation/fetch 보호 응답, cache/open/match/read/hash/put/install/activate 지연 및 실패 주입, 단일 repair 작업 유지. 응답 timeout과 실제 작업 취소 구분, 늦은 결과가 이후 캐시/활성화 결정을 변경하지 않도록 세대/릴리스 확인 및 재검증. 이미 실행된 캐시 쓰기 취소 불가 인정. 불완전 자산/해시 불일치/잘못된 모듈/강제 skipWaiting 금지. old active worker의 캐시 손상 + 신규 서버 exact bytes 불가 + waiting 새 worker 조합은 별도 V3.4.0→3.4.1 실제 HTTPS 시나리오에서 검증. 정상 브라우저 lifecycle/사용자 동의와 모든 client 종료 후 자연 활성화 구분. 이전 SW 자체는 원격 즉시 수정 불가, 운영 데이터/캐시 삭제나 unregister를 일반 복구 절차로 요구 금지. 검증된 복구 경로 없으면 재보고. 로컬 진단 whitelist(단계/코드/경과시간/release/visibility/standalone/SW 상태)만, raw/학습 내용/개인정보/URL query/stack 외부 전송 금지.
- UI-001: 설정 date input 최소 CSS만; 320/375/390/430 CSS px, 양 엔진 경계/scroll/날짜 저장 및 실제 iPhone 확인. UI-002: restore/repairLegacy/recoverSnapshot의 확인 문구 literal escape 4곳 등 실제 표시 검증, 개행만 수정, 동의/취소/검증/쓰기 로직 유지. 별도 논리 커밋. 대규모 UX/02번 디자인 변경 금지.
### QA 및 출시 게이트
- 먼저 고정 V3.4.0 68개와 ADR-007 진단 11개를 정확한 기준 runtime에서 실행(역사적 79개, 결함 재현 포함); 진단 workflow의 freeze 및 시험을 변경 runtime에 그대로 실행하지 않고 별도 frozen checkout/fixture에서 보존. 현 후보 기존 68개 대응 회귀와 신규 안전 assertion을 별도로 수행, hardcoded APP 테스트는 이전 patch→현재→미래 patch 의미 보존. 결과를 역사적 재현/후보 안전성/실기기로 나누어 보고; 삭제/skip/완화 금지. 신규 회귀에는 지연 완료 및 토큰, snapshot/KEY write 경계, 중복 retry, cache/worker, 무모듈/no-JS/예외/동의 취소, UI 포함.
- ADR-005 runtime freeze 역사적 기준 유지, 신규 candidate exact SHA의 5 runtime 재동결; CI branch trigger fix/v3.4.1-stability 및 PR main, approved diff allowlist, 3 release marker 정합성, APP 3.4.1 및 새 release(v3.4.1-stability-1 제안), 4 asset SHA256/배포 5 hash 재생성 검증. V3.4.0 이전 patch state/backup 읽기 무변경, write 후 현재 patch/version/revision 및 prev 보존, 미래 patch 거부. root 및 /vocab990/ 격리 HTTPS 양 엔진에서 3.3.9→3.4.0 역사적, 3.4.0→3.4.1 핵심 및 3.3.9 직접→3.4.1 경로(지원할 경우 필수) 확인. QA package exact SHA 3 ZIP build-only HOLD. 독립 QA origin 업로드/실기기 시험 및 운영 배포는 별도 승인. 사용자가 전체 시험 반복할 필요 없음.
- 구현 순서: 부팅/데이터 보호 → SW → 두 UI 최소 수정 → release/hash/CI → 전체 자동화. 보고: 최종 SHA/변경 파일/CI 및 로그/각각의 test count, 재현과 수정 증거 구분, root cause 여부, 위험/한계, iPhone 최소 시험 계획. BUG-PWA-001 원인 미확정 시 방어 개선으로 기록, 실제 장애 해결/수정 완료로 표시 금지. P0 다음 릴리스 게이트 별도 심사.
- 01 모션/02 오프닝 독립 설계, 03 연구/04 24개 검수 허용 유지; 신규 실행 통합 및 FSRS/대량 어휘/ARCH/IndexedDB 보류. 이번 main 변경은 관리 문서뿐.
