# KNOWN_ISSUES — 결함 및 위험 추적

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
