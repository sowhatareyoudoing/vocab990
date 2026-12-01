# PROJECT_STATUS — 개발 총괄 인수인계

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

## 현재 상태
앱 V3.3.9, main, 24개 샘플, 정적 PWA 기능형 프로토타입. 기준 HEAD 메시지: V3.3.9 refined light-traced logo, remove liquid effect and restore bold completion check.
확인한 파일: README, index.html, manifest.webmanifest, sw.js, icon.svg. 별도 테스트/패키지/데이터 파일 없음. 저장소 읽기/쓰기 권한 확인. 현행 구현은 PROJECT_SPEC/VOCAB_SCHEMA 참조.
구현: 4단계 온보딩, 목표 및 날짜 설정, SVG 오프닝/완료, 4팩, 스키밍/연상/회상, 단순 간격 반복, 검색·북마크·오답 필터, 발음, 재개, 집계, JSON 백업/복원, SW.
미구현: FSRS, 영구 ID, 데이터 스키마 버전/마이그레이션, 정교한 회상 로그/기억 모델, 검증된 대규모 DB, 동기화, 자동 테스트, Blender 영상.
검증 수준: 소스 정적 열람 및 Git 커밋 기록 확인. 배포 실제 버전·브라우저·iPhone 실행/성능·오프라인·데이터 복구는 이번 검토 미수행. 코드 존재는 테스트 통과 아님.

## 기술 리스크 / 미해결
| ID | 우선순위 | 근거 및 문제 |
|---|---|---|
| DATA-01 | P0 | W.id=배열 인덱스, artwork/collKo/concepts도 위치 참조. 순서 변경 시 기록 오연결 가능 |
| DATA-02 | P0 | restore는 r/days/goal만 검사, S 전체 대체. 스키마 버전/이관 부재, 저장 실패 alert만 |
| QA-01 | P0 | 자동 테스트 없음. answer가 마지막 카드의 증가한 i를 먼저 저장하고 finish에서 재저장; 중간 중단 시 경계값 세션 위험. 단계 종료 undo 미지원 |
| QA-02 | P0 | SW cache vocab990-v3-1과 UI V3.3.9 별도. network-first라 이름 차이 자체가 업데이트 실패를 입증하지 않음. 업데이트/오프라인 미검증 |
| ARCH-01 | P1 | 단일 64KB 규모 HTML, 중복 CSS 및 inline handler/innerHTML, 향후 대형 데이터 유지보수·입력 안전성 |
| LEARN-01/02/03 | P1 | 단순 간격, known 복습 제외, 오답 누적, 리뷰 이벤트/실측 기억률 없음. 복습 전량 세션에 부하 상한 없음 |
| VOC-01/02 | P1 | 24개, 난이도 임시, 출처·품질 검수 미기록; 4,000개 성능 미검증 |
| UX-01 | P2 | manifest/아이콘 구 팔레트, 분석 카드만 다크, 실기기 접근성 미확인 |
| UX-02 | P3 | Blender 등 고품질 영상은 실험 계획이며 소스에 없음 |

## 이번 변경 범위
관리 문서 9종만 작성/갱신. 실행 파일 4종(index.html, sw.js, manifest.webmanifest, icon.svg)은 변경하지 않는 범위로 정의. 앱 버전/학습 키 유지. 실제 커밋/파일 동일성은 커밋 diff 및 tree로 확인할 것(이 문서 내에서 아직 수행된 미래 검증으로 주장하지 않음).

## 다음 작업 (권장)
DATA-01 및 DATA-02 설계와 QA-01 기준 테스트를 우선. 기존 24 ID 매핑 고정, 상태/세션 백업 fixtures 구축 후 이관 구현. UX-02는 분리 실험 가능. 자세한 순서 ROADMAP.

## 채팅/작업 인수인계 규칙
다른 채팅은 최신 main HEAD와 PROJECT_STATUS/PROJECT_SPEC/ROADMAP을 먼저 읽고 영역별 명세를 확인한다. 변경 전 관련 실제 소스 재조회. 완료 시 다음 형식으로 이 문서를 갱신:
- 작업 ID / 목적 / 기준 SHA 및 결과 SHA(자기 참조가 불가한 문서 커밋은 PR 또는 후속 기록)
- 변경 파일 / 앱 및 스키마 버전 / 데이터 영향 및 백업
- 실제 완료 기능 / 미완료 / 결정과 근거
- 테스트 유형별 결과(PASS/FAIL/NOT RUN), 환경·증거
- 남은 리스크 / 다음 작업 / 롤백 방법
작업 상태는 ROADMAP과 CHANGELOG에도 반영. 채팅 기억을 사실 근거로 사용하지 말고 GitHub 최신 기록과 비교. 동시에 작업하는 경우 브랜치/작업 ID 분리 및 충돌 확인.


## 채팅방별 업무 분장 및 다음 작업 (2026-12-01)
사용자가 지정한 채팅방 분장을 적용한다. 상태는 실제 진행 보고를 기준으로 갱신하며 별도 채팅의 작업을 자동 감지하지 않는다.

| 채팅방 | 담당 | 현재 지시 |
|---|---|---|
| 00. 개발 총괄 및 로드맵 | 범위, 우선순위, 버전, 통합 | 관리 체계 운영 |
| 01. UI·UX 디자인 | 화면 및 인터페이스 | 대기, 설계 병행 가능 |
| 02. 오프닝 및 애니메이션 | UX-02, Blender 시네마틱 제작 | 작업 진행, 별도 브랜치 |
| 03. 학습 시스템·FSRS | LEARN-01/02/03 | P0 데이터 계약 이후 구현 |
| 04. TOEIC 단어 데이터베이스 | VOC-01/02 | 고유 ID·스키마 안정화 후 확장 |
| 05. 삽화·연상 자료 | 학습 시각 자료 | 의미/ID 계약 확정 후 제작 |
| 06. 오류 수정 및 최적화 | DATA-01/02, QA-01/02, ARCH-01 | 다음 신규 채팅 착수 |

02번은 Blender 설치 여부 확인 후 로고 시안·렌더 샘플을 제작하고 iPhone 재생, 스킵, 정적/SVG fallback, reduced motion, 오프라인, 파일 크기·로딩을 검토한다. 기존 V3.3.9 오프닝 및 굵은 체크를 보존하고 학습/저장 로직은 변경하지 않는다. 실제 앱 통합은 별도 브랜치에서 검토한다.
06번은 우선 최신 코드·기존 24개 ID 매핑·백업/복원·세션 경계의 위험을 분석하고 테스트 및 마이그레이션 설계를 작성한다. 실행 변경은 00번의 범위 조정 후 진행. 02와 06에서 공유 index.html을 동시에 main에 직접 수정하지 않는다. 각각 최신 main을 기준으로 브랜치를 만들고, 통합 전 최신 변경과 충돌을 확인한다.
통합 순서와 릴리스 번호는 00번에서 결정한다. 각 채팅은 작업 결과를 이 문서와 CHANGELOG에 기록한다. 실제 기기 검증은 사용자 수행 결과와 코드/모의 테스트를 구분한다.

## 총괄 승인 ADR-001 — DATA-01/02, QA-01/02 (2026-12-01)
06번 초기 분석 보고서 접수 및 조건부 승인. 분석 기준 main bedd619fdfd396139ca12c3ddf7d51afe77a07bc; V3.3.9 실행 기준 c78e5ab. 현행 main과 기존 버전 비교에서 9개 관리 문서 외 변경 없음 확인. 실제 사용자 손상 사례나 런타임 테스트 통과는 확인되지 않음.
- 네 과제 P0 유지. 영구 ID v000001~v000024 및 VOCAB_SCHEMA의 기존 0~23 대응을 승인(현재 카탈로그 기준). 향후 ID는 중앙 할당, 재사용 금지, 브랜치 충돌 검사. 구버전 전체의 배열 순서/ID 이력은 06번이 확인할 것. 출처가 불명확하고 매핑이 확정되지 않는 백업은 자동 이관 금지.
- DATA_SAFETY_SPEC.md 신규 작성 승인. 스키마/백업 포맷은 원칙 승인, 세부 필드 및 신규 저장 키는 명세 검토 후 확정. 앱·학습 상태 스키마·카탈로그·캐시 버전 분리. 원본 보존, 검증 후 전환, 멱등, 실패 시 무변경, 롤백/재진입/구버전 동시 실행 정책 필수. 읽기 실패를 빈 데이터로 취급해 덮어쓰지 않음. 새 학습 기록을 잃는 자동 구버전 복귀 금지. 무결성 해시는 인증이나 입력 검증의 대체가 아님.
- Node.js 내장 테스트 러너, Playwright, GitHub Actions 기반 QA-01 승인. 버전 고정, 최소 권한 및 비용 확인, 가짜 테스트 데이터만 사용. 실제 사용자 백업 커밋 금지. V3.3.9의 기존 동작 기준 테스트와 재현 가능한 결함 테스트를 구현 전에 구축. 실패가 예상되는 결함 테스트와 실제 회귀 실패를 구분.
- 06번 브랜치 feature/data-safety 승인. 현재 승인 범위는 상세 명세·테스트 기반/fixtures·CI 구성(기존 앱 실행 파일 무변경)까지. 실행 코드 및 마이그레이션 활성화는 00번 후속 승인 후. DATA-01/02는 동시에 안전하게 활성화; 단일 논리 저장, 세션 경계, 실패·다중 실행, 구버전 SW 및 신규 저장소 충돌을 검증.
- QA-02는 06번 담당. 02번 실제 브랜치 feature/ux-02-cinematic-opening (검토 시 df7a445a)에는 현재 Python 시안 및 관리 문서 변경이 확인됨; 앱 통합은 아직 확인되지 않음. 02번은 시안 및 영상 제작 계속, 저장·ID·SW 변경은 협의. index.html 및 SW 통합은 00번 조정. main 우선 통합은 데이터 보호, 오프닝은 후속 별도 검토. PWA 시험은 실제 서비스와 격리된 origin/프로필 사용(동일 origin 내 경로만 다른 경우 localStorage 격리 아님).
- 차기 안정 목표 V3.4.0(확정 배포 아님): P0 데이터/QA 안정화. Blender 포함 필수 아님. main V3.3.9 유지. IndexedDB 전환과 ARCH-01 대규모 분리는 성능 검토 및 P0 이후. FSRS 및 실제 4,000개 확장은 P0 통과 이후.
- 배포 게이트: 데이터/ID/설정/세션/복습 기록 보존, 잘못된 백업 거부, 저장 실패 안전, 이전 버전 업데이트·오프라인, 자동 및 실제 iPhone Safari/홈 화면 PWA 검증. 미수행 항목은 통과 아님. 실제 기기 검증 방법은 별도 시험 배포 후 결정.
다음 보고: DATA_SAFETY_SPEC.md, 구버전 ID 매핑 조사 근거, 테스트 구조 및 기준/실패 재현 결과, 작업 SHA/변경 목록, 미해결 의사결정, 구현 승인 요청. 이 승인 기록 자체는 앱 실행 코드 변경이나 테스트 실행이 아니다.

## 06번 ADR-001 후속 — 상세 설계 및 QA 기반 (2026-12-01)
기준 main 5b46944812e70c44e47ddd668f1c4fb5f1616eb5, 실행 기준 c78e5ab. feature/data-safety 전용. DATA_SAFETY_SPEC.md(최신 명세 커밋 6db15cb63ab76b9ccd358cdda792a053ba4ddc06), tests/baseline.test.cjs(0322d037), package.json, tests/browser.test.cjs, tests/check-syntax.cjs, .github/workflows/qa.yml, .gitignore 추가. README/VOCAB_SCHEMA/TEST_CHECKLIST/ROADMAP/CHANGELOG/본 문서 갱신. 앱 실행 파일·데이터 키·버전·오프닝 무변경, main 병합 없음. 실제 사용자 기록 사용 없음.
ID 조사: 최초 preview 8b6726a~c78e5ab 17개 커밋의 24개 표제어 순서/배열 ID/저장 키 동일. 최초 a521fd8의 index.html 404; 미확인 외부 백업 자동 이관 금지. 일부 버전 설정 기본값 차이 확인, 명세에 반영.
검증: Node 22.16.0, 고정 시간/TZ=Asia/Seoul, 실제 코드 두 발췌 checksum 일치 후 VM 테스트; 정상 PASS 8/8, 기존 KNOWN 결함 재현 5/5(안전성 FAIL 5), 예상 외 실패 0. GitHub 테스트 blob b52fcb86566f2266edbaf383c6a3f6c74eee7570과 로컬 일치. 전체 JS/SW/manifest 및 Playwright/CI/실제 iPhone/PWA update NOT RUN. DNS 제한으로 npm 의존 설치/lockfile 생성 미수행; workflow push 실행 결과 미확인. NODE/Playwright 직접 버전 고정 및 CI read-only 권한; npm ci 전환/CI 결과 확인 필수.
다음 승인 요청: DATA_SAFETY_SPEC 상세 신규 키/스키마/legacy 기본값 및 출처 불명 백업 정책, Web Locks 미지원 읽기 전용 제안, revision·snapshot·구버전 쓰기 탐지·롤백 및 해시 규격. 승인 후 DATA-01/02 동시 구현, 5개 결함 재현을 안전성 assertion으로 전환, 전이/실패/다중 실행 검증, QA-02, iPhone 실제 시험. V3.4.0은 목표로 유지. DATA/QA P0 미완료, 릴리스 금지. 변경 최종 SHA는 브랜치 이력에서 확인(문서 자신의 커밋 SHA 자기 참조 불가).
