# TEST_CHECKLIST — 릴리스 검증 기준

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

## ADR-028 Phase B 종료 승인 / Phase C L00 인계
2026-12-03 KST | 00-2 총괄. lexical-engine v0.1.0-alpha.1 제한적 독립 기술 시제품 COMPLETE/PASS 승인 (태그/정식 릴리스 아님). feature/lexical-engine-adr028 문서 체크포인트 3591c63ffc8b9ec2eec711c8ee0586ca64d352fe, 검증 실행 53bc4b47ff9e341a1119774e1cce70a450bc505b. CI47075645572 completed SUCCESS, 4/4 jobs (baseline144146053518, sidecar144146054022, scale144146054060, frozen144146054177); 이전 총괄 원본 로그 검토와 이번 메타데이터/보고서/변경 내역 확인으로 인정. 실행 이후 문서 3개만 변경: PHASE_B_FINAL_REPORT.md, PHASE_C_HANDOFF.md, ADR027_REGRESSION_REPORT.md (workstreams/04-vocab/lexical-engine/). ADR027 548/548=245+303, B1~B7-1 133/133, migration negatives23/23+controls2/2, separate release rejection23/23, scale4/4 (8 runs, embedded 112 negative assertions/24 simulated recovery, not additive). 첫 CI47075532854 FAILURE(래퍼 진단 기대치), 이전 실패 모두 보존. Phase A 고정 마이그레이션 기술 완료/권리 잔여 PARTIAL. 500/616/25, genesis1147 events SHA256 5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a, original state 2efe56d1becaa7ff12840ef8f402868cdb3e495abef304ad7fa0108615e1596c. B2 합성 제안 가능 6/616, 610 HOLD_NO_B2_EVIDENCE (역사 근거 부재 의미 아님); 모두 HOLD, 신규 ID/AI QC pass/human/release-ready 0, 실제 시험 빈도/순위/coverage null. 4000 fixture-only PASS, 실제 전체 엔진 NOT RUN; max RSS1265300 KiB, core942532 KiB; memory/IO optimization deferred. B7-1 Linux local temp only: multi-field SIGKILL4/4, forced race2/2, trusted tail1/1, atomic bundle SIGKILL5/5, incomplete/repro2/2. Legacy B6 non-atomic retained. Anchor authentication/storage/update, host/power-loss/distributed FS, scale real SIGKILL, general secret detection NOT RUN. Node22.16.0 test runtime, forced Node24 action observed compatibility, native action upgrade separate approval. External retrieval/probe3 NOT RUN; linguistic/human QC and rights not certified.
**결정/담당:** L01 Phase B 업무 종료; 추가 코드/시험 반복/의존성 변경 중단, 기술 지원은 별도 승인. L00 Phase C 공식 원천별/버전별 이용 권리 등록 및 30개 기존 표제어 비교시험 사전등록 준비 승인. Acquisition/internal use/derivative/distribution 별도 ALLOW/RESTRICTED/DENY/UNKNOWN 및 조건·공식 근거·계보·notice·version·checked date 기록; unknown fail closed. 공개 공식 라이선스/약관 열람·필요 최소 인용/메타데이터 기록만, 신규 데이터셋 다운로드·일괄 원문 수집·외부 전송/재배포·유료 API·외부 문의 미승인. WordNet/OEWN/CMUdict/IPA-dict/NGSL/TSL 및 사전·기관/ETS/Apple 권리 분리; 역사 기록 유지. 30개 기존 IDs 10 일반/10 다의·발음/10 전문·미해결, first100/나머지 포함, 동일 필드/합법 근거/판정/계측 계획 사전등록; 결과 평가·실제 변경 반영은 D/E 별도 착수, B2 완화 금지. L00은 feature/lexical-engine-adr028 최신 HEAD 및 ADR028_LEXICAL_ENGINE_TASK.md/PHASE_C_HANDOFF.md/QC 계약 확인, 허용된 lexical-engine 문서/메타데이터만 추가하고 총괄에 권리 판정·미확인·획득 승인 요청·pilot manifest 보고. C–E 비교 결과 전 채택 HOLD; F–H 미승인; actual expansion/IDs/integration/main merge/deploy 금지. ADR027 동결 31ef6c6563be2b7298d4454601081d5c1897c554, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 변경 없음. V3.4.1 운영, V3.5.0 HOLD 및 기타 기존 QA 판정 불변. 이번 총괄 기록은 docs/knowledge-management 문서만, 실행/CI 재실행 없음.

## ADR-023 Phase 4 — 부분 완료 및 종료 / ADR-017 QA HOLD
2026-12-03 KST | 00-2 총괄. Codex의 부분 검증 결과 접수 및 승인 범위 업무 종료. 독립 codex/adr023-phase4-persistence HEAD 5ba82800bb8bbda9eb72c0b0a9848392056cd0cc, 실행 2b166acf5b05c6ee58b23e420c350c39e32f6b43; 실행 이후 보고서·프로토콜·시험 명세 3개 문서만 변경 확인. CI47022686929 attempt2 completed FAILURE, 13 jobs 6 success/7 failure. 최초 Chromium remaining job143968146585 패키지 준비 90분 제한 취소, 재시도144088792456 동일 SHA: storage capability PASS (persist false), native quota NOT RUN, immediate process-kill source/fence FAIL, offline cold start PASS. 총괄 원본 로그143968146470/143968146578: 양 엔진 before-prepare/immediate SIGKILL raw/prev/legacy 세 키 없음, immediate IDB rescueMatches true, writable false, HOLD_SOURCE_CHANGED, settled PASS. 후보 offline Chromium pass, WebKit embedded two response SHA PASS subobservation, page/worker cache body null and server-stop composite FAIL, emulation internal error FAIL (logs143968146536/143968146561). Codex 보고: 양 엔진 구 V3.4.1 writer lock 해제 후 rev7→8 실제 commit, 신규 쓰기 활성화 금지; explicit prepared evidence 복구/중복 무효과/변조 거부 PASS, 별도 frozen active recovery rev4→5 PASS. 동결 Node91/beta11/blob46, FSRS4390 maxerror0/120k transitions, 각 100k recalls/102k commands, backup SHA256 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14은 담당 최종 보고 결과 인정(이번 총괄 원본 로그 전수 재집계 아님), 후보 active 성능 아님. WebKit StorageManager INCOMPLETE; actual QuotaExceededError/ENOSPC/OS eviction/exact in-flight kill/physical power/iPhone NOT RUN. 보존 artifact15679407886 log143968146241 외부 SHA f1cd98656ff02855e159c22272c760552c8a1607017bd94aee42151eaf2c184a 확인; #77/#78 ZIP4/4 및 Phase3 패키지3/3 로컬 재해시 Codex 보고 인정(총괄 바이너리 재다운로드/재해시 미실시). 초기 CI47022077837 및 모든 실패 보존. [최종 보고서](https://github.com/sowhatareyoudoing/vocab990/blob/5ba82800bb8bbda9eb72c0b0a9848392056cd0cc/workstreams/03-learning/PHASE4_PERSISTENCE_REPORT.md). 
결정: 독립 후보 및 feature/learn-fsrs a9220323501a593de093864a9eea274af6981679 동결, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 보존, V3.4.1 운영/V3.5.0 HOLD. 동일 시험 재실행·운영/QA 배포·실기기/실데이터 이관·Phase5 미승인. 후속 검토는 기존 오프라인 설치 포함 구 writer 퇴역 계약 및 원본 내구성, 안전한 복구, 실제 지원 환경의 WebKit 오프라인/저장 증거를 갖춘 별도 설계 승인 후. 잠금/표식/재시도만으로 퇴역 또는 내구성 보장 불가. 이번 종료는 해결 또는 출시 승인 아님.
---


## ADR-028 독립 pilot 검증 기준
2026-12-03 KST | 00-2 총괄 | 사용자 동의에 따라 ADR-028 독립 반자동 어휘 생산 엔진 pilot 승인; ADR-027 일시 보류. 적용/출시/확장 미승인.
기존 ADR027 exact execution18d1a1d0… CI47047047696 두 jobs SUCCESS, 548/548 담당 원본 로그 기록; 총괄 metadata/ledger/diff 확인(이번 로그 전수 재검증 없음). 보존, 원본 SHA256 및 기존 release rejection 유지. 신규 엔진 source/rights/ID/grade/provenance/JSON-CSV parity, deterministic replay/retry/duplicate/conflict/crash checkpoint/negative gate, existing500 import/synthetic4000 scale, 동일 QC 30개 비교 표본 및 효율 측정. 기존 데이터/실제 어휘 확장/권리 확인 없는 원천 데이터 import 금지; 신규 시험 NOT RUN. [상세](https://github.com/sowhatareyoudoing/vocab990/blob/0bab44aceb418c61e8b6cc1c37a7a5e27196b07a/workstreams/04-vocab/ADR028_LEXICAL_ENGINE_TASK.md).
---


## ADR-023 Phase3 최종 증거 및 Phase4 게이트
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase3 후속 업무 종료 인정, Phase4 독립 저장 안전성 개선 승인. 운영 통합/출시/main 병합/보호 설정 미승인.
47018850002 safety114/114 policy3+3+4; 47018839699 193/193; #7 47018695957 docs safety SKIPPED; 47018541726 원본3 SHA 일치 보고, 총괄 Ubuntu 로그 확인/Windows 로컬·ZIP 미재검증, artifact15676922900 만료2026-12-10 11:17:59 KST. 47013902770 browser952/952, tree 동일. [명세 및 잔여 gate](ADR023_PHASE4_PERSISTENCE_TASK.md).
---


## ADR-017 최종 복구 및 잔여 게이트
2026-12-03 KST | 00-2 총괄 | ADR-017 담당 업무 부분 검증 종료 승인 / QA HOLD / 운영 통합 미승인.
CI #78 47015851100 exact f56e1e97251b658800c21a60313dd3b9e8eef30f: Chromium143945023328 SUCCESS, WebKit143945023240 FAILURE, beta/browser SKIPPED. 실제 원본 로그 복원 양쪽 PASS, revision4/events2/count1 hash9fba7f107a5a452b6f1e95686ca31ce93dbde276d0af1a069b653eff45aa6e76, duplicate same, next revision5/events3/count2 hash0e504c453044ed50536eaeeb05b15f57b36672cc1895e4f7300df02e822547a3. #77 crash 및 WebKit offline 실패 보존; #78 cache minimal FAIL 및 literal sub-observation 구분. 상세 artifact metadata/만료 및 미검증 [판정 문서](ADR017_FINAL_COORDINATOR_DECISION.md). 총괄 로그/경로 조회만, 시험 재실행/아티팩트 다운로드/실기기 없음.
---


## ADR-023 Phase 3 원본 로그 확인
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase 3 독립 구현/검증 종료 인정, 아래 후속 범위만 승인. main 병합·운영/기존 QA 배포·보호 규칙 변경 미승인.
CI47011687153: 4 jobs SUCCESS, safety 13+57+2+8+16+18=114/114, policy3/3 별도. CI47012086834: historical79/79, candidate Node70/70, browser46/46(HTTPS16 포함), 195/195, fail/cancel/skip0. 이전 47011521725 FAILURE 보존. CI46905491913 native SUCCESS, browser raw JSON passed952 failed0 actual loopback HTTP exact source; Windows 결과 담당 보고. 총괄 재실행/Windows 로컬 로그 확인/실제 iPhone 미실시. #4 실제 보호 강제, 의도적 불량 원격 PR, 수동 동결 workflow 실행 여부 미확인. #5 Windows HTTPS 정책 차단 및 실제 iOS date picker 미검증. #3 완전 cold offline/PWA 및 실제 iPhone/CSP 통합 미검증. 후속 gate [상세](ADR023_PHASE3_COORDINATOR_TASK.md).
---


## ADR-026 최종 실제 CI 증거 및 ADR-027 게이트
2026-12-03 KST | 00-2 총괄 | ADR-026 부분 연구 종료 인정, ADR-027 독립 출시용 QC 재개 승인. 운영 통합/출시 미승인.
[CI 46930138499](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46930138499) exact b2cfb2597ab9cc70c85f66b9a57a98b8f689f85b, 전체 FAILURE. preserved-vocab-baseline SUCCESS; frozen-corpus 33/33 및 arithmetic20/20; candidate 21/21 및 합성 scale 6/6 SUCCESS. model setup FAIL: Python3.11.9 x64 unavailable Ubuntu26.04, wheel stage skipped, 실제 모델 NOT RUN. Node22.16.0 Linux x64 AMD EPYC7763, fresh process baseline/candidate elapsed ms 10k41/78, 100k222/452, 1M1606/3751, peak RSS KiB 58032/62300, 81292/100560, 199488/199748. 단일 측정, CPU time/반복/신경망 아님; 4000 pseudo lemmas all POS X, near comparisons0. 실제 언어/기출/일반 중복 탐지 성능 보장 아님. V8 결과 별도 보존. ADR027 exact baseline+신규 회귀, 원본/ID/권리/증거/필드/shortlist gate/JSON CSV/500 actual+4000 synthetic 성능, first100·500 disposition과 QC/human/release-ready 분리. [업무 명세](https://github.com/sowhatareyoudoing/vocab990/blob/41dcf7b4f93c5aa0891d23c12e8d788836a4564f/workstreams/04-vocab/ADR027_VOC04_RELEASE_QC_TASK.md). 총괄 로그 조회, 시험 재실행 아님.

---


## ADR-018 추가 감사 및 ADR-026 검증 조건 (2026-12-03 KST)
2026-12-03 KST | 00-2 총괄 | ADR-018 초기 독립 시제품/감사 인정, ADR-026 독립 NLP 개선 승인, 실제 기출 BLOCKED, RELEASE HOLD.
CI 46826790563 (17fe3480cd4b7412011046c996148a7618fbcba4) 원본 로그: 기존 232 TAP + 13 별도 PASS 및 corpus 33 TAP = 278 PASS. CI 46827332135 (20b624d675ecd4e6f0c2e2dcc6a525a219f965c4) SUCCESS. 최신 c37bec6 exact head 조회 실행 없음; 20/20 V8 추가 산술 감사 보고, 별도 Node/CI 미확인. 진단 38개 AI 작성, 평가 대표성 및 독립 인간 주석 없음. lemma19/28, POS13/28, sense correct7/wrong3/abstain6, norm6/10. 최종 holdout 분리 및 권리/고정 모델/합성 부하 검증 요구. [ADR-026](https://github.com/sowhatareyoudoing/vocab990/blob/37f4c3afdde991b1a366667efcbd3d59d84c6e6c/workstreams/04-vocab/ADR026_NLP_TASK.md). 총괄 조회·판정이며 시험 재실행 아님.

---


## ADR-025 최종 검증 — ui-4 (2026-12-03 KST)
2026-12-03 KST | 00-2 총괄 | ADR-025 승인 업무 종료 인정, 시각 개선 FAIL, QA HOLD. 실행 후보 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5, 최종 보고서/담당 HEAD 189675e758d074f4fd75bdd1025309262ea59f0b.
9/9 단계 수행(8 PASS, 시각 1 FAIL). 기존 740/740 승계(재실행 아님). Artifact 15622495011 외부 SHA256 c6a30f94225ec139cf92e163c86d8e8e2a980941c94b82b00568a55b029d81a7, 후보 ZIP 3eced315eadc4e47219f7e40a2c669b6fdcf70a0799a8064f357de6ebae49e5a; 담당 재검증 내부 ZIP 7/7·파일 50/50(54/54 과거 표기 정정). 총괄 바이너리 재검증 미실시. 외부 합성 백업/단일 쓰기 4/4 사용자 확인, 배포 사용자 보고. [HTTPS attempt 2](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912224/attempts/2) job 143613391876 원본 로그: 9/9 승인 실행 해시, PNG 4/4, alias 2/2 및 root 재검증 PASS; 서버 ui-4. 첫 attempt ui-3는 역사적 사전 결과. 기존 iPhone PWA ui-4 MATCH/activated, 기록·설정·재실행 5/5 사용자 확인. 전체 바이트/독립 이미지 분석·신규 설치·별도 학습 쓰기 NOT RUN. 상단 흐림 개선 FAIL. 46913912161 CANCELLED 및 46914088786 FAILURE(ADR-025 신규 워크플로 경로 제한) 보존, 기존 동결 기준 유지. 총괄 원본 로그·변경 경로 검토, 시험 재실행 없음. [최종 보고서](https://github.com/sowhatareyoudoing/vocab990/blob/189675e758d074f4fd75bdd1025309262ea59f0b/workstreams/integration/ADR025_FINAL_VALIDATION.md).

---


## ADR-017 — 종료 로그 재확인 및 잔여 게이트 (2026-12-03 KST)
담당: 00-2. [CI 46909308501](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501), 실행 a90099fb782b81f91c7d3d6c54c3a5131f41ccf0, 담당 보고서 SHA 3b4904e31478bc749759b6d444170a4520c388be. 전체 FAILURE; Beta SUCCESS, Chromium SUCCESS, WebKit FAILURE.
| 지표 (합성 기록의 실제 엔진 실행) | Chromium 141 | WebKit 26 |
|---|---|---|
| 기능 그룹 | 19/19 | 19/19 |
| 정합성/부하 | PASS/PASS | PASS/PASS |
| 회상/명령/기억/세션 | 100000/102000/4000/1000 | 동일 |
| 백업 바이트 | 45140335 | 45140335 |
| 저장 median / p95 ms | 2.3 / 13.6 | 3 / 4 |
| cold replay ms | 2241.7 | 2244 |
| 복원 ms | 51312.6 | 20150 |
| StorageManager | COMPLETE, persisted=false, persist=false | INCOMPLETE, 세 API UNSUPPORTED |
원본·복원 해시 두 엔진 동일: 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14. strict durability 요청/기록은 물리 전원 장애 보장 아님. quota는 injected abort only, powerLoss NOT RUN. 동일 호스트 성능 수치는 iPhone 성능 추정 또는 브라우저 일반 성능 비교 근거 아님. 실제 quota, OS eviction, 프로세스 강제 종료, 완전 오프라인 shell 재실행, 실제 iPhone 및 운영 이관 잔여. 기존 CI 실패 및 게이트 보존; 상세 후속 판정 [DECISION_LOG](DECISION_LOG.md). 이번 총괄 작업은 원본 로그 조회이며 시험 재실행 아님.

---


## 2026-12-03 KST — 00-2 최신 검증 증거 색인 (문서 전용)
작성·갱신: 2026-12-03 KST | 담당: 00-2 개발 총괄 | 승인 상태: 사용자 지침 23–27에 따른 문서 관리 구현, 운영 통합·main 병합 미승인.

| 대상 / 실행 SHA | 결과·검증 범위 | 증거 |
|---|---|---|
| V3.4.1 출시 | 기존 193/193, 운영 해시 5/5, alias 2/2, 사용자 핵심 smoke | [PR CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46686182801), [운영](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46689614537) |
| ui-3 a298f336196328dc30a14e0ac9ff28c3ab5c07b4 | 자동화 590/590, QA 9/9, iPhone 핵심 12/12 사용자 확인 | [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46828993021); 전체 저장 바이트/정밀 접근성/독립 Safari 학습 미확인 |
| ui-4 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5 | 동결 590+신규 150=740/740; 실제 iPhone NOT RUN | [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46910342097) |
| ADR-025 be1c4a592e05132c2b190b40502eeaa8773184df | 실제 HTTPS ui-3 9/9, PNG 4/4, alias 2/2; ui-4 NOT VERIFIED | [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912224) PREDEPLOY ONLY |
| ADR-024 추가 be1c4a5 | CANCELLED; baseline FAIL: 신규 ADR-025 워크플로 경로 미승인; 7 jobs 취소 | [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912161); [최신 530c96f CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46914088786) 조회 시 진행 중 |
| ADR-017 a90099fb782b81f91c7d3d6c54c3a5131f41ccf0 | Node 91/91 보고; Chromium/WebKit 각 19/19, 100000 합성 회상, 102000 명령, 4000 memory, 1000 session. 정합성 PASS; Chromium 계측 COMPLETE, WebKit UNSUPPORTED → CI FAIL | [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501); 원본/복원 SHA256 양쪽 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14; 45140335 bytes |
| ADR-019 Codex 8e54befcf8bc2825ad790e768a77fee122a9d12c | 실제 loopback HTTP Chromium/WebKit 952/952, native job 성공; 실제 iPhone 미검증 | [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46905491913), [PR #3](https://github.com/sowhatareyoudoing/vocab990/pull/3) |
| ADR-021 | 합성 영상 166/166; 실제 승인 원본 Chromium 2/4, 4K/FHD 각 1건 ended 제한 실패 | [합성 CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46844455274), 담당 보고 |
| Catalog 500 / VOC-03 | 기존 118/118 및 278/278 보고; 언어 품질/실제 기출 분석의 증명 아님 | [PROJECT_STATUS](PROJECT_STATUS.md) |

ui-4 Artifact 15622495011, 외부 SHA256 c6a30f94225ec139cf92e163c86d8e8e2a980941c94b82b00568a55b029d81a7, 내부 후보 ZIP 3eced315eadc4e47219f7e40a2c669b6fdcf70a0799a8064f357de6ebae49e5a. 담당자 재검증 근거 [ADR-025](https://github.com/sowhatareyoudoing/vocab990/blob/530c96f0553e5dc3bd1b09e8785ee0ac014acf38/workstreams/integration/ADR025_QA_PREFLIGHT.md); 이번 총괄 문서 작업에서 바이너리 재다운로드/재시험하지 않음.
실제 iPhone, 물리적 전원 차단, 실제 quota/OS eviction 및 운영 기록 이관은 해당 독립 시험 결과로 대체 불가. 미실시·미지원·실패·취소를 성공으로 집계하지 않는다. 시험 SHA, 보고서 SHA, 원본 로그 및 대상 환경을 구분한다. 기존 기준과 역사적 기록 유지.

---


문서 기준: 2026-12-02 (KST) · 운영 V3.4.1 · 출시 커밋 e19e4a8e3b5300d8e8853c403e32cb64c379b3dc

아래 체크박스는 일반 실행용이며 모두 통과했다는 의미가 아니다. 최신 실제 결과는 ADR-011 기록을 우선한다. 과거 기준 및 실패 증거 보존. 실제 백업 공개 금지.

## ADR-011 최종 출시 시험 결과 (2026-12-02)
| 구분 | 결과 | 증거 |
|---|---|---|
| 역사적 79 + 후보 114 | PASS 193/193 | PR CI 46686182801, 실패/취소/skip 0 |
| QA 응답 | PASS 5/5 | 46680278670 |
| QA iPhone PWA 업데이트/최초 및 재실행/기록/북마크/목표/시험일/세션 | PASS | 사용자 확인/일부 화면 및 합성 백업 |
| QA 물리 offline 학습/재실행/재연결/백그라운드 복귀 | PASS | 사용자 확인 |
| QA UI-001/002 | PASS | 사용자 화면, 복원 취소 안내 |
| QA Safari 독립 신규 실행 | PASS | 기존 기록 없음, 보존 N/A |
| 운영 외부 백업 및 종료 | 사용자 확인 | 개인 원본 미수집 |
| 후보/가상 병합/실제 병합 파일 비교 | PASS diff 0 | PR #2 |
| 운영 Pages | PASS | 46689394409 |
| 운영 SHA256 및 alias | PASS 5/5 + 2/2 | 46689614537 |
| 운영 PWA V3.4.1 실행/기록/북마크/목표/시험일/재실행 | PASS(사용자 확인) | 사용자 완료 보고 |
| 운영 중단 세션 별도 확인/운영 Safari/개인 JSON 전량 비교 | NOT RUN 또는 별도 증거 없음 | 과장 금지 |
기기 이전 보고 iPhone 14 Pro Max/iOS27.0.1, 이번 OS 재확인 없음. BUG-PWA-001 P0 OPEN, 원인 미확인, 정확한 릴리스에만 차단 해제. 일반 체크리스트의 미수행 항목은 PASS로 전환하지 않는다. 상세 PROJECT_STATUS ADR-011.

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

## ADR-003 — QA-02 원인 진단 및 자동화 검증 (2026-12-01)
main 승인 c3d8af78edc381c9e6b880bc8fbfe83c9658613e 동기화(84b43ef6, 관리 문서 3개 변경만). 구현 및 검증 기준 16d3f808148d1397a81e193229fed980250a5e99, 릴리스 v3.4.0-data-safety-5. Draft PR #1 검토 전용. main V3.3.9, 실제 배포 없음, P0/정식 전환 승인 대기.
- 46613890624(127973a): 재조회 FAIL(Chromium 버튼 20초 timeout), WebKit PASS. 46615973737(84b43ef): Chromium t≈51~20055ms 동안 visible, ready=true,busy=false,study=false,intro=-1,blocked=false, active activated/installing installing/waiting null, localWaiting null, notice/button null. CSS 숨김 아님. 46616673357(9d4fe5f): resolved waiting=false, worker phase fetching, origin에 새 index/module/manifest GET 도달, 마지막 icon GET 미도달. WebKit 4자산 도달 및 정상 waiting/UI. 네트워크 내부 정체의 세부 원인은 미확정. 이전 waitForFunction(async ...)는 Promise truthiness 때문에 실제 waiting=false에도 반환될 수 있음; 실제 evaluate 결과를 20초 한도에서 반복 검증하도록 수정(조건 완화 없음).
- d3bffea / CI 46617129594 전체 SUCCESS: 병렬 fetch 대신 순차 요청+본문 arrayBuffer 완독+새 Response. Chromium 4개 파일 도달, worker complete, 실제 waiting installed 및 표시 DOM(t≈305ms), WebKit PASS. CSS 수정/timeout 증가/강제 활성화 없음. 이후 16d3f80에서 고정 SHA-256 4자산/동일 릴리스 복구, root canonical URL, 12초 총 network abort(실패 처리, 성공으로 간주 안 함), wrong-release module 거부, 학습 중 적용 요청 차단, 이관/worker 전환 동의 분리, 활성화 전 자산·client 재검사. 동시 legacy SW lock 미참여/새 client 경쟁 구간 및 저장소 전체 삭제 한계 유지.
- CI [46618156421](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46618156421) 직접 job/log 확인: baseline SUCCESS, browser SUCCESS, 전체 SUCCESS. 문법, committed npm ci, Playwright install PASS. V3.3.9 Node 13/13(역사적 정상 8+결함 재현 5), 후보 Node 37/37(안전성 33+catalog/hash 4), 기존 browser 2/2, 신규 browser 8/8, 격리 HTTPS PWA 4/4(각 엔진 전체 transition/recovery 및 실제 legacy writer 시험 2개씩), fail/cancel/skip 0. Chromium/ WebKit 실제 waiting, DOM visible, 동의 취소 및 학습 중 hidden→pause 표시, 다른 페이지 활성화 차단, 승인 후 전환, origin socket outage·오프라인 학습·재실행, 필수 각 파일 삭제 및 정확한 온라인 복구, 캐시 전체 삭제 복구, 잘못된 bytes 및 missing+outage 503 복구 UI, 실패 worker rejected, 혼합 module 차단 전 v2 미생성, 실제 V3.3.9 탭 저장 후 v2 raw 보존/재시작 시 block 검증. Foreground bringToFront 호출/visible 및 UI 확인, 두 headless 엔진에서 실제 background visibility=visible로 기록되어 hidden→visible 전이와 물리적 비행기 모드는 NOT RUN(실기기 필수). 테스트 환경은 self-signed 격리 HTTPS, 운영 아님. 실패 trace 보존 설정 추가, 이 성공 run은 실패 trace 없음.
- 앱 버전 정책: Schema 2/dataset legacy24-v1 동일 및 전체 필드 검증 필수. 안정 3.4.x 중 현재 writer patch 이하만 읽기/복원; 미래 patch·다른 minor·prerelease·malformed·schema/dataset 불일치/unknown field 거부. 3.4.1 가상 writer에서 3.4.0 state/backup 읽기, open raw byte 불변, commit 현재 writer stamp/revision 증가/prev 원본, 구 writer의 미래 버전 거부 PASS. 실제 앱 3.4.0 유지.
- CI build-only artifact 15470004496(vocab990-iphone-qa-packages-HOLD, run 46618156421) 실제 생성/업로드 성공. V3.3.9 4개 정적 파일 ZIP 및 후보 5개 정적 파일 ZIP, SHA256-MANIFEST.json(두 Git SHA/파일·ZIP hashes); git show 및 zip 재추출 hash 검증. 정확한 시험 SHA의 artifact만 총괄 승인 이후 사용. 보존 7일(만료 시 동일 SHA 재생성). 시험 origin/Cloudflare 계정 연결/비용/실제 업로드 없음. [IPHONE_QA_PLAN.md](IPHONE_QA_PLAN.md) 참조. 최종 문서-only SHA의 CI 결과는 PR 및 후속 보고 확인.
- main index blob 28ef42c24a0cc85c1dcbdb11273db29b9e906684, SW 661ceb351d8b0fe7f55adc9536ea41a720b9035c 동일. 후보 CSS/주요 opening 애니메이션 코드 버전 표기 외 동일 확인. 실사용 데이터 없음. FSRS/IndexedDB/4,000개 확장/대규모 ARCH 변경 없음. 실제 iPhone, 물리 offline/저장 quota/Cloudflare 전환 NOT RUN. P0 최종 완료·배포 금지.
