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
