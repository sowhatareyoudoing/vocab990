# VOCAB_SCHEMA — 데이터 계약과 이관 제안

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

## 현재 (V3.3.9 실제 구조)
index.html data 배열의 각 행: [w, ipa, pos, ko, coll, en, tr, art, pack]. W로 변환 시 id=배열 인덱스.
| 필드 | 의미 |
|---|---|
| id | 숫자 0~23 (위치 기반, 변경 금지) |
| w / ipa / pos / ko | 표제어 / IPA 문자열 / 한국어 품사 / 뜻 |
| coll / en / tr | 연어 / 영문 예문 / 해석 |
| art | 이모지 문자열(현재 주요 SVG 렌더링은 별도 배열 사용) |
| pack | 0 기초, 1 700+, 2 800+, 3 900+ (임시 난이도) |
collKo와 artwork는 같은 인덱스 사용. concepts는 일부 ID(6,8,16,18,20,22,23)의 의미 연결 자료. 팩당 6개. 실제 출제 빈도/점수대 검증 및 데이터 출처 메타데이터 없음.

## 기존 ID 매핑 (영구 보존)
0 confirm; 1 attend; 2 purchase; 3 available; 4 receipt; 5 deliver; 6 eligible; 7 complimentary; 8 mandatory; 9 inventory; 10 reimburse; 11 renovate; 12 allocate; 13 waive; 14 expedite; 15 adhere; 16 prospective; 17 discrepancy; 18 contingent; 19 stipulate; 20 commensurate; 21 rectify; 22 mitigate; 23 prerequisite.

## 로컬 상태 계약
key: vocab990-v3, JSON 객체. 기본 goal=10,target=990,exam='',r={},days={},session=null,introDone=false,visuals=true. examPeriod(개월 또는 null), examUnset(boolean)은 사용 과정에서 추가.
- r[id]: 선택적 state('known'|'learn'), due(epoch ms 또는 null), seen, star, interval(일), miss, correct. 없음은 미분류(북마크만 있을 수도 있음).
- days: 기기 로컬 YYYY-MM-DD → 연상 학습 및 기억 확인 응답 수.
- session: null 또는 {mode:'skim'|'learn'|'review',ids:number[],i:number,picked:number[],goal:number}. last(undo)는 메모리 전용, 재실행 보존 안 됨.
- backup: S 전체 JSON. restore는 r/days 존재와 goal 유한수만 검증한 뒤 사용자 확인 후 덮어씀. 버전/ID/범위 검사 부족. 로딩은 기본 객체에 얕게 병합하며 오류 무시. 저장 오류는 alert.

## 차기 스키마 제안 — 미구현
고유 ID는 최초 부여 후 불변. 기존 0~23을 고정 문자열 ID(예: v000001~v000024)에 일대일 매핑하되 최종 형식은 DATA-01에서 승인. 새 단어는 중복 없는 새 ID, 삭제 대신 retired 상태; 실제 표제어/품사/의미 변경은 별도 검토.
예시(신규 설계, 실제 DB 아님):
```json
{"schemaVersion":2,"id":"v000001","legacyId":0,"headword":"confirm","senses":[{"pos":"verb","meaningKo":"확인하다","collocations":[{"en":"confirm a reservation","ko":"예약을 확인하다"}],"examples":[{"en":"Please confirm your reservation.","ko":"예약을 확인해 주세요."}]}],"ipa":{"us":"/kənˈfɜːrm/"},"difficulty":{"level":"basic","method":"editorial-provisional"},"visual":{"type":"none"},"sources":[],"qc":{"status":"pending"}}
```
제안: 데이터셋 버전/스키마 버전/학습 상태 버전 분리; 출처·라이선스·검수일·검수 상태, 발음 변이, 뜻별 연어/예문, 이미지 권리 및 대체 텍스트. 빈 sources는 미검수로 처리. 실제 TOEIC 빈도는 검증 가능한 자료 있을 때만 기록; 임시 팩은 어휘 수준, 업무 맥락, 형태/의미 복잡도 등 편집 기준을 문서화하고 점수 예측 금지.

## 이관/복원 수용 조건
1. 원본 JSON을 별도 파일 및 기존 키에 보존(용량 실패 처리), 작업 중에는 쓰지 않음.
2. 전체 스키마 검증(객체 형태, ID/중복/참조, 날짜/정수 범위, 세션 인덱스, 알 수 없는 버전/필드 정책). 위험한 객체 키와 HTML 입력 검사.
3. r, session.ids/picked 및 관련 자산 참조 전부 매핑, days/settings/북마크/due 보존. 누락/오류가 있으면 중단하고 원본 유지.
4. 새 버전 상태를 별도 키에 쓰고 재읽기 검증; 성공 후에만 새 상태 사용. 반복 이관은 멱등. rollback 정책과 버전 충돌을 명시.
5. 샘플 백업으로 재정렬, 추가, 중단 세션, 잘못된 JSON, 용량 오류, 재실행, 이전 버전 복구 시험. 실제 사용자 데이터 없이 검증. localStorage는 브라우저 origin/기기별이며 자동 동기화나 영구 보존 보장 없음.

## ADR-001 상세 계약 연결 (2026-12-01)
영구 ID v000001~v000024 승인. V3 최초 preview~V3.3.9의 17개 커밋에서 24개 순서와 id=i, vocab990-v3 동일 확인. 최초 커밋 index.html은 404. 버전 미상 외부 파일 자동 이관 금지. 상세 스키마/신규 키/충돌·복구·롤백 정책은 [DATA_SAFETY_SPEC.md](DATA_SAFETY_SPEC.md) 검토안 참조. 현재 실행 계약은 위 V3.3.9 그대로이며 구현 승인 대기.

## ADR-002 구현 후보 계약
feature/data-safety의 data-safety.js가 기계 검증 규칙의 기준. schemaVersion=2, datasetVersion=legacy24-v1, vocab990-state-v2 authoritative, vocab990-state-v2-prev snapshot, 기존 vocab990-v3 원본 불변. 실제 데이터 rows 마지막에 고정 ID, Map 참조. 백업 format VOCAB990_BACKUP, 외부 revision 및 무검증 integrity 거부. 사용자가 입력한 legacy 원본은 UTF-8 SHA-256 및 raw 동일성 검증. 상세 DATA_SAFETY_SPEC §8–9. main 실행 계약은 V3.3.9 유지.

## ADR-003 앱 버전과 스키마 호환
Schema 2 / legacy24-v1은 유지. appVersion은 stable 3.4.x 중 현재 writer patch 이하만 허용하며 schema/dataset 및 전체 data validation 필수. open에서 raw 수정하지 않음, 다음 명시 write만 current writer stamp. 미래/다른 minor/prerelease/malformed 거부. 가상 3.4.1 reader의 3.4.0 state/backup 및 commit, 구 writer future 거부 시험 PASS(46618156421). 데이터 키/ID 변경 없음.
