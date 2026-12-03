# KNOWN_ISSUES — 결함 및 위험 추적

## ADR-028 Phase B 종료 승인 / Phase C L00 인계
2026-12-03 KST | 00-2 총괄. lexical-engine v0.1.0-alpha.1 제한적 독립 기술 시제품 COMPLETE/PASS 승인 (태그/정식 릴리스 아님). feature/lexical-engine-adr028 문서 체크포인트 3591c63ffc8b9ec2eec711c8ee0586ca64d352fe, 검증 실행 53bc4b47ff9e341a1119774e1cce70a450bc505b. CI47075645572 completed SUCCESS, 4/4 jobs (baseline144146053518, sidecar144146054022, scale144146054060, frozen144146054177); 이전 총괄 원본 로그 검토와 이번 메타데이터/보고서/변경 내역 확인으로 인정. 실행 이후 문서 3개만 변경: PHASE_B_FINAL_REPORT.md, PHASE_C_HANDOFF.md, ADR027_REGRESSION_REPORT.md (workstreams/04-vocab/lexical-engine/). ADR027 548/548=245+303, B1~B7-1 133/133, migration negatives23/23+controls2/2, separate release rejection23/23, scale4/4 (8 runs, embedded 112 negative assertions/24 simulated recovery, not additive). 첫 CI47075532854 FAILURE(래퍼 진단 기대치), 이전 실패 모두 보존. Phase A 고정 마이그레이션 기술 완료/권리 잔여 PARTIAL. 500/616/25, genesis1147 events SHA256 5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a, original state 2efe56d1becaa7ff12840ef8f402868cdb3e495abef304ad7fa0108615e1596c. B2 합성 제안 가능 6/616, 610 HOLD_NO_B2_EVIDENCE (역사 근거 부재 의미 아님); 모두 HOLD, 신규 ID/AI QC pass/human/release-ready 0, 실제 시험 빈도/순위/coverage null. 4000 fixture-only PASS, 실제 전체 엔진 NOT RUN; max RSS1265300 KiB, core942532 KiB; memory/IO optimization deferred. B7-1 Linux local temp only: multi-field SIGKILL4/4, forced race2/2, trusted tail1/1, atomic bundle SIGKILL5/5, incomplete/repro2/2. Legacy B6 non-atomic retained. Anchor authentication/storage/update, host/power-loss/distributed FS, scale real SIGKILL, general secret detection NOT RUN. Node22.16.0 test runtime, forced Node24 action observed compatibility, native action upgrade separate approval. External retrieval/probe3 NOT RUN; linguistic/human QC and rights not certified.
**결정/담당:** L01 Phase B 업무 종료; 추가 코드/시험 반복/의존성 변경 중단, 기술 지원은 별도 승인. L00 Phase C 공식 원천별/버전별 이용 권리 등록 및 30개 기존 표제어 비교시험 사전등록 준비 승인. Acquisition/internal use/derivative/distribution 별도 ALLOW/RESTRICTED/DENY/UNKNOWN 및 조건·공식 근거·계보·notice·version·checked date 기록; unknown fail closed. 공개 공식 라이선스/약관 열람·필요 최소 인용/메타데이터 기록만, 신규 데이터셋 다운로드·일괄 원문 수집·외부 전송/재배포·유료 API·외부 문의 미승인. WordNet/OEWN/CMUdict/IPA-dict/NGSL/TSL 및 사전·기관/ETS/Apple 권리 분리; 역사 기록 유지. 30개 기존 IDs 10 일반/10 다의·발음/10 전문·미해결, first100/나머지 포함, 동일 필드/합법 근거/판정/계측 계획 사전등록; 결과 평가·실제 변경 반영은 D/E 별도 착수, B2 완화 금지. L00은 feature/lexical-engine-adr028 최신 HEAD 및 ADR028_LEXICAL_ENGINE_TASK.md/PHASE_C_HANDOFF.md/QC 계약 확인, 허용된 lexical-engine 문서/메타데이터만 추가하고 총괄에 권리 판정·미확인·획득 승인 요청·pilot manifest 보고. C–E 비교 결과 전 채택 HOLD; F–H 미승인; actual expansion/IDs/integration/main merge/deploy 금지. ADR027 동결 31ef6c6563be2b7298d4454601081d5c1897c554, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 변경 없음. V3.4.1 운영, V3.5.0 HOLD 및 기타 기존 QA 판정 불변. 이번 총괄 기록은 docs/knowledge-management 문서만, 실행/CI 재실행 없음.

## ADR-023 Phase 4 — 부분 완료 및 종료 / ADR-017 QA HOLD
2026-12-03 KST | 00-2 총괄. Codex의 부분 검증 결과 접수 및 승인 범위 업무 종료. 독립 codex/adr023-phase4-persistence HEAD 5ba82800bb8bbda9eb72c0b0a9848392056cd0cc, 실행 2b166acf5b05c6ee58b23e420c350c39e32f6b43; 실행 이후 보고서·프로토콜·시험 명세 3개 문서만 변경 확인. CI47022686929 attempt2 completed FAILURE, 13 jobs 6 success/7 failure. 최초 Chromium remaining job143968146585 패키지 준비 90분 제한 취소, 재시도144088792456 동일 SHA: storage capability PASS (persist false), native quota NOT RUN, immediate process-kill source/fence FAIL, offline cold start PASS. 총괄 원본 로그143968146470/143968146578: 양 엔진 before-prepare/immediate SIGKILL raw/prev/legacy 세 키 없음, immediate IDB rescueMatches true, writable false, HOLD_SOURCE_CHANGED, settled PASS. 후보 offline Chromium pass, WebKit embedded two response SHA PASS subobservation, page/worker cache body null and server-stop composite FAIL, emulation internal error FAIL (logs143968146536/143968146561). Codex 보고: 양 엔진 구 V3.4.1 writer lock 해제 후 rev7→8 실제 commit, 신규 쓰기 활성화 금지; explicit prepared evidence 복구/중복 무효과/변조 거부 PASS, 별도 frozen active recovery rev4→5 PASS. 동결 Node91/beta11/blob46, FSRS4390 maxerror0/120k transitions, 각 100k recalls/102k commands, backup SHA256 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14은 담당 최종 보고 결과 인정(이번 총괄 원본 로그 전수 재집계 아님), 후보 active 성능 아님. WebKit StorageManager INCOMPLETE; actual QuotaExceededError/ENOSPC/OS eviction/exact in-flight kill/physical power/iPhone NOT RUN. 보존 artifact15679407886 log143968146241 외부 SHA f1cd98656ff02855e159c22272c760552c8a1607017bd94aee42151eaf2c184a 확인; #77/#78 ZIP4/4 및 Phase3 패키지3/3 로컬 재해시 Codex 보고 인정(총괄 바이너리 재다운로드/재해시 미실시). 초기 CI47022077837 및 모든 실패 보존. [최종 보고서](https://github.com/sowhatareyoudoing/vocab990/blob/5ba82800bb8bbda9eb72c0b0a9848392056cd0cc/workstreams/03-learning/PHASE4_PERSISTENCE_REPORT.md). 
결정: 독립 후보 및 feature/learn-fsrs a9220323501a593de093864a9eea274af6981679 동결, main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 보존, V3.4.1 운영/V3.5.0 HOLD. 동일 시험 재실행·운영/QA 배포·실기기/실데이터 이관·Phase5 미승인. 후속 검토는 기존 오프라인 설치 포함 구 writer 퇴역 계약 및 원본 내구성, 안전한 복구, 실제 지원 환경의 WebKit 오프라인/저장 증거를 갖춘 별도 설계 승인 후. 잠금/표식/재시도만으로 퇴역 또는 내구성 보장 불가. 이번 종료는 해결 또는 출시 승인 아님.
---


## ADR-023 Phase3 최종 잔여 이슈
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase3 후속 업무 종료 인정, Phase4 독립 저장 안전성 개선 승인. 운영 통합/출시/main 병합/보호 설정 미승인.
#4 후보 workflow 신뢰 경계 및 #5 전용 검사 누락 가능성(통합 시 확인 필요), #5 BUG-UI-004 OPEN/iPhone NOT RUN, #3 운영/iPhone/cold offline 미검증. ADR017 초기 crash/ WebKit cold offline/telemetry 기존 차단 유지, Phase4 독립 개선 승인. [상세](ADR023_PHASE4_PERSISTENCE_TASK.md).
---


## ADR-017 통합 차단 위험
2026-12-03 KST | 00-2 총괄 | ADR-017 담당 업무 부분 검증 종료 승인 / QA HOLD / 운영 통합 미승인.
ADR017-R1 최초 이관 직후 SIGKILL source/fence 누락 두 엔진 FAIL(원인 완전 확정 아님), IDB rescue 및 쓰기 차단 PASS, 별도 복원 PASS이지 초기 문제 수정 아님. R2 WebKit cold offline FAIL, minimal Cache.put keys[]/value null 및 offline flag internal error, literal SW server stop 응답만 성공. R3 계측 INCOMPLETE, R4 quota/eviction/정확한 in-flight kill/power cut NOT RUN. 담당 보고 위험 ID 그대로, 운영 결함 발생 주장 아님. [상세](ADR017_FINAL_COORDINATOR_DECISION.md).
---


## ADR-023 Phase 3 후속 결함 상태
2026-12-03 KST | 00-2 총괄 | ADR-023 Phase 3 독립 구현/검증 종료 인정, 아래 후속 범위만 승인. main 병합·운영/기존 QA 배포·보호 규칙 변경 미승인.
BUG-UI-004 OPEN: #5 exact 후보 자동화195/195 Ubuntu 및 Windows100/100 보고, 실제 iOS 검증 및 운영 통합 미승인. 수정 완료/출시 해결로 표시 금지. PR #3 독립 Blob offline 대안 데이터 URL 검증 인정, WebKit 내부 원인 미확정 및 실제 iPhone/cold offline 미검증; 05 한정 조건부 병합 승인. 공통 CI 신뢰 경계: 후보 workflow 변조를 동일 이름 gate만으로 차단 불가, 보호 정책 미적용. [상세](ADR023_PHASE3_COORDINATOR_TASK.md). BUG-UI-003/PWA-001/ICON-001 기존 상태 유지.
---


## ADR-025 후속 결함 상태 (2026-12-03 KST)
2026-12-03 KST | 00-2 총괄 | ADR-025 승인 업무 종료 인정, 시각 개선 FAIL, QA HOLD. 실행 후보 a31f39afaf5fa1a7fa9707d5bf734aa27cd898e5, 최종 보고서/담당 HEAD 189675e758d074f4fd75bdd1025309262ea59f0b.
BUG-UI-003 OPEN/출시 차단: ui-4 기존 설치에서 statusBar omitted, viewport-fit cover, Safe Area 59/34px, root padding79px 유지(사용자 제공 진단), 상단 흐림 지속, 최신 사용자 학습·조작 지장 없음. 이전 지장 보고와 현재 관찰 모두 보존. overscroll 가능 관찰은 원인 확정 아님. 신규 설치/이미지 정량화 NOT RUN. 추가 임시 수정/재배포/삭제·재설치 금지. [보고서](https://github.com/sowhatareyoudoing/vocab990/blob/189675e758d074f4fd75bdd1025309262ea59f0b/workstreams/integration/ADR025_FINAL_VALIDATION.md).
CI 46914088786 최종 FAILURE (Unapproved path .github/workflows/adr025-qa-verify.yml), 46913912161 CANCELLED 유지; 제품 런타임 회귀 증거 아님. 기존 740/740 유지. BUG-PWA-001 P0 OPEN, BUG-ICON-001 기존 설치 아이콘만 조건부 예외 유지·신규 설치 미검증, BUG-UI-004 Codex 별도 담당. V3.5.0 출시 HOLD.

---


작성·갱신: 2026-12-03 KST | 담당: 00-2 개발 총괄 | 승인 상태: 사용자 지침 23–27에 따른 문서 관리 구현, 운영 통합·main 병합 미승인.

| ID | 심각도·상태 | 재현/관찰 | 근거·후속 조치 |
|---|---|---|---|
| BUG-PWA-001 | P0 OPEN | V3.4.0 운영에서 검은 화면. V3.4.1 방어 개선 후 핵심 smoke 확인. 근본 원인 미확정 | [PROJECT_STATUS](PROJECT_STATUS.md) ADR-011. 재발 시 쓰기 중단·백업 보존·비파괴 진단. 출시 예외는 V3.4.1 한정 |
| BUG-UI-003 | 출시 차단 OPEN | ui-3 기존 홈 화면 PWA 상단 고정 블러, 동일 릴리스 Safari 선명. 이전 조작 지장 보고와 최신 지장 없음 모두 보존 | [ADR-025](https://github.com/sowhatareyoudoing/vocab990/blob/530c96f0553e5dc3bd1b09e8785ee0ac014acf38/workstreams/integration/ADR025_QA_PREFLIGHT.md); ui-4 실제 iPhone 미검증. 지속 시 반복 패치·삭제·재설치 금지 |
| BUG-ICON-001 | OPEN, 조건부 예외 범위 한정 | 기존 설치에서 이전 아이콘 유지. 신규 설치 미검증 | 00-2 인수인계; 기존 설치 현상만 조건부 예외, 신규 설치 증거 필요 |
| BUG-UI-004 | P1 OPEN | Windows Chromium 연도 편집 중 포커스 소실, 2028 입력 중 0002-03-01 영속 저장 | codex/fix-ui-004-date 779a3584338a8fb7e9b78905d8558c5508d0248c; 전체 결과 미확인. WebKit fill 직후 change 미발생과 별개 |
| BUG-UI-001 / 002 | 수정 검증(역사적) | 시험일 입력창 / 줄바꿈 | V3.4.1 ADR-011, [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46686182801) |

## 별도 QA 제한·실패 (제품 결함 ID를 임의 부여하지 않음)
- ADR-017: WebKit 19/19 및 대량 정합성 PASS, StorageManager 계측 UNSUPPORTED, CI FAILURE. 실제 quota·OS eviction·전원 차단·iPhone·운영 이관 미실시. [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501).
- ADR-019: 오프라인 SVG Blob 디코딩 실패 이력 [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46833232956); data URL 후보 [CI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46905491913) 브라우저 952/952 PASS. PR #3 미병합.
- ADR-021: 승인 원본 영상 2/4 PASS, 4K/FHD 각각 ended 미도달 1건. 합성 영상 166/166 PASS와 구분. 실제 iPhone·권리·통합 HOLD.
- ADR-024 추가 CI [46913912161](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46913912161): ADR-025 워크플로 경로 제한 위반, baseline FAIL 및 7개 작업 취소; 런타임 결함 증거 아님. 기존 740/740 보존. 최신 추가 CI [46914088786](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46914088786) 조회 시 진행 중.
- Windows OpenSSL 실행 보안 정책 차단 24 FAIL 및 WebKit 날짜 1 FAIL(168/193 PASS 기록). 보안 정책 우회 금지. 실제 기기 검증과 분리.

새 결함은 ID·발견일·환경/실행 SHA·재현 단계·기대/실제·심각도·영향·증거·수정 후보·회귀 결과·상태·잔여 한계·담당을 기록한다. 실패를 후속 성공으로 덮어쓰지 않는다. 기존 상세 로그와 실제 개인 데이터는 구분하고 민감 자료는 등록하지 않는다.
