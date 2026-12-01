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


## UX-02 인수인계 — 2026-12-01 (KST)
- 상태: 진행 중(영상 미리보기 제작 단계). 후보 릴리스 V3.4.0은 00번의 통합 결정 전 확정하지 않는다.
- 전용 브랜치: `feature/ux-02-cinematic-opening`; 기준 main HEAD: `bedd619fdfd396139ca12c3ddf7d51afe77a07bc`; 안정 앱 V3.3.9.
- 제작 소스: [cinematic/VOCAB990_preview_gui.py](cinematic/VOCAB990_preview_gui.py), 등록 커밋 [d37cd4a](https://github.com/sowhatareyoudoing/vocab990/commit/d37cd4aeb22490462aa02ab870e3628aa7d08190). 기존 사용자 제공 파일과 blob SHA `f474df29a12a3f19b7138f01943555ddd3c22427` 일치 확인.
- 변경 범위: Blender 제작 스크립트 및 관리 문서만. index.html, sw.js, manifest, icon, 기존 W.id/저장 키/학습·복습 로직 변경하지 않음. main에 병합하지 않음.
- 제작 방식: 원본 SVG 로고 경로의 입체화, 좁은 빛 추적, 제한된 에너지 입자와 광학 bloom, 액체 및 마법진 없음. 480×432, 30fps, 90프레임, 무음 H.264 MP4 설정. 원본 SVG 및 완료 체크 유지.
- 검증: Python AST 구문 검사 PASS(제공 파일과 GitHub blob 동일). Blender 설치는 사용자 보고; 설치 버전 및 실제 bpy 실행/렌더 결과 NOT RUN. 렌더 이미지·영상 품질, iOS 재생, 파일 용량, 오프라인 및 fallback NOT RUN. 배포 변경 없음.
- 미해결: Blender 버전별 API 및 GPU 호환, 출력 파일의 색·크롭·부드러움, 마지막 영상 프레임과 기존 SVG의 위치/색상 연속성, 비디오 재생 실패/저전력/백그라운드/오프라인 시 fallback, 캐시 영향. 스크립트는 원본 장면 외 별도 장면을 만들므로 비어 있는 Blender 파일에서 실행 권장.
- 다음: 사용자 Windows Blender에서 저장된 .py 열기 → Alt+P → Ctrl+F12 → output의 MP4 제공. 결과 검토 후 최종 해상도와 인코딩 결정; 영상 승인 뒤 브랜치에서만 통합 및 테스트. 승인 전 main 유지.
- 롤백: 아직 main 변경 없음. 후보 브랜치 사용 중단만으로 기존 서비스 유지; 추후 통합 시 코드 롤백과 캐시 검증 필요.


## UX-02 미리보기 02 — THE AWAKENING (2026-12-01 KST)
- 1차 실제 사용자 렌더 수신: logo_preview_0001-0090.mp4, H.264, 480×432, 30fps, 90프레임, 3.000초, 84,297 bytes (ffprobe). 렌더 성공, 사용자 품질 미승인. 프레임 분석: 평면적인 윤곽 추적, 적은 공간감, 최종 로고에 작은 검은 점. 검은 점의 정확한 원인은 미확정.
- 2차 제작 소스: [cinematic/VOCAB990_awakening_v2.py](cinematic/VOCAB990_awakening_v2.py), 커밋 [25191bb](https://github.com/sowhatareyoudoing/vocab990/commit/25191bb1dce0f82fad82a1fe616a186a31bfd169), blob dd9863319f533099061fc36dc203b5d411eefcc0. 1차 스크립트 유지. V3.3.9 앱 및 학습 코드 미변경.
- 설계: 540×960 미리보기 / 1080×1920 최종 후보, 30fps, 135프레임(4.5초), H.264 무음. 6개 3D 수렴 궤적 및 얇은 이중 광원, 제한된 모트, 부분 반사광, 베벨 금속 재질→전체 라임 emission, 원근 카메라 정면 정착, 광학 bloom. 액체/반복 마법진 배제. 입자와 궤적의 수명 이후 hide_render 키프레임으로 제거. 외부 자산 없음.
- 검증: GitHub 재조회 소스 일치 및 정적 계약 10항목 PASS. Python 실제 문법 검사/Blender API 실행/2차 렌더/색상/시각 품질/아이폰/앱 통합 NOT RUN. 영화급 품질은 목표이며 달성 보장 없음.
- 다음: 사용자 Windows에서 새 .py 파일을 열고 Alt+P → Ctrl+F12 → output/awakening_preview_*.mp4 제출. 시각 승인 후 최종 해상도 결정. 기존 웰컴 타이핑은 3초에 시작하므로 4.5초 영상과의 타임라인 동기화는 통합 단계에서 검토한다. 전체 화면 프레임에서 기존 왼쪽 정렬 로고로 넘어가는 위치/크기/색상 연속성 미검증. 스킵·정적/SVG fallback·동작 줄이기·오프라인 검증 필요. main 병합 금지, 버전은 00번 총괄 결정.


## UX-02 시안 03 — CELESTIAL (2026-12-01 KST)
- 시안 02 실제 사용자 렌더: awakening_preview_0001-0135.mp4, H.264, 540×960, 30fps, 135프레임, 4.500초, 139550 bytes (ffprobe). 렌더 성공, 품질 미승인. 프레임에서 V가 회전하고 최종적으로 상하·좌우 반전(점이 왼쪽) 확인. 카메라의 track quaternion → Euler 키프레임 경로가 유력한 원인이나 실제 Blender 재현은 하지 않음.
- 시안 03 제작 소스: [cinematic/VOCAB990_celestial_v3.py](cinematic/VOCAB990_celestial_v3.py), 커밋 [389819e](https://github.com/sowhatareyoudoing/vocab990/commit/389819e81af50ee8d5e47d6dcfbe11e8ac385bef), blob 3ded50196566844852062c9351cf6c005bbdd35a. 기존 시안 01/02 보존. main 및 실행 파일/학습 데이터 미변경.
- 설계: 정방향 고정 카메라 (Euler 0,0,0), z축 전진만, 실제 카메라 투영을 6개 프레임에서 검사하는 실행 가드(아직 실행하지 않음). 원래 SVG 경로 보존. 노이즈 기반 3D 볼류메트릭 성운, 18개 이중 필라멘트, 120개 미세 모트, 조명·금속 베벨 반사광·광학 bloom, 짧은 광휘 후 정적 원본 라임 마크. 액체/반복 마법진 없음. 외부 자산 없음.
- 미리보기 720×1280, master4k 2160×3840, 30fps, 165프레임(5.5초), 무음 H.264. MODE 변경은 시안 승인 후. 4K는 제작 원본 목표이고 PWA 실제 배포는 용량·iPhone 호환 검증 후 다운스케일/인코딩 결정. 실제 렌더 성능·품질 미검증.
- 테스트: GitHub 재조회 및 소스 정적 계약 12개 PASS. Python 문법/Blender API/투영 가드 실제 실행/03 렌더/시각적 승인/4K 렌더/iOS NOT RUN. 영화급 품질 달성 주장 금지.
- 총괄 main ADR-001 확인: V3.4.0 우선 목표는 DATA/QA 안정화, UX-02는 선택 병행 시안. 이전 UX-02 문서의 V3.4.0 후보 표현은 릴리스 확정 아님. 앱 통합·SW 변경은 00번 조정 및 승인 전 금지. 브랜치 main과의 문서 차이 통합 시 충돌 검토.
- 다음: Windows에서 새 .py Alt+P, 마지막 165프레임 F12 정방향 확인 후 Ctrl+F12, output/celestial_preview_*.mp4 제출. 4K 렌더는 시안 승인 이후. 기존 SVG/체크 유지. 전체 영상→타이핑 타임라인과 PWA fallback, 파일 크기, 저전력/오프라인 검증 필요.
