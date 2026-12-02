# DECISION_LOG — 의사결정 색인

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
