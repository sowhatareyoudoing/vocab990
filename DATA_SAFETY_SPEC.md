# DATA_SAFETY_SPEC — V3.4.0 상세 설계안
2026-12-01 KST | ADR-001 | DATA-01/02, QA-01/02 (P0)
기준 main 5b46944812e70c44e47ddd668f1c4fb5f1616eb5, 실행 코드 c78e5ab. 구현 승인 전 명세/시험 전용. 현재 런타임 V3.3.9. 신규 키·세부 정책은 총괄 검토 대상.

## 1. ID 및 역사적 호환
V3 최초 preview 8b6726a부터 021d5e8, 7a472fd, 7255188, cac9a5f, 986978a, ec5dcf6, 255ceb7, ec14f9d, cd5e852, ff8132a, 7ecd155, 8453a27, 40d1752, c28d68c, 8dd2b2d, c78e5ab까지 index.html을 직접 조회: 17개 커밋 모두 24개 표제어 순서, id=i, K=vocab990-v3 동일. 최초 a521fd8의 index.html 조회는 404(파일 내용 미확인). main 및 feature/data-safety 역시 동일 index blob 28ef42c24a0cc85c1dcbdb11273db29b9e906684. 이는 확인 가능한 커밋의 매핑 근거이며 외부/변조/미커밋 백업의 출처 증명은 아니다.
고정 mapping (숫자:영구 ID:표제어):
0:v000001:confirm; 1:v000002:attend; 2:v000003:purchase; 3:v000004:available; 4:v000005:receipt; 5:v000006:deliver; 6:v000007:eligible; 7:v000008:complimentary; 8:v000009:mandatory; 9:v000010:inventory; 10:v000011:reimburse; 11:v000012:renovate; 12:v000013:allocate; 13:v000014:waive; 14:v000015:expedite; 15:v000016:adhere; 16:v000017:prospective; 17:v000018:discrepancy; 18:v000019:contingent; 19:v000020:stipulate; 20:v000021:commensurate; 21:v000022:rectify; 22:v000023:mitigate; 23:v000024:prerequisite.
ID는 중앙 할당, ^v[0-9]{6}$ 및 000001~999999, 재사용 금지, 신규 브랜치 병합 전 중복 검사. 같은 학습 대상을 유지하는 편집만 동일 ID. 삭제 대신 retired; 기존 상태 참조 보존. W 배열과 ID 조회 Map 분리; r, session.ids/picked, speak, mark, artwork, collKo, concepts, onclick, inventory 미리보기 모두 참조 이관. 사용자 데이터에 ID가 없으면 전체 작업 중단; 추측 매핑 금지.

## 2. 상태와 백업 계약 (제안)
기존 키 vocab990-v3 그대로 보존. 신규 단일 authoritative 키 vocab990-state-v2, 직전 정상 스냅샷 vocab990-state-v2-prev. 단계 완료 자체를 단일 신규 키의 유효한 envelope 존재로 판단(별도 active pointer 불필요). 두 키를 하나의 원자적 트랜잭션으로 간주하지 않는다.
Envelope: format="VOCAB990_STATE", schemaVersion=2, datasetVersion="legacy24-v1", appVersion="3.4.0", revision(0 이상 safe integer), updatedAt(UTC ISO 8601), migration(optional {sourceKey, sourceDigest}), data:{r,days,session,settings}. 백업은 format="VOCAB990_BACKUP", 동일 schema/dataset/appVersion, exportedAt(UTC ISO), data 및 선택적 integrity:{algorithm:"SHA-256",digest}. hash가 있다면 canonical JSON UTF-8(키 정렬, 배열 순서 유지, digest 제외한 합의된 payload) 검증; hash는 신뢰/인증/입력 검증 대체 아님. 해시 규격과 구현 일치 시험 필수. 백업에 local revision을 권위로 사용하지 않음; restore 때 새 revision 할당.
r: ID key -> allowlist state known|learn (없으면 미분류), due null 또는 0 이상 safe integer epoch ms(유효 Date 범위), seen/star boolean, interval 정수 0..60 (현행), miss/correct 0 이상 safe integer. known은 due null, learn은 유효 due; bookmark-only 허용. 불일치 상태는 원본 보존 및 복구 판단, 값 임의 보정 금지. days: 실제 Gregorian YYYY-MM-DD 날짜 -> 0 이상 safe integer; 합계도 안전 정수. 날짜/시간대 재해석 금지. settings: goal 정수 1..100, target 정수 10..990 (10 단위), exam 빈 문자열 또는 실제 YYYY-MM-DD, introDone/visuals boolean, examPeriod null/1/3/6/12, examUnset boolean; optional 값의 부재와 기본값 정책 구분. 기존 버전에 없는 필드는 버전별 기본값을 명시하고 사용자 설정을 덮어쓰지 않음. 현행 설정 UI가 소수 goal을 허용할 수 있어 해당 legacy는 조용히 반올림하지 말고 검토 화면으로 보냄.
session=null 또는 mode skim|learn|review, ids 중복 없는 존재 ID 배열, i 정수 0<=i<ids.length, picked 중복 없이 ids의 처리 완료 prefix 부분집합(skim만), goal 1..100. learn/review picked 빈 배열. skim의 목표 도달/끝 cursor는 완료 전이로 정상화할 수 있는 증거가 있을 때만 안전하게 전이(추가 점수/카운트 없음); 그 외 원본 격리, 사용자 확인으로 세션만 종료 가능. last는 현행 메모리 전용이며 백업 대상 아님.
root 및 각 object는 plain JSON object, 배열/스칼라 불가. prototype 관련 키 __proto__, constructor, prototype 거부; 중복 JSON property는 파서 단계 검출 필요(JSON.parse만으로 불가). 허용 목록 외 필드 및 미래 버전은 쓰기 금지, export/raw 보존. 문자열 크기/파일 바이트 상한 제안 10 MiB(실제 한도 시험 후 결정), ID 개수는 카탈로그 기준. 입력 HTML에 직접 삽입 금지, textContent/문맥별 escaping. schema validation과 cross-reference validation 모두 수행.

## 3. 마이그레이션 및 복원
1) startup: 읽기 예외, 파싱/검증 실패, 실제 키 부재 구분. 유효 v2 우선, 깨진 v2이면 자동으로 낡은 v3로 돌아가지 않음. 새 사용자는 양쪽 키의 부재 확인 후 초기화.
2) v3 raw를 바이트 수준 보존; 외부 파일 저장 안내(다운로드 완료 여부를 앱이 보장할 수 없음). 읽기 전용 후보를 검증하고 고정 mapping으로 모든 참조 이관. 설치된 공식 v3 키는 확인 가능한 매핑의 후보; 무버전 가져오기 파일은 공식 확인 버전 사용 및 24개 mapping 확인에 대한 사용자 명시 확인 필요, 불명확하면 자동 이관 금지. ID/형식 모호하거나 unknown 필드 시 원본과 오류 안내. 개인 기록 GitHub/서버 전송 금지.
3) 후보 저장 전 r/날짜/세션/settings 보존 비교, 동일 입력 재실행 동일 의미 데이터(시각/메타 제외). migration sourceDigest 기록 제안. lock 아래 v3 raw 재확인. v2 후보 단일 setItem 후 재읽기 검증; 기존 키 수정/삭제 금지. 실패하면 v2를 자동 사용하지 않고 복구 화면, 기존 원본 남김. write success 후 crash는 유효 v2를 선택해 재이관 방지.
4) import: 파일 읽기→버전 분기→구조/참조 검사→기존 대비 카드/북마크/통계/세션/설정 요약→사용자 명시 확인→최신 revision 확인→현재 정상 snapshot 보존→단일 신규 상태 쓰기→재읽기 검증. 취소/invalid/미지원/용량 실패 시 authoritative state 무변경. 후보 실패 후 성공 상태의 재저장도 실패할 수 있으므로 데이터 손실 0을 모든 장애에서 보장하지 않음; 쓰기 중지 및 외부 백업 복구. 복원은 명시적 replace, 자동 merge 없음.
5) 매 학습 action: 메모리 복사본에서 정답/오답/통계/단계 전이 모두 계산, validate, lock 내 저장/re-read, 성공 후 UI 상태 교체. 오류 시 기존 메모리 상태와 화면 유지, 재시도/내보내기. 빠른 연타 중 pending 입력 차단. undo는 같은 revision에서만 허용, 단계 경계 기존 정책 유지. 저장소 I/O 동기 비용 측정.

## 4. 동시 실행과 복구
신규 앱은 Web Locks API exclusive lock(vocab990-state-v2-write) 사용 가능성 실제 Safari/PWA 검증. lock 아래 현재 raw/revision을 읽고 기대 revision과 동일할 때만 새 revision으로 쓰기; storage/BroadcastChannel 알림은 보조 수단이며 CAS/lock 대체 아님. 지원하지 않는 환경은 안전성 입증 전 쓰기 기능을 차단하고 export/읽기 전용 제공하는 보수적 안(총괄 승인 필요). localStorage만으로 원자적 compare-and-swap 보장하지 않음. 두 탭의 최신/오래된 상태 충돌 시 자동 merge 금지, 최신 상태 읽기 및 재시도/충돌 내보내기.
v3는 lock 미참여. 구버전의 v3 키 쓰기를 신규 앱이 완전히 차단할 수 없음. 업그레이드 전 모든 탭/PWA 닫기, v3 digest 비교; 이관 후 v3 변경 감지 시 신규 학습 중단 및 양쪽 원본 export/수동 복구. 이벤트 미수신 대비 startup/write 전 검사. 구버전이 다른 기기/격리 저장소에 쓰는 상황은 동기화 미지원. 충돌 검출과 실제 iPhone 확인 전 배포 금지.
복구: 현재 v2 손상/쓰기 실패 시 valid prev 검사 후 사용자 명시 복원; 최신 데이터 손실 범위 표시. 깨진 raw는 그대로 다운로드 가능하게 유지. 원본 v3는 역사적 스냅샷이며 최신 상태가 아니다. V3.3.9 코드 revert 후 새 기록이 자동 복원되지 않음. 데이터 호환 forward fix 우선, 다운그레이드는 v2 백업 보존 및 모든 ID/필드가 역매핑 가능한 경우에만 별도 검증/명시 승인; 신규 ID/신규 기록 자동 삭제 금지.
localStorage 및 복구 스냅샷은 동일 origin의 저장소 삭제/용량 한계 영향을 받으므로 외부 백업 필수; IndexedDB 전환 보류.

## 5. QA-02 / 02번 경계
release-specific cache, 동일 릴리스 필수 자산 완전 설치 후 전환, 활성 세션 저장 완료 후 update 안내. skipWaiting/clients.claim 자동 정책과 구버전 캐시 제거 타이밍 재검토. cache put 수명 보장, 캐시 조회 scope 제한, 필요한 자산 검증. 코드/상태 schema 호환 검사와 저장 충돌 정책 함께 적용. V3.3.9→V3.4.0 온라인→오프라인→재실행, 업데이트 중단/실패/롤백 시험. 실제 HTTPS 격리 origin 또는 독립 프로필(동일 origin 다른 경로는 격리 아님). 02번 feature/ux-02-cinematic-opening 디자인/애니메이션/영상 무변경; inventory ID 참조와 SW/asset 계약만 협의. main 병합 금지, V3.4.0은 목표.
 
## 6. QA 게이트
QA-01: 현재 동작 8개 기준 및 5개 결함 재현 Node VM(고정 UTC 시간, Asia/Seoul 날짜, 가짜 저장소) + Playwright Chromium/WebKit smoke + GitHub Actions. 결함 재현 PASS는 안전성 FAIL, 실제 정상 동작 assertion 실패는 회귀 후보; 예상 실패를 광범위 catch/skip으로 숨기지 않음. 수정 승인 후 KNOWN 테스트는 명시적 안전성 assertion으로 교체. 전체 브라우저/실제 iPhone과 VM 모의 시험 구분.
추가 필수: 24 ID 재정렬/추가/retired/중복/모든 자산 참조; malformed/duplicate keys/unknown version/unknown ID/bad cursor/decimal goal/quota/read failure; 반복 이관 및 원본 byte equality; restore cancel/replace/snapshot/복구; 두 탭 stale writer/lock 미지원/구버전 쓰기; 단일 action interruption; fixed clock/day boundary; 오프라인 update/failure; 실제 iPhone Safari 및 홈 화면 PWA. 100/500/1000/4000 가상 데이터 성능은 별도 측정 후 기준 수립. 실제 사용자 데이터 사용 금지. 미실행은 NOT RUN. 신규 버전 배포 전 P0 안전 assertion 모두 PASS 및 실제 기기 gate 승인.

## 7. 추가 legacy 설정 조사 및 결과 증거
8b6726a/cac9a5f/ec5dcf6 기본값은 goal=10, exam='', r={}, days={}, session=null. 255ceb7/ec14f9d에서 introDone=false, visuals=true 추가. cd5e852/ff8132a/c78e5ab에서 target=990 포함. 조회한 8b6726a/255ceb7/ec14f9d의 세션 생성 및 answer/finish 형태는 V3.3.9와 동일. 누락된 target=990, introDone=false, visuals=true는 알려진 legacy 기본값으로 채우되 사용자가 명시한 값은 보존; examPeriod/examUnset은 존재하는 값 보존 및 부재를 미설정 metadata로 처리. 복원된 파일의 버전은 필드 집합만으로 단정하지 않는다. 기존 스키마 상세 이관 시험은 구현 후 별도 수행.
2026-12-01 Node v22.16.0, TZ=Asia/Seoul, VM + stub storage/render/alert/confirm; GitHub에서 읽은 index.html의 두 발췌(UTF-16 code unit 6087/226, FNV-1a 288dd2de/5f0e1f2c)를 로컬에 옮겨 checksum 일치 확인. tests/baseline.test.cjs 로컬 Git blob b52fcb86566f2266edbaf383c6a3f6c74eee7570과 GitHub blob 동일. 8 정상 PASS, 5 KNOWN 재현 PASS=안전성 FAIL, 예상 외 assertion FAIL 0. 전체 inline JS 및 SW/manifest 정적 검사, Playwright, CI, iPhone, QA-02 NOT RUN. 외부 네트워크 DNS 실패로 npm lockfile 생성 및 브라우저 설치 미수행; lockfile 검증 후 npm ci 전환 필요. Node 모의 시험은 실제 UI/브라우저의 검증이 아님.

## 8. ADR-002 확정 계약 (위 제안과 충돌 시 본 절 및 PROJECT_STATUS ADR-002 우선)
main 9da0b852c5346edc90176e77da75ffdcea678941. 기준 CI 46607319420의 baseline/browser job success 직접 조회. main 병합/시험 배포 금지. 신규 런타임은 개발 브랜치만.
- format STATE/BACKUP, schemaVersion=2, datasetVersion=legacy24-v1, appVersion=3.4.0; STATE revision nonnegative safe int, updatedAt canonical UTC ISO milliseconds, migration {sourceKey:"vocab990-v3",sourceDigest: null 또는 64 lowercase hex}. null은 legacy key 부재를 의미하며 추가/삭제도 충돌. BACKUP exportedAt, data만; 선택적 integrity 미구현(포함한 파일은 명시 거부). 복원에 외부 revision 미사용.
- data 필수 r/days/session/settings. settings 필수 goal,target,exam,introDone,visuals, 선택 examPeriod/examUnset; legacy 필수 goal,exam,r,days,session, 누락 target/introDone/visuals만 기본값. 소수 goal/invalid session은 원본 보존 후 해당 필드 변경/세션 종료에 명시 확인. 알려지지 않은 데이터는 자동 수정하지 않음. ID는 고정 매핑 및 현재 catalog에 존재; retired도 참조 유지. 세션 ids/picked 중복 금지, picked는 처리된 prefix의 순서 유지 부분집합; 종료 cursor는 임의 자동 전이 대신 명시 복구 가능. 스케줄러 기존 간격 유지.
- UTF-8 TextEncoder SHA-256: 정확한 legacy raw JS 문자열의 UTF-8 인코딩(짝 없는 surrogate는 U+FFFD로 대체되는 표준 동작); 비교 시 원문 문자열도 사용. 입력 최대 10 MiB UTF-8, 깊이 32, 값/키 토큰 200000 제한, escape 해석 후 duplicate key 및 위험 키 거부. 파일 한도는 quota 보장 아님. 큰/손상 raw 내보내기 유지.
- Web Locks exclusive, 잠금 획득 불가/미지원 시 쓰기 차단; authoritative raw 및 legacy raw 비교. snapshot 먼저, 단일 authoritative write/re-read, 이후에만 UI 확정. 실패/불확실 결과에서 재시도 전에 재조회, 후보와 원본 내보내기. storage 이벤트/foreground 및 모든 쓰기 전 검사. legacy lock 미참여의 경쟁 구간은 완전히 제거할 수 없음.
- legacy 출처 불명 외부 파일 자동 이관 금지, 수동 확인 및 preview 후 replace. snapshot 복구는 최신 원본 export/손실 안내/명시 확인 후. 실제 사용자 데이터 금지. 실제 iPhone 잠금 미지원 시 출시 차단.
- V3.3.9 기준 시험은 기존 SHA로 별도 유지, 신규 safety tests 독립. QA-02는 DATA-01/02 검증 후 진행. CI lockfile은 생성/검증 후 npm ci 전환, 미완료 명시.
