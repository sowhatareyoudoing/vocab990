# ADR-028 Phase B 최종 기술 평가 — lexical-engine v0.1.0-alpha.1
2026-12-03 KST | L01 → 00-2 총괄 | 개발 브랜치 feature/lexical-engine-adr028
## 1. 판정과 승인 경계
**독립 기술 시제품: COMPLETE / PASS (승인된 제한적 범위). Phase B 기술 개발·통합 검증 완료 권고.** 목표 버전의 기능적 시제품 평가이지 Git tag, 패키지 버전 변경, 정식 릴리스 또는 배포가 아니다. B1~B7-3 검증 증거와 00-2 승인에 근거한다. 실제 언어 품질·독립 인간 검수·외부 원천 이용 권리·실제 전체 엔진 4000 처리·운영 통합·신규 생산 방식 채택은 NOT RUN/HOLD. Phase C–E의 별도 평가와 00-2 결정 없이는 정식 채택 금지. F–H 미승인. Phase A의 고정 기준 마이그레이션 기술 항목은 완료되었으나 외부 원천 권리 검증은 C로 이관되어 전체 A의 잔여 조건을 별도로 유지한다. 기존 ADR027 출시 목표 v0.6.0-alpha.1 달성 또는 품질 등급 승격을 주장하지 않는다.
B7-4는 문서와 기존 보고서의 확정 기록만 변경한다. 추가 코드/의존성 변경, 시험 재실행, 실제 언어 검수, 외부 원천 취득 없음. 판단은 통과한 시험 범위에 한정하며, 미검증 운영 위험을 해소한 것으로 간주하지 않는다.
## 2. 최종 CI 및 이력
실행 SHA 53bc4b47ff9e341a1119774e1cce70a450bc505b; B7-3 보고 체크포인트 67758752e583a88b9bcd903bf36ae9e64eb1960c. [CI 47075645572](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47075645572) completed/SUCCESS, 정확한 실행 SHA 및 네 작업 메타데이터 확인. 총괄이 원본 로그 전부 확인·승인; L01은 baseline 원본 로그의 시험 집계 및 B7-1 결과를 이번 단계에서 재확인하고 나머지는 B7-3의 실제 로그 확인 및 총괄 승인에 근거한다. 동일 시험 재실행 없음.
| 작업 | Job ID | 결과 |
|---|---:|---|
| baseline | 144146053518 | B1~B7-1 133/133, 마이그레이션 부정23/23·대조2/2 PASS |
| adr027-frozen-offline | 144146054177 | 245/245 (232 TAP+13 자체 시험), 출시 거부9/9 PASS |
| adr027-sidecar-offline | 144146054022 | 303/303 TAP, 출시 거부14/14 PASS |
| synthetic-scale | 144146054060 | 규모4/4 PASS, 8회 실행의 부정112/112·모의 복구24/24 포함 |
ADR027 548/548(기존 집계 관례, V8 제외), 출시 거부23/23은 별도 항목. Node 시험 실패/skip 0; 합성 부정·복구는 4개 상위 시험에 포함되어 중복 합산하지 않는다. 기준 파일 검증·변조 사본 거부·독립 마이그레이션/CSV/역사 감사도 성공. 기존 실패 및 보류 보고서는 삭제하지 않는다(예: 47049889199, 47058015851, 47075532854; 마지막은 원래 출시 거부가 올바르게 발생했으나 신규 래퍼의 메시지 기대치가 틀린 실패, 53bc4b4에서 기대치만 정정). 이는 전체 역사 실패 목록의 전수 재조사가 아니다. 기존 보고서에는 PENDING→SUCCESS 확정 내용을 추가한다.
## 3. 단계별 성과와 근거
| 단계 | 기술 성과 | 해당 단계 CI / 시험 |
|---|---|---|
| Phase A 기술 기반 | 읽기 전용 고정 원본 검증·NDJSON 마이그레이션, ID/필드/레거시/CSV/역사 핀 감사, 부정 시험 | 47058613300; 23/23+2/2 |
| B1 | 고정 genesis 정규 재생, 체인·체크포인트 | 47060194627; 9/9 |
| B2 | 합성 HOLD 변경 묶음의 폐쇄형 검증, 부모·기존 필드 해시·출처 참조·권한 검사 | 47061582796; 46/46 |
| B3 | 전 표제어·슬롯 위험도/차단 사유·원 우선순위 | 47066519581; 11/11 |
| B4 | 5~10개 단위 검수 패킷, 결정론적 정렬, HOLD 응답 템플릿 및 B2 호환 | 47067700119; 24/24 |
| B5 | 별도 합성 이벤트 원장, 원자적 배치·멱등성·충돌 거부·보상 이벤트 | 47068680478; 20/20 |
| B6 | 분리 JSON·CSV·보고서·매니페스트, 바이트/해시/수식 삽입 검증 | 47070196142; 9/9 |
| B7-1 | 다중 필드 SIGKILL, 강제 배리어 경합, 신뢰 앵커, 원자적 출력 묶음 | 47071413812; 14/14 |
| B7-2 | 분리 합성 파이프라인 500/1000/2000/4000 계측 | 47073173178; 4/4 |
| B7-3 | 원 ADR027 548 오프라인 기준 전체 및 B1~B7-2 통합 회귀, 런타임 검토 | 47075645572; 4 jobs SUCCESS |
각 원 구현 SHA, 보고 체크포인트, 시험별 근거는 기존 단계별 보고서와 CI에 보존한다. 최종 구현은 B7-3 실행 SHA로 고정; B7-4 문서 커밋은 코드 검증 SHA와 구분하며 문서 전용 CI 미실행.
## 4. ADR-028 승인 요구사항별 충족 판정
PASS=해당 시제품 요구사항의 관측 시험 통과, LIMITED=의도적으로 제한된 구현/검증, NOT RUN/HOLD=미검증/승인 대기. 표의 PASS는 운영·언어 인증이 아니다.
| 승인 요구사항 | 판정 | 근거·제한 |
|---|---|---|
| 기존 원본·ID·근거·등급·권리·HOLD, 과거 기록 보존 | PASS | frozen tree diff 허용 경로 외 0; 500/616/25, 레거시24, 원본 바이트/해시 일치; 과거 실패 보존 |
| canonical text, schema, deterministic key, replay/checkpoint | PASS | B1 pinned NDJSON 1147 events, schema1; B5 별도 append-only 시험 원장 |
| import/normalize/dedup/identity, JSON/CSV/field parity | PASS (고정 기준) | 6 input pins, 4 snapshots; 641×13 catalog CSV, 616×10 disposition CSV; 59 files/473 named pin edges/32 maps/24 scalar blob refs; counts overlap |
| 원천 메타데이터/권리의 보존 및 불명확한 이용 차단 | LIMITED | 기존 메타데이터·권리 pending 유지, B2 exact record/locator/hash; 전체 라이선스 레지스트리 및 실제 출처 권리 인증 C에서 수행 |
| 위험 분류/갭 및 소규모 AI 검수 패킷 | PASS (기술) | HIGH 239 words/355 slots, ELEVATED 261/261; 휴리스틱 민감도·정확도 NOT RUN; 크기 5~10 지원, 기본 최대8 |
| 구조화 변경 검증 및 실제 학습 필드 | LIMITED | 합성 HOLD만, B2 대상 6/616; 원문/IPA·POS·뜻·연어·예문·번역 보존 및 구조 검증, 실제 언어 검수 NOT RUN |
| invalid IDs/priors/refs/grades/rights/scope/conflict rejection | PASS (시험 범위) | B2 46/46, B5/B7; 포괄적 비밀 탐지, 실제 신규 소스/모든 자유 텍스트의 언어 정확성 검증 NOT RUN |
| 원자적 배치, replay/idempotency, cancellation/restoration | PASS (시험 저장소) | B5 hardlink/no overwrite·보상 이벤트, 실제 강제 종료와 경합 B7-1 |
| JSON/CSV/report deterministic, incomplete output rejection | PASS (B7-1 경로) | B6 11 files, j:canonical-json 셀, B7-1 staged directory rename; 기존 B6 직접 출력은 비원자적 경로로 보존 |
| trusted checkpoint 및 tamper/recovery | LIMITED | 별도 보관 앵커가 정확할 때 끝부분 삭제 탐지; 앵커 인증/안전한 갱신·보관, 악성 파일시스템·전원/호스트 장애·분산 환경 NOT RUN |
| 합성 4000 규모 및 반복 성능/실패 시험 | PASS (합성 경로) | B7-2 4/4, 실제 전체 엔진 4000 NOT RUN; 분리 fixture 구현 사용 |
| 기존 548개 회귀, release gate, read-only pinned CI | PASS (오프라인 범위) | 548/548·23/23 gate, B1~B7-1 133/133, Node22.16.0; 원천 네트워크 취득 3종 NOT RUN |
| 수동 반복 감소·동등 품질 비교, 30개 pilot | NOT RUN | C–E; 실제 비교 시간/AI 스텝/비용/품질 우월성 주장 금지 |
| 라이선스 검토와 신규 합법 원천 취득 | HOLD | Phase C 별도 범위, 문서화 및 승인 전 취득·재배포 금지 |
| 출시·정식 채택·운영/FSRS/시각 통합·영구 ID | HOLD | F–H 미승인; 원본 보존, gate locked |
## 5. 기준 원장과 언어 품질의 구분
기준 ADR027 보고 31ef6c6563be2b7298d4454601081d5c1897c554, 기존 실행 18d1a1d0bf461fcd9b538477506c2c1bb27bec6c. catalog500.json SHA256 c89e84573543c05b3de18cc7feacb25d3298274c34702ae35f83d50b92edd9c6; CSV cb066eb7e94b45ad432630d76ba5426d9dbe418a1916840d8c9f49139a78533a. Genesis 4,880,387 bytes, SHA256 5be1ff1342f849e34303a50bad32a193ef33f9f8c3aee6ee1d0588522a90538a, state digest 2efe56d1becaa7ff12840ef8f402868cdb3e495abef304ad7fa0108615e1596c, B1 checkpoint digest 3cc4ecdd38def5b5b14fc772183db9d60386a31eb8d2af4f7bcb7aee74121147. 
500 words /616 slots /25 proposals, direct linked145/173, first100 targeted48/100 (52 remaining), partial59/139 linked (80 unlinked), unlinked355 words/443 slots. 10 overlaps/112 drafts/52 nonmatches unresolved inventories overlap. Original slot grades D2/T29/U578/W1 7; no promotion. All HOLD. AI QC pass proposals0, humanReviewed0, releaseReady0, new permanent IDs0, actual exam frequency/rank/coverage null. Existing direct linkage and grade are historical evidence indicators, not current QC or release certification; original documents/record hashes do not establish linguistic truth or rights.
**B2의 핵심 경계:** 616개 중 단 6개 슬롯만 고정 qc-direct-v0521의 exact body dictionary record 및 해당 sense/locator/hash 조건으로 합성 변경 제안 가능. 나머지 610개는 HOLD_NO_B2_EVIDENCE, 역사적 출처가 전혀 없다는 뜻은 아니다. 6개 역시 실제 수정/언어 통과/권리 허가가 아니다. B2의 단일 증거 허용은 합성 형태 확인에만 해당한다. AI actor/reviewer ID는 시험 메타데이터이며 별도 AI 실제 검수나 독립 인간 검수 아님. B4 모든 616개를 읽기 전용 검수 패킷으로 조회 가능하지만 실제 결과 반영은 금지. B5는 B2 직접 envelope도 허용하며 B4 wrapper를 필수화하지 않는다. IPA slash 및 학습 필드 형태 검증은 발음·의미·문법 정답 판정이 아니다.
## 6. 성능과 잔여 기술 부채
B7-2 승인 CI47073173178에서 각 규모 두 번 9개 단계 독립 실행. 500/1000/2000/4000 평균 단계 합계 4.80/8.91/17.47/34.47초, 최대 RSS 239004/403652/591564/1265300 KiB, 최종 출력 10898867/21787605/43532067/87139716 bytes. 4000=7999 slots/12798 refs/500 packets/600 events/12798 active claims, 전체 영속 임시 파일203341349 bytes. 읽기731125077/쓰기222729186 bytes per run; 두 실행 모든 파일 바이트 일치. 실제 프로세스 시작/부모 비교·물리 디스크·AI 시간 제외. 후속 최종 CI에서도 4개 manifest digest 동일. 실제 B1 canonical/hash, B2 digest/priorValue, B3 이유/tier/order, B6 CSV 재사용. 나머지 정규화/패킷/반영/재생/출력 및 B7-1 방식의 publication은 fixture-specific. **실제 전체 엔진 4000 NOT RUN**, 500 고정 조건을 완화하지 않았다.
| 잔여 과제 | 우선 성격 / 검증 상태 | 후속 조치 |
|---|---|---|
| B2 범위 6/616, 자유 텍스트 및 출처 lineage | 채택 전 제한 해결 / LIMITED | C 권리 검토, D/E 파일럿에서 필요한 범위의 별도 설계·승인; 원 게이트 유지 |
| 라이선스/원천 권리 | 채택·실제 취득 전 필수 / HOLD | 버전별 acquisition/internal/derivative/distribution 개별 판정, unknown fail closed |
| 신뢰 체크포인트 인증 체계 | 운영 이전 필수 / NOT RUN | 독립 보관·인증·권한·갱신·복구 프로토콜 설계/시험. 앵커와 원장을 동시에 바꿀 수 있으면 검증 불충분 |
| 메모리/IO 최적화 | 후속 기술 / NOT RUN | 4000 peak 1265300 KiB (core 942532 KiB), 전체 clone/canonical 재생성·중복 버퍼 원인 후보; 프로파일링 후 스트리밍·증분 해시·안전한 캐시 검증 |
| 실제 엔진 전체 4000 규모 | 후속 기술 / NOT RUN | 가상 ID·새 승인 범위에서 전 단계 실측; B1/B2 기준 pin 보호·동일 품질 검증; 공통 byte publisher 분리 검토 |
| Node20 Action 폐지·Node24 전환 | 런타임 기술 부채 / 기존 핀 동작 관측 | checkout/setup-node 고정 버전 forced Node24, Node22.16.0 시험 별개, DEP0040 경고. 새 Action SHA·캐시/네트워크/권한/러너 영향 분석 및 별도 승인·회귀 |
| 저장 운영 내구성 | NOT RUN | 전원/호스트 장애·분산 FS·악성 동시 접근·대규모 실제 SIGKILL/경합 시험; 현재 Linux 로컬 POSIX 범위 |
| 독립 언어/사용성 비교 | C–E NOT RUN | 30개 stratified pilot 사전 등록, 별도 AI 평가(가능 시 blind), 인간/권리 구분, 실제 비용/시간/오류 비교 |
기존 3개 외부 취득/프로브 스크립트 미실시: catalog500-lexical-screen.py, catalog500-source-probe.py, qc-source-audit.py. 기존 저장 결과만 확인. V8/browser, 실제 독립 인간 및 완전 IPA/audio 검수, 운영 통합 미실시. 시험 PASS로 이들을 대체하지 않는다.
## 7. 결론 및 인계
제한적 독립 엔진 기술 시제품은 완료. Phase B 기술 완료 평가 PASS, 최종 범위 확인 및 Phase C 착수는 총괄 관리. Phase C–E 이전 정식 채택 HOLD. 기술 인계/재현 명령은 PHASE_C_HANDOFF.md, 확정 CI는 ADR027_REGRESSION_REPORT.md 마지막 섹션. 이 보고서는 최종 pilot 보고서 ADR028_PILOT_REPORT.md를 대체하지 않는다. 문서 커밋에서 버전 태그, 릴리스, 운영 코드, 원본, 의존성, 외부 원천, 실제 어휘 수정 없음. 재개: Phase C 원천 이용 권리 등록 및 30개 비교 시험 사전 설계의 승인 범위 확인. 문서 체크포인트 SHA는 커밋 후 총괄 보고에서 제공한다.
