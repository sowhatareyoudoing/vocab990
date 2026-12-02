# VOCAB 990 — ADR-017 총괄 검증 보고
보고일: 2026-12-03 KST | 보고자: 03. 학습 시스템·FSRS | 수신: 00. 개발 총괄
버전: v0.5.0-alpha.2 | 브랜치: feature/learn-fsrs
판정: 구현 및 부분 검증 완료 / QA HOLD (최신 브라우저 CI 진행 중, 최종 완료 보고 아님)

## 1. 최신 후보 검증
실행 커밋 a90099fb782b81f91c7d3d6c54c3a5131f41ccf0. Run https://github.com/sowhatareyoudoing/vocab990/actions/runs/46909308501 .
Beta job 143565335531 SUCCESS. 실제 Node v22.16.0 동일 checkout에서 동결 파일 46/46, 기존 Beta 11/11 suites, ADR-017 이관27+도메인16+분할재생8+프레임12+파일8+설정/체크포인트12+계측8 =91/91 groups PASS. 음성(변조) 시험에서 blob mismatch 검출 PASS. FSRS6 원본 기반 참조 비교 4264 상태 +63 곡선 +63 간격=4390, maxError=0, invalid6, 정책2, smoke6 및 120000회 상태 전이 PASS. 과거 연구136개 기록 감사 및 기준 재현2건 (새로운 학습효과 실험 아님). 연구 정책 승격 HOLD.
최신 Chromium job143565792063 및 WebKit job143565792931 모두 in_progress, 최종 결과 미확정. 결과 조회 직전 Chromium은 브라우저 설치 중, WebKit은 실제 시험 중이었다. 실패 또는 성공으로 간주하지 않음.

## 2. 기존 실제 브라우저 검증 (최신 후보와 구분)
Run46845525043, ba3507b8f48e645cb904d639f275dfe3607a142e.
Chromium141.0.7390.37 job143338455801 SUCCESS: 19/19 그룹, 100000회 회상 커밋, 102000개 전체 명령, 4000개 기억 상태, 12000개 카탈로그 카드(3 modalities), 1000개 세션, 남은 claim0. 원본/복원 집계 및 source hash 동일, 양쪽 기록 replay validation, strict durability. append median3/p95 14.1/max174.4ms, indexed query median166.1/p95 412.7ms, stress elapsed868955.6ms, cold replay2454ms, backup3580.1ms, restore58158.3ms, backup45140335 bytes. usage48201123/quota892768300 bytes. persisted=false, persistRequest=false; 영구 보존 승인 아님. 최신 강화된 전체 백업 SHA256 비교는 이 실행에서 미적용.
WebKit job143338455735 FAILURE: 19/19 groups PASS 후 TypeError: undefined is not an object (evaluating 'navigator.storage.estimate'), exit1. 기존 소스상 대량 저장/복원/집계 검증 뒤 발생하여 해당 검증에 도달한 간접 근거는 있으나 최종 STRESS JSON이 없어 100000회 결과 공식 PASS 보류. navigator.storage 자체 미제공 확인; 플랫폼 내부 원인 미확정.

## 3. 수정 및 범위
독립 StorageManager 진단에서 MEASURED/UNSUPPORTED/REJECTED/INVALID_RESULT/TIMEOUT 분리. 저장 및 복원 검증 결과를 계측보다 먼저 기록. 기존 시험19개, 100000회 저장/102000개 명령, strict durability, FSRS6 동결, 원본 보호 그대로 유지. 원본과 활성화된 복원 DB의 canonical JSON backup SHA256 및 원본 source 일치 검사를 강화. 계측 미완료는 CI nonzero 유지, 임의 0 또는 PASS로 전환 금지. 추가 SHA 검증은 실제 브라우저에서 아직 미검증.
현재 문서 이전 HEAD d435dca821738bf8ad8ff31415694163ee2deb55; 실행 커밋과 비교 시 ADR017_STORAGE_TELEMETRY_QA_REPORT.md만 변경됨. 이번 보고도 문서 전용 [skip ci] 커밋으로 진행 중인 동일 코드 CI를 방해하지 않음. 실행 시험 면제 아님. main 9fbe2a2f51086868a487c9c2c51f43db53cfbd63 유지. ADR-023 Phase3, 운영 앱, 스키마/키, 실제 데이터, 영구 ID, main merge 및 배포 변경 없음.

## 4. 잔여 게이트 및 총괄 요청
1. Run46909308501 두 브라우저 종료 및 exact checkout/로그 확인. 양쪽19/19, 100000 recalls/102000 commands, 4000 memory/1000 sessions, source equality, originalBackupHash===restoredBackupHash, integrityStatus 및 stressStatus 각각 PASS 확인.
2. 저장 계측 COMPLETE 여부 확인. WebKit UNSUPPORTED이면 해당 CI 실패 유지, 정합성 PASS와 계측 미충족 분리, 기능 제한 인정/대체 측정 방안은 총괄 결정. 실제 데이터 불일치면 결함 수정·재시험.
3. 기존 미실시 항목: 실제 quota/OS eviction, 물리 전원 차단/브라우저 프로세스 강제 종료, 완전 offline shell 재실행, 실제 기기 및 운영 이관, tail-only startup checkpoint 최적화, 대량 프레임 IDB 복원 스트레스 별도 확인. 합성 호스트 시험을 iPhone 검증이나 학습효과 근거로 해석 금지. 기존 승인 범위 유지. 추가 구현 또는 기준 완화 자동 승인 없음.
현재 보고는 최신 CI 진행 중의 증거 기반 인계이며 ADR-017 종료 승인 요청이 아니다. 최신 브라우저 결과 확인 전 전체 QA HOLD 유지. 별도 사용자 실기기 시험 및 배포 요청 없음.

## 2026-12-03 KST 후속 확정 및 00-2 지시 반영
이전 5항의 진행 중 상태를 대체한다. Run46909308501 전체 FAILURE 확정: beta143565335531 SUCCESS, Chromium143565792063 SUCCESS, WebKit143565792931 FAILURE. 양쪽 실제19/19 기능 그룹,100000회 회상,102000개 명령,4000개 기억 상태,1000개 세션, strict durability, integrityStatus PASS, stressStatus PASS. 양쪽 원본/복원 SHA256 12a595fb9ef6eb4df459f64df3d657d3ade724c8dfc49a271b8dc771e25f1b14. WebKit telemetry INCOMPLETE (estimate/persisted/persist 전부 UNSUPPORTED), exit1 유지. Chromium COMPLETE, persist=false. 기존 통과 시험 재실행하지 않음.
00-2 추가 지시의 StorageManager 분석, 안전한 대체 계측, 잔여 위험, OS eviction, checkpoint 보수적 설계, 별도 승인 iPhone 검증계획은 ADR017_REMAINING_QA_REPORT.md에 등록. 추가 독립 잔여 시험 및 전용 CI 변경 e34c39ad9f33375390d981539cc54aba055c314b; 보고서/대상 실행 요청 a5ef54969f1bac694e2e9f13ffd90e289f6c5424. 전체 실행 코드는 동일. 조회한 두 targeted SHA의 run 결과: [{"sha":"e34c39ad9f33375390d981539cc54aba055c314b","count":0,"runs":[]},{"sha":"a5ef54969f1bac694e2e9f13ffd90e289f6c5424","count":0,"runs":[]}]. 결과 미확정 항목 PASS 금지, 실제 물리 디스크 고갈/OS eviction/물리 전원 차단/iPhone NOT RUN. QA HOLD 및 V3.5.0 출시 HOLD 유지. 운영·Codex Phase3·main·배포 변경 없음. 문서 전용 [skip ci] 기록.
