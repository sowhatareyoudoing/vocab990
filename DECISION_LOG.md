# DECISION_LOG — 의사결정 색인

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


## ADR-028 신규 승인 — 어휘 생산 체계 전환 비교 검증
2026-12-03 KST | 00-2 총괄 | 사용자 동의에 따라 ADR-028 독립 반자동 어휘 생산 엔진 pilot 승인; ADR-027 일시 보류. 적용/출시/확장 미승인.
기존 대화 기반 반복 검수 비용/문맥 부담 개선 목적; 원천/AI 검수/자동화/출시 게이트 분리. VOCAB 990 LEXICON 신규 ChatGPT 프로젝트(사용자 개설), 동일 repo, L00 초기 단일 담당. ADR027 v0.5.21 31ef6c6563be2b7298d4454601081d5c1897c554 정책상 동결(사용자 중단 전달 예정, GitHub branch protection 변경 없음). 독립 feature/lexical-engine-adr028 기준 31ef6c6563be2b7298d4454601081d5c1897c554, 승인 명세 0bab44aceb418c61e8b6cc1c37a7a5e27196b07a. 30개 기존 후보 pilot(10/10/10 실무 표본, 비대표), deterministic pipeline/rights registry/append-only evidence/delta/공통 validator/재개 checkpoint, 기존/신규 품질·효율 비교; 데이터/시험/권리/ID/출시 게이트 보존. 별도 유료 API·실제 확장·ID·운영·main·배포 미승인. 채택과 ADR027 재개는 결과 총괄 검토 후 별도 결정. [공식 명세](https://github.com/sowhatareyoudoing/vocab990/blob/0bab44aceb418c61e8b6cc1c37a7a5e27196b07a/workstreams/04-vocab/ADR028_LEXICAL_ENGINE_TASK.md).
---


## ADR-023 Phase3 후속 종료 / Phase4 승인
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase3 후속 업무 종료 인정, Phase4 독립 저장 안전성 개선 승인. 운영 통합/출시/main 병합/보호 설정 미승인.
A #4 최종 3dab4b19… 수동 SHA/advisory 채택 방향 인정, Draft/main HOLD, 외부 독립 검증 보류. B #5 및 build-only 패키지 검증 인정, 실기기/HTTPS 배포 보류, 06-2 증거/계획 검토. C #3 feature/visual-05 병합 및 후속 CI 성공 인정, 05 보고만. Phase4 codex/adr023-phase4-persistence from a9220323501a593de093864a9eea274af6981679, 독립 초기 이관 crash/오프라인/계측 안전성 개선 승인, 기존 03 동결. [승인 명세](ADR023_PHASE4_PERSISTENCE_TASK.md).
---


## ADR-017 최종 종료 승인
2026-12-03 KST | 00-2 총괄 | ADR-017 담당 업무 부분 검증 종료 승인 / QA HOLD / 운영 통합 미승인.
담당 a9220323501a593de093864a9eea274af6981679 종료 인정. #78 명시적 별도 프로필 복원 양쪽 PASS, 초기 source/fence crash 양쪽 FAIL 및 WebKit cold offline FAIL/telemetry INCOMPLETE 유지. 전체 CI FAILURE 보존. 현재 담당 코드 동결 및 반복 시험 중단. Phase4 후속 설계/검증은 별도 승인 전 미실행. 상세 [ADR017_FINAL_COORDINATOR_DECISION](ADR017_FINAL_COORDINATOR_DECISION.md).
---


## ADR-023 Phase 3 종료 및 후속 적용 판정
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase 3 독립 구현/검증 종료 인정, 아래 후속 범위만 승인. main 병합·운영/기존 QA 배포·보호 규칙 변경 미승인.
A(#4) 공통 체계 방향 채택/보완 승인, main 병합 및 branch protection HOLD. 신규 지식관리 문서 연계, 기준 검사/신뢰 경계·동결 수동 CI 검증, 외부 강제 정책 미확정. B(#5) 독립 iPhone QA 후보 채택, 별도 QA 브랜치 build-only 패키지 및 계획 승인, 기존 ui-4/운영 변경·실제 배포/기기 시험 미승인. C(#3) exact head/base 및 2파일/CI 조건부 feature/visual-05 한정 PR 병합 승인, Codex 담당; 병합 후 CI 및 동일성 보고. 실제 병합 미실시. Phase4/5 미승인. [상세 후속 업무](ADR023_PHASE3_COORDINATOR_TASK.md).
---


## ADR-027 — 출시용 어휘 품질 검수 재개
2026-12-03 KST | 00-2 총괄 | ADR-026 부분 연구 종료 인정, ADR-027 독립 출시용 QC 재개 승인. 운영 통합/출시 미승인.
ADR026 b2cfb2597ab9cc70c85f66b9a57a98b8f689f85b 동결, [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46930138499) FAILURE: baseline/frozen/candidate SUCCESS, model preflight Python3.11.9 x64 unavailable Ubuntu26.04, stage skipped. 모델 비교/실제 기출 BLOCKED, 모델 채택 NONE. 연구 결과는 보존, 실제 기출 권리 확보를 출시 선행 조건으로 두지 않는다. 신규 독립 feature/vocab-release-adr027 from b7b266e6634a05e4bd9de6f739b3dbd238ee5793, v0.5.8 재개 및 목표 VOC-04 v0.6.0-alpha.1. ADR014 품질/출시 기준 유지, first100 전수 QC 후 기존500까지 중간 승인 없이 진행. 기존 원본/ID/검수 기록 보존, AI QC와 독립 인간 검수 및 출시 적격 구분. 후보 수 강제 금지. 실제 Catalog1000/2000/4000은 단계별 별도 승인. 권리/상표 검토와 출처 지표 분리, 독자 작성 콘텐츠, 실제 기출 빈도 null 유지. [업무 명세](https://github.com/sowhatareyoudoing/vocab990/blob/41dcf7b4f93c5aa0891d23c12e8d788836a4564f/workstreams/04-vocab/ADR027_VOC04_RELEASE_QC_TASK.md). 기존 브랜치/main/운영 유지.

---


## ADR-026 — 오프라인 NLP 고도화 승인
2026-12-03 KST | 00-2 총괄 | ADR-018 초기 독립 시제품/감사 인정, ADR-026 독립 NLP 개선 승인, 실제 기출 BLOCKED, RELEASE HOLD.
기준 c37bec684ac4c46fafe459817a1cd9f56b31a828, 목표 VOC-03 v0.2.0-alpha.1, feature/vocab-corpus-nlp-adr026. 기존 corpus/어휘 브랜치 동결. 원본 CI 278/278 인정, 추가 V8 20/20 별도, 최신 Node/CI 미확인. 38개 AI 진단 오류 확인. spaCy/Stanza CPU 비교 및 모델별 권리·버전 고정, 별도 sense/abstain, 고정 진단/새 holdout, 합성 4000표제어 및 10k/100k/1M tokens 규모 검증 승인. 운영 NLP 의존성 채택 아님. 실제 기출 처리·외부 문의 발송·구매/계약 미승인. ADR014 동결 유지, 단계 보고 후 재개 판단(기출 확보 필수 전제 아님). 상세 [ADR-026 업무 명세](https://github.com/sowhatareyoudoing/vocab990/blob/37f4c3afdde991b1a366667efcbd3d59d84c6e6c/workstreams/04-vocab/ADR026_NLP_TASK.md). TOEIC 전용 App Store 목표 및 정확성 유지, main/운영 미변경.

---


## ADR-025 종료 — 총괄 후속 결정
2026-12-03 KST | 00-2 총괄 | ADR-025 승인 업무 종료 인정, 시각 개선 FAIL, QA HOLD. 실행 후보 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5, 최종 보고서/담당 HEAD 189675e758d074f4fd75bdd1025309262ea59f0b.
승인 업무의 종료와 기존 실기기 업데이트·보존 증거 인정. BUG-UI-003 해결/출시 예외는 승인하지 않음. 기존 설치에서 black-translucent 제거 단독으로 개선하지 못했으므로 동일 접근 반복 및 근거 없는 CSS 수정은 중단. WebKit 자체 결함, 설치 시점 설정의 영향 및 신규 설치 결과는 미확정. PWA와 향후 App Store iOS 패키지의 결함 양상이 동일하다고 가정하지 않으며, 네이티브 전환이 해결을 보장하지 않음.
총괄 결정: 해당 시각 결함의 추가 실행 변경 및 QA 재배포 동결; 06-2에는 필요 시 기존 증거와 공식 WebKit 자료 기반 읽기 전용 원인/신규 설치 시험 설계 검토만 허용(기기 조작, 신규 설치 시험, 코드 변경, 신규 배포 미승인). 별도 격리 환경에서 신규 설치와 기존 설치 차이를 검증하는 계획을 마련하되 실제 시험은 별도 승인. 현재 사용자 추가 작업 없음. 독립 FSRS·어휘·시각 자료 및 현재 승인된 Codex 범위는 이 결함으로 전면 중단하지 않음; Codex 로컬 재개는 사용자 명시 후. 향후 iOS 패키징 기술 검증에서 상태표시줄/안전 영역/접근성/저장 호환을 검토하도록 로드맵에 반영할 사항이며 현재 구현 승인 아님. V3.5.0 PWA 출시 HOLD 유지. P0/기타 결함 별도 게이트.
CI 경로 관리: 46913912161 CANCELLED 및 46914088786 FAILURE 보존. ADR-024 기존 allowlist 완화 금지. 향후 독립 QA 도구는 후보 브랜치와 별도 QA 브랜치에서 정확한 후보 SHA를 검증하도록 분리하는 원칙 채택, ADR-023 공통 CI 실제 변경은 해당 담당 별도 승인. [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/189675e758d074f4fd75bdd1025309262ea59f0b/workstreams/integration/ADR025_FINAL_VALIDATION.md), [HTTPS](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912224/attempts/2).

---


## ADR-017 — 총괄 후속 판정 (2026-12-03 KST)
담당: 00-2 개발 총괄. 보고서 3b4904e31478bc749759b6d444170a4520c388be / 실행 a90099fb782b81f91c7d3d6c54c3a5131f41ccf0. [CI 46909308501](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501) 최종 FAILURE. Beta/Chromium SUCCESS, WebKit FAILURE. 양 엔진 원본 로그에서 19/19, 100000회 회상, 102000명령, 4000 기억 상태, 1000 세션, 12000 카드, 동일 백업 해시 확인. 정합성과 부하 PASS 인정; WebKit StorageManager estimate/persisted/persist UNSUPPORTED, 계측 INCOMPLETE 유지. 전체 QA HOLD 및 기존 실패 판정 보존.
후속 업무: 기존 승인 범위 내 독립 QA를 계속한다. 03은 종료 결과를 담당 보고서에 반영하고, 실제 지원 환경에서 계측 가능성 및 안전한 대체 관측 방법을 검토한다. 미지원 값은 UNKNOWN/UNSUPPORTED로 유지하며 0 또는 PASS로 대체 금지. 독립 합성 데이터에서 실제 quota 및 프로세스 강제 종료, 완전 오프라인 재실행을 검증 가능한 범위에서 수행하고 OS eviction 등 재현 불가 항목은 NOT RUN 사유·대체 증거 기록. 강제 종료와 물리 전원 차단 구분. 이미 성공한 exact candidate 대규모 시험은 단순 보고서 변경/계측 조사만으로 반복 요구하지 않음. 저장/복원·FSRS·체크포인트 실행 계약 변경 시 영향 회귀 및 필요 부하 재검증. 체크포인트 최적화는 현행 replay 검증 보존, 측정 근거 및 안전성 검토 우선; 기존 기준 변경/계측 gate 예외는 별도 총괄 결정. 실제 iPhone, 운영 이관, 통합, main 병합/배포 및 Codex Phase 3 중복 작업 미승인. V3.5.0 HOLD. 사용자 기기 작업 요청 없음.

---


## KM-002 — 제품 목표 재정렬 (관리 기록 ID, 신규 ADR 아님)
2026-12-03 KST | 00-2 개발 총괄 | 사용자 명시 방향 승인, 세부 기술 설계 제안·구현/비용/병합/배포 미승인.
사용자 요청으로 TOEIC 전문 App Store 출시 우선으로 변경. 기존 UR-11 및 장기 제품 로드맵의 수능·TOEFL은 현재 범위에서 제외하고 과거 계획 보존. 개발 집중·중복 작업 감소 목적; 정확도·데이터 안전 기준 완화 금지. Apple/Google/Kakao 계정은 핵심 학습 안정화 이후 출시 준비에서 구현하되 심사/인증/개인정보 제약은 설계 시 미리 검토한다. 즉시 전면 네이티브 재작성 또는 단순 원격 웹사이트 포장 확정하지 않음. 기존 코드 활용 iOS 패키징(예: Capacitor/네이티브 브리지)과 Swift 기반 구현의 저장 호환·오프라인·성능·접근성·심사 위험을 소규모 시제품으로 비교 후 선택. 관리형 인증/DB와 최소 자체 백엔드를 비용·권한·공급자 지원·삭제/복구 관점에서 비교, 확정 공급자 없음. 선택적 게스트·동기화는 총괄 제안, 실제 데이터 전송/서비스 계약 별도 승인. 승인된 현재 ADR 작업 및 V3.5.0 HOLD 유지. [ROADMAP](ROADMAP.md) 참조.

---


작성·갱신: 2026-12-03 KST | 담당: 00-2 개발 총괄 | 승인 상태: 사용자 지침 23–27에 따른 문서 관리 구현, 운영 통합·main 병합 미승인.

원본 ADR·정확한 승인 범위 우선. 이 색인은 승인 기록을 대체하거나 신규 구현 권한을 부여하지 않는다. 초기 구축으로 모든 과거 ADR 원문을 전수 감사하지 않았다.

| 결정 | 승인/상태 | 선택 이유 및 대안/한계 | 근거 |
|---|---|---|---|
| ADR-001~008 | 역사적 승인·시험 이력 | 영구 ID, 안전 저장, 복원, SW·부팅 방어 우선. 원인 미확정인 검은 화면은 해결로 처리 금지 | [PROJECT_STATUS](PROJECT_STATUS.md), [DATA_SAFETY_SPEC](DATA_SAFETY_SPEC.md) |
| ADR-011 | V3.4.1 출시, 해당 릴리스 한정 예외 | 방어 개선과 사용자 핵심 smoke 확인; P0 근본 원인 미확정. V3.5.0 자동 승계 금지 | [승인 원문](https://github.com/sowhatareyoudoing/vocab990/blob/228bf8247e0038dfb2e03255b95bef2d3a30063c/ADR011_RELEASE_APPROVAL.md) |
| ADR-012 | 신규 UI·모션·ENGRAM XV 통합 승인 | 기존 기능·기록 보존; 모의 데이터 이식 금지 | 00-2 인수인계, integration/v3.5.0-ui |
| ADR-014 | 어휘 언어 품질 검수 승인 | 근거·의미 품질 우선, AI 검수와 인간 검수 구분; 단어 수를 위해 기준 완화 금지 | [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/b7b266e6634a05e4bd9de6f739b3dbd238ee5793/workstreams/04-vocab/QC_DIRECT_FOLLOWUP_V057_REPORT.md) |
| ADR-017 | 독립 FSRS-6 저장 연구·검증 승인; HOLD | FSRS-7은 비교용, FSRS-6 기준 유지. 정합성/계측 분리, 미지원 계측을 PASS로 처리 금지 | [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/3b4904e31478bc749759b6d444170a4520c388be/workstreams/03-learning/ADR017_COORDINATOR_REPORT.md), [최종 CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501) |
| ADR-018 | VOC-03 독립 코퍼스 연구 승인 | 실제 자료 권리 확인 전 원문 취득·처리·공개 금지; 합성 분석은 실제 빈도가 아님 | [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/20b624d675ecd4e6f0c2e2dcc6a525a219f965c4/workstreams/04-vocab/corpus/VOC03_REPORT.md) |
| ADR-019 | 시각 자료 독립 QA 승인 | 의미 연결·정답 보호·캐시 검증; WebKit Blob 실패 보존, 데이터 URL 수정 후보는 Draft | [실패 CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46833232956), [PR #3](https://github.com/sowhatareyoudoing/vocab990/pull/3) |
| ADR-021 | 오프닝 독립 안정화 승인 | 원본 동결·5초 제한·fallback 유지, 실제 원본 2/4 PASS로 통합 보류 | [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/25a2b4065b971e2e2d2e06c40fcf98bc10d9d7e7/workstreams/02-opening/ADR021_FINAL_REPORT.md) |
| ADR-022 | ui-3 핵심 기능 사용자 12/12 인정 | 기존 PWA 흐림은 잔여 결함; 실제 전체 바이트 및 접근성 정밀 시험 미실시 | [기록](https://github.com/sowhatareyoudoing/vocab990/blob/b85418e32172a0b89cf743c54364900df164175e/ADR022_TRIAGE_INTERIM.md) |
| ADR-023 | Codex Phase 3 승인, 로컬 일시 중지 | 공통 개발 체계·날짜·삽화 분리, AGENTS는 강제 권한 제한 아님, Windows 보안 정책 우회 금지 | 00-2 인수인계; codex/* HEAD는 PROJECT_STATUS |
| ADR-024 | ui-4 최소 독립 후보 자동화 성공 | black-translucent 메타 제거만으로 가설 검증; CSS 임시 수정/반복 배포 배제 | [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/21bcd6c08556412c135d54ccfaaa4f45b1f2ee93/workstreams/integration/ADR024_FINAL_VALIDATION.md) |
| ADR-025 | 기존 QA origin 단일 배포·최소 기기 시험 승인; 미배포 | 기존 12개 시험 반복 불필요; 서버 선검증 및 백업·단일 쓰기 선행 | [사전 검증](https://github.com/sowhatareyoudoing/vocab990/blob/530c96f0553e5dc3bd1b09e8785ee0ac014acf38/workstreams/integration/ADR025_QA_PREFLIGHT.md), [HTTPS CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912224) |
| KM-001 (관리 기록 ID; 신규 ADR 아님) | 사용자 추가 지침 23–27 승인 | 채팅 길이·모델 전환에 의존하지 않도록 기존 4종 보존·4종 신규·AGENTS 위임. 독립 문서 브랜치 선택은 총괄 구현 결정, main 병합 미승인 | [MASTER_HANDOVER](MASTER_HANDOVER.md) |

## 변경 이력 기록 형식
결정 ID / 날짜 / 담당 / 상태(사용자 승인·총괄 승인·AI 제안·보류·폐기·대체) / 요구 / 근거 및 원본 링크 / 선택안·검토 대안 / 선택 및 폐기 사유 / 승인 범위·금지 / 영향·검증 조건 / 대체 대상 결정 ID. 과거 기록을 삭제하지 않는다. 확인 불가한 사유는 UNKNOWN. 번호 누락은 미존재를 뜻하지 않는다.
