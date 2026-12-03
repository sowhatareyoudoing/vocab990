# v0.5.1-alpha.1 독립 이관·복구 계약

## 쓰기 권한과 상태 전이

| 현재 상태 | 요청 / 증거 | 다음 상태와 허용 효과 |
|---|---|---|
| 원본 권한 | 정확한 V3.4.1 쓰기 lock 획득, 유효한 raw·prev·legacy 및 catalog | 동결 엔진의 strict readwrite transaction으로 source·guard·cards·revision 0을 함께 stage. 원본 키는 읽기만 한다. |
| 준비 응답 유실 | 같은 바이트와 catalog로 prepare 반복 | 검증된 동일 sourceHash·원본 revision을 돌려준다. 원본이나 catalog가 달라졌으면 중단한다. |
| 준비 완료 | 새 연결에서 원본·전체 snapshot·단계·revision 재검증 | 원본 일치 시 HOLD_LEGACY_WRITER. 원본 누락·변경 시 HOLD_SOURCE_CHANGED. 양쪽 모두 학습 쓰기 권한 없음. |
| 준비 기록만 존재 | 명시적으로 sourceHash를 지정해 exportPrepared | 읽기 전용 구조 증거와 전체 SHA-256을 얻는다. 현재 원본의 존재나 일치를 가장하지 않는다. |
| 별도 복구 공간 | 기록한 digest와 package가 일치하고 전체 snapshot 검증 성공 | 처음 한 번 strict transaction으로 보관한다. 같은 바이트·digest의 중복은 무효과, 다른 자료로 점유된 대상은 거부한다. |
| 활성화 요청 | 모든 구 writer와 재진입 경로 폐쇄를 증명하지 못함 | 전이 보류. 후보 공개 API에는 active 전이나 학습 append가 없다. |

기존 원본은 준비 전후 계속 authoritative하다. IDB의 commit 완료는 원본 localStorage의 영속화를 확인하지 않는다. strict durability는 브라우저가 보고한 조건이며 물리 전원 손실을 보장하지 않는다. 원본이 사라지면 유일한 현재 쓰기 권한을 결정할 수 없어 양쪽에서 쓰기를 재개하는 정책을 제공하지 않는다. 정상 close는 경계 비교용 시험 조건이다.

V3.4.1 writer는 매 commit 시 기존 Web Lock을 얻고 이전 revision과 raw·prev·legacy를 검사하지만 Phase 4 표식을 읽지 않는다. 새 후보도 준비 동안 같은 lock을 사용한다. 잠금을 반납한 뒤 살아 있던 이전 탭은 revision 7에서 8로 정상 쓸 수 있었다. 현재 탭 목록이나 일시적인 lock 획득을 영구 폐쇄의 증거로 사용할 수 없다. 후보는 별도 퇴역 표식을 쓰지 않는다.

## 활성화를 열기 위한 조건

향후 총괄이 지원할 클라이언트 및 기존 설치의 퇴역 경로를 승인하고, 열린 탭·구 오프라인 캐시·재실행을 포함해 이전 writer가 새 세대에서 실제로 쓸 수 없음을 검증해야 한다. 그때 정확한 sourceHash·catalog·원본 revision·writer 세대를 묶은 증거를 보존하고, 명시적 활성화가 authoritative IDB 안에서만 expected revision CAS와 함께 커밋되도록 검토한다. Phase 4의 새 후보는 이 조건을 충족하지 못한다.

활성화 후의 기존 동결 엔진은 eventId·정규화한 payload·expected revision을 사용한다. 응답이 불확실하면 새 연결에서 전체 guard 및 revision을 재검증하고 동일 eventId와 동일 payload만 재시도한다. 이미 반영되었으면 중복 응답, 같은 ID에 다른 payload 또는 오래된 revision이면 거부한다. 분기된 두 기록을 합치거나 과거 기억·grade를 생성하지 않는다.

## 명시적 복구 경계

준비 증거는 원본 raw·prev·legacy, catalog, 파생 카드, 메타데이터와 빈 journal을 포함한다. 별도 loopback origin의 보관소는 외부에서 기록한 SHA-256, 내부 canonical payload digest, 형식·버전·새로 계산한 snapshot, staged/revision 0을 검사한다. 가져온 뒤 바이트 전체를 재조회한다. 보관은 구 저장 슬롯이나 운영 키를 변경하지 않는다. digest는 무결성 확인용이며 사용자 신원 인증 수단이 아니다.

이미 active였던 역사적 합성 백업은 동결된 explicit-rescue-import 절차로 별도 빈 프로필에서만 확인한다. 원 장애 프로필과 준비 단계의 보관소를 덮어쓰지 않는다. 이 경로에서 발생한 중복 억제와 다음 revision 전이가 신규 이관 장애의 판정을 바꾸지 않는다.

## WebKit 대안의 경계

시험용 worker에 고정 HTML 및 fixture script를 포함했다. 동일 origin의 정확한 GET 두 경로에서만 응답하고 학습 자료는 포함하지 않는다. 서버를 종료하고 프로필을 재실행한 뒤 응답 출처, 두 자산의 바이트 해시, IDB 준비 증거, 페이지·worker CacheStorage를 각각 검증한다. 네트워크 에뮬레이션은 별도 프로필에서 시험한다. 내장 바이트로 문서가 열려도 캐시 검증 실패는 유지한다. 운영 SW와 iPhone 설치 동작은 대상 밖이다.
