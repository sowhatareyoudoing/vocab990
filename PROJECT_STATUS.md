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


## UX-02 시안 03 실제 결과 — 2026-12-01
- 사용자 제출 celestial_preview_0001-0165.mp4: ffprobe H.264, 720×1280, 30fps, 165프레임, 5.5초, 878700 bytes. 렌더 성공; 추출한 8개 프레임에서 정방향 V와 오른쪽 점 확인. 투영 가드 자체 실행 로그는 미확인.
- 시각 승인 FAIL(사용자: 촌스러움). 프레임 검토: 화면 전반의 녹색 안개, 평행 네온 곡선, 상단 스포트라이트와 로고의 이질적 연결. 연출 문제로 4K 확대 보류.
- 다음 작업 권고: 전체 영상 재렌더 반복을 중단하고 정지 키프레임/아트디렉션 시안 우선 승인 후 움직임 제작. 기존 로고 방향/실루엣과 V3.3.9 보존. 시안 03 미채택, 신규 실행 코드·학습 데이터 변경 없음.


## UX-02 시안 04 — SIGNATURE EXPANSION (2026-12-01 KST)
- 사용자 추가 요구: 참고 영상의 막판 공간 확장감만 재해석, 기존 로고·색상·배열 복제 금지, 약 4초. 이전 3개 시각 승인 실패에 따라 전체 영상 반복 전에 핵심 구간 먼저 검토.
- 제작 소스: [cinematic/VOCAB990_signature_v4.py](cinematic/VOCAB990_signature_v4.py), 커밋 [6cb6cf9](https://github.com/sowhatareyoudoing/vocab990/commit/6cb6cf9bf6269bc9fc9656fbc1e0f83188c5530f), blob 1431693dfc401c4811fc38b6ca52e9cea9bb8d29. 기존 시안 보존.
- 전체 로고 영상 120프레임/30fps(4초): 암흑 0–0.7초, 응축 0.7–1.9초, 반사광 1.9–2.6초, 광막 좌우 확장 2.6–3.2초, 정착 3.2–4초. 앱 브랜드명과 기존 한글 타이핑은 영상 이후 연결 검토. 3개 UV 그라데이션·노이즈 마스크 기반 투명 발광 광막, 불투명도/크기/발광 키프레임, 정방향 카메라 전후 이동만. 전체 프레임 카메라 투영/프레이밍 가드 코드 추가(실행 미검증). 원본 V. 실루엣, #CCFF00, 검정 배경, 후반 정적 로고. 전체 안개·반복 선·액체 배제.
- 기본 MODE='climax': 79–120프레임(42프레임, 1.4초), 720×1280. 실행 직후 frame 87에서 F12 정지 시안; Ctrl+F12로 핵심 영상. MODE='preview': 1–120프레임 동일 해상도, 'master4k': 2160×3840 전체 4초. 실제 4K 및 PWA 배포 해상도 미확정.
- 검증: GitHub 소스 재조회 및 정적 계약 11개 PASS; 현재 main과 실행 파일 4개 blob 동일 PASS. Python 구문 실행, Blender API/투영 가드, 영상 품질/4K/iPhone 테스트 NOT RUN. 투명 광막의 실제 렌더링·밴딩·합성 및 마지막 프레임 색/크롭 검토 필요. 사용자가 시안을 승인하기 전 전체 및 4K 렌더 보류.
- 최신 main ADR-003 확인: P0 CI FAILURE, QA-02 미통과, 정식 배포 및 PR 병합 금지. UX-02 앱 통합 범위 아님. main/feature/data-safety 변경 없음. 이 브랜치의 영상 소스 및 관리 문서만 갱신. 버전은 00번 총괄 확정. 다음: F12 정지 이미지 또는 climax MP4를 검토하여 미감 승인 후 전체 영상 제작. 


## UX-02 시안 04 검토 및 시안 05 — PRISM (2026-12-01)
- 04 사용자 제출 signature_climax_0079-0120.mp4: 720×1280, 42프레임, 1.4초. 렌더 성공, 시각 승인 FAIL. 광막이 단순 수평 발광으로 표현됨. 4K/앱 통합 보류.
- 참고 영상의 마지막 구간 프레임을 재검토: 로고 접근 및 확대, 광섬유 형태가 화면을 채우는 공간적 전환. 그대로 복제하지 않고 V. 원본 실루엣과 라임/아이보리 계열 색으로 재해석.
- 05: Blender 재렌더 부담을 피하기 위한 로컬 절차적 영상 프리비주얼(NumPy/OpenCV + FFmpeg, 2D 재질 합성 및 3D 좌표 원근 투영, 물리 기반 3D 아님). 실제 MP4 제작 완료, 사용자 품질 승인 대기. 720×1280, 30fps, 120프레임, 4초, H.264, 무음, 2314116 bytes. 2.23초부터 로고 접근, 후반 원근 광섬유 확장, 3.4초부터 정방향 정적 로고. 2160폭 옵션은 소스에 존재하나 4K 미실행.
- 로컬 산출물 VOCAB990_prism_v5.py SHA256 c09020c4b128af54e3d6fa9b575aabaa3471e60ee188ed8688b1ea702cfca284; VOCAB990_prism_v5.mp4 SHA256 8be6dd628afe26161f2f8aab2e43052e1670d619f14343b5446cde8c561e8f77. 채팅에 제공; GitHub에는 이번 검토 기록만 등록, 영상 및 소스 파일 미등록. Python py_compile, 실제 렌더, ffprobe 규격, 8개 표본 프레임 확인 PASS. 시각 품질 승인 및 iOS/4K NOT RUN. 영화적 품질 달성 주장 금지. 기존 앱/학습 데이터 변경 없음. P0 우선 및 통합 승인 조건 유지.


## UX-02 PRISM 시안 05 사용자 평가 — 2026-12-01
- 사용자 평가: 이전보다 개선되었으나 여전히 수준 미달. 시각 승인 FAIL. 기존 로컬 MP4의 프레임 및 제작 소스를 재검토: 단순 주기적 표면 질감, 방사형 직선 중심의 워프, 확장 후 정적 로고 복귀의 이질감. 4초/720×1280/120프레임 규격은 재확인.
- 현재 실행 환경에는 Blender/bpy 미설치 확인. 단순 절차적 영상 재렌더 또는 4K 확대만으로 목표 품질을 보장할 수 없음. 다음 후보: 실제 재질/반사/조명 기반 아트디렉션과 핵심 정지 장면 먼저 검토, 이후 모션/확장 검증. 05 미채택, 06 미제작, 4K 및 앱 통합 보류. 기존 학습 및 앱 실행 코드 변경 없음.


## UX-02 시안 06 — APERTURE (2026-12-01)
- 크리스털/세리프 아트디렉션 시안 미승인. 사용자 요구: 기존 글씨체·로고 원형, #CCFF00 및 검정 유지, 금속/금빛 장식 제거, 마지막 확장, 4초.
- main index.html blob 28ef42c24a0cc85c1dcbdb11273db29b9e906684에서 정확한 SVG path/dot 및 시스템 폰트, font-weight 850, letter-spacing -0.9px, font-size clamp(25px,7vw,34px) 확인. 로컬 APERTURE 06은 원본 SVG raster mask의 광학적 확대와 연속 합성으로 실제 MP4 제작; Blender/Cycles 물리 기반 렌더 아님. 독립 HTML은 기존 wordmark CSS를 사용하며 영상 뒤에 표시, 실제 앱 레이아웃과 다른 중앙 정렬 시안. 미적 승인 대기.
- 산출물: VOCAB990_aperture_v6.py SHA256 67b25e547f734e3943370676608fef3f27b7933e62fed1073820ab23eb581668, VOCAB990_aperture_v6.mp4 SHA256 7424f951f28be9f2839893994a209341b5f109eafe5967640462502eb299b6bd (304611 bytes), VOCAB990_aperture_preview.html (내장 MP4), aperture_review.png. 채팅으로 제공. 이번 GitHub 변경은 관리 기록만. 영상은 720×1280, H.264 yuv420p, 30fps, 120프레임, 4초. Python 구문/실제 렌더/ffprobe/표본 프레임 방향 확인 PASS. Chromium set_content 독립 HTML 재생·재재생·동작 줄이기 PASS, 콘솔 pageerror 없음. file:// 탐색은 환경 관리자 정책으로 차단; 해당 방식 및 iOS/PWA/4K NOT RUN. 영화급 시각 품질 미검증. 기존 앱 및 학습 데이터 변경 없음; 통합은 00 승인 전 보류.


## UX-02 APERTURE 07 — 실행 스플래시 분리 (2026-12-01 KST)
- 사용자 승인 방향: 06 개선안에서 로고 확대 이후 원래 크기로 복귀하는 연출을 제거. 참고 영상의 속도/원근 확장 원리만 재해석. 4초 로고 영상은 앱 새 실행마다, 첨부 환영 화면(V3.3.9 원형 V./VOCAB 990/한글 두 문구/제작자/진행 표시/시작하기)은 온보딩 미완료 사용자에게만. 기존 사용자는 홈 및 기존 이어하기 기능 유지. 설정의 오프닝 다시 보기 기능은 보존. 사용자가 제출한 화면을 공개 저장소에 올리지 않음.
- 결정: PWA에서 새 문서 부팅당 1회. 단순 background 복귀/bfcache/학습 화면 전환에는 재생하지 않음(앱 재열기와 알림/앱 전환을 완전히 구분 불가, 사용자에게 명시). 브라우저 새로고침도 새 문서로 처리. S.introDone은 기존 값 그대로 읽기; 온보딩 중단 시 완료 전 환영 화면 유지. 실제 데이터 변경/새 저장 키 없음. 온보딩 첫 페이지의 기존 로고 애니메이션은 영상 도입 시 중복 제거하고 정적 기존 화면으로 진입하는 안; 실제 앱 적용 미실시.
- 새 로컬 영상 VOCAB990_launch_v7.mp4: 720×1280, H.264, 30fps, 120프레임, 4초, 555310 bytes, SHA256 a7ac0182ec2976bb79a148d41b59fac7cd7f3fe09fea77634c04306e53e2b9fc. 06 앞부분 유지 및 2.2초 이후 원본 SVG SDF 확대/광학 합성, 복귀 없이 검정으로 종료. 원근감은 절차적 가상 렌즈이며 실제 영화 스튜디오/Cycles 렌더 아님. 8개 표본 프레임 확인 및 ffprobe PASS. Python 제작 스크립트 VOCAB990_launch_v7.py SHA256 e3f0536b426c6592e302b89dd8ddbb6867dcce0e272d65dd086bd123947e2e7d. 4K 미제작.
- 독립 게이트 소스: cinematic/launch-gate.js, 커밋 4c14c19f8ae9cd52e69dfe2fbdc7f3cdda3c8b64, blob bf874278e5730688090f5f5538278f5ffbbd3e0f, 로컬 SHA256 2c456b171642c8d20f6fbd7c4016cadb79eddcbbe6db13760253198f896b5a8f. 한 번만 종료 콜백, ended/error/skip/동작 줄이기/5초 watchdog/숨김 시 종료, 무음 inline. 운영 진입점 미연결. 실제 서비스의 데이터 읽기 실패/복구 화면이 스플래시보다 우선해야 함.
- 독립 HTML VOCAB990_launch_flow_preview.html SHA256 2184fbae1b3af220379b6a2ed9ed4778cc26ef58473de1fdd1785cef544e572f. 영상 내장, 첨부 화면과 현행 CSS 기반 환영 화면 재현(실제 운영 앱과 동일 픽셀 검증 아님), 기존 사용자 모의 홈/목표 설정 목적지. Chromium set_content 390×844에서 영상 종료 최초/기존 사용자, 시작하기, 건너뛰기, 모의 autoplay 거부, reduced motion PASS 및 pageerror 없음. 실제 파일 열기/iPhone/PWA/오프라인/5초 timeout 및 실제 background NOT RUN. 테스트 초기 실패는 Playwright 번들 브라우저 미설치 및 잘못된 테스트 evaluate 표현식이며 시스템 Chromium과 수정한 테스트로 통과. 바이너리 및 독립 HTML/Python은 채팅 파일 제공, GitHub는 gate 소스와 관리 문서만 등록.
- main ADR-004: 데이터 안전 후보 CI 통과, 독립 실제 iPhone 시험 승인, 정식 배포/병합 미승인. 02는 main 및 feature/data-safety/운영 자산/학습 기록 무변경. 통합은 총괄 승인 후 최신 안정 코드 기준으로 boot gate와 영상 자산 digest/cache/실패 경로, iPhone autoplay/성능, 원래 UI/기록/업데이트/세션 회귀 검증. 07 미감 승인 대기.


## UX-02 APERTURE VIII — 확대 화질 및 카메라 안정성 (2026-12-01 KST)
- 07 사용자 평가: 확대 구간 저화질 및 흔들림 느낌, 시각 승인 보류. 07 실제 제작 소스 확인: 720×1280 거리 맵을 확대하며 절반 해상도에서 광학 계산 후 재확대, 시간차 10개 샘플 혼합, 확대 중심 ax/ay 동시 이동. 해당 설계가 저화질/불안정한 인상을 줄 수 있음.
- 08 로컬 시안: 원본 V. 다각형과 원형 점, 내부 광학 띠를 매 프레임 출력 해상도에서 벡터 좌표로 재투영/래스터화. 고정 중심 및 방향, 단조로운 확대, quintic easing, 시간차 중첩 없음. 저해상도는 부가적인 bloom에만 사용. 절차적 2D 투영이며 실제 3D 물리 렌더 아님. 4초 뒤 암전 유지, 최초/기존 사용자 독립 UI 유지. 첫 등장 조명/내부 띠의 미감도 일부 달라짐. 영화급 품질 및 사용자의 시각 승인 미확인.
- 산출물: VOCAB990_launch_v8.py SHA256 cfa05d31595eda21ab6efc270ff2904c699b0cc421bb0a7311c6729b197468b2, VOCAB990_launch_v8_fixed.mp4 SHA256 7163c92e6e029af38601d3821d8baac9c9830df0e7405826f1a8884f4e996a06 (10956723 bytes), VOCAB990_launch_flow_v8.html SHA256 bda2751d4c5dab9a632cd272c7a1012948543b4a8ef4d66eb6d32a42c4ee8c55. 1080×1920, H.264, 60fps, 240프레임, 4.000초. 렌더 실행 시간 제한으로 233프레임까지 완료 후 FFmpeg 검정 7프레임 추가 및 재인코딩. 완성본 ffprobe/전체 디코딩/8개 추출 프레임 확인 PASS. Python py_compile PASS. 원본 실행 타임아웃 기록 유지. HTML은 기존 독립 07 로직에 새 영상만 대체한 시안; 08 별도 실제 브라우저/PWA 테스트 및 4K 미실시. 확대 장면의 절차적 평행 띠 재질은 추가 미감 검토 필요. 현재 용량은 배포용으로 최적화하지 않았음. 채팅으로 제공, GitHub에는 관리 기록만 등록. 운영 앱/데이터 안전 브랜치/학습 데이터 미변경, 총괄 승인 후 통합 조건 유지.


## UX-02 ENGRAM IX — 고유 브랜드 모션 실험 (2026-12-01 KST)
- 08 사용자 평가: 확대 선명도 및 카메라 안정성 확인, 시각 완성도 추가 개선 필요. 넷플릭스 오프닝과 유사한 평행 띠/터널 방식의 독창성 및 권리 우려로 별도 ENGRAM 콘셉트 승인(영상 품질 승인 아님).
- 09: 기억 연결을 시각적 은유로 표현. 원본 V 경로/오른쪽 점, #CCFF00, 검정 유지. 점에서 시작하는 신호, 원형 내부 절차적 Delaunay 연결망 및 광입자, 원본 실루엣 형성, 점에서 시작하는 시간차 해체와 비균일 곡선 연결망 확장, 암전. 고정 카메라/중심, 프레임별 네이티브 좌표 계산, 평행 광섬유/터널 확대 및 외부 영상·음원·텍스처 미사용. 실제 뇌 모델/물리 기반 3D 렌더 아님. 독창성·법적 안전성을 보장하지 않음.
- 로컬 산출물: VOCAB990_engram_v9.py SHA256 23eb0e2d7fbeaa0b818c69c132d482454153817c56993fc99bfd3c1e5d1d739e, VOCAB990_engram_v9.mp4 SHA256 f65cbd7cf23ce4dc74f84afb3a8b5e492fdda54cefa0f2b2790e7b3ceb441a31 (1690632 bytes), VOCAB990_engram_flow_v9.html SHA256 0df85b21c1a3d7022c4b6306fa1dde97063f7729d76cd4a14c955ebc80b1c033. 채팅 제공, GitHub는 관리 기록만. 영상 H.264 1080×1920, 60fps, 240프레임, 4초, 무음. Python py_compile, 실제 전체 렌더, ffprobe, 전체 디코딩, 표본 9프레임/3.96초 완전 검정 확인. Chromium 독립 미리보기 최초/기존 사용자 ended, skip, reduced motion 통과, pageerror 0. 실제 iPhone/PWA/4K/법률 검토 및 사용자 미감 승인 NOT RUN.
- main 실행 파일 동일성: {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true}. 운영 앱 및 학습 데이터 미변경. ADR-004에 따른 총괄 통합/배포 승인 조건 유지. 09 후보 영상 미감 승인 후 4K 제작 원본 및 모바일 최적화 검토.


## UX-02 ENGRAM X — 마감 개선 및 4K 원본 (2026-12-01 KST)
- 09 사용자 승인: 독창성, 빛의 질감, 현 형태의 확장 순간 임팩트 합격. 구조 변경 없이 마감 품질만 개선 요청. 시각적 최종 영상/법률/배포 승인과는 구분.
- 10 제작: 09의 난수 seed, 149개 노드(점 포함), 285개 연결 및 원본 실루엣/확장 경로/타이밍/고정 카메라/4초/암전 보존. 곡선 샘플 6→17(4K), 해상도 비례 선 굵기, 3개 스케일 부동소수점 halo 계산, 노드별 광색 및 미세한 밝기 변화 조정, BT.709 H.264 CRF12 4K 원본. 별도 Lanczos 축소 H.264 CRF15 1080×1920 모바일 후보. 4K는 원본 영상 업스케일이 아니라 네이티브 2160×3840 기하 재렌더; 부가 halo는 저해상도에서 계산. 물리 기반 3D/10비트 마스터 아님.
- 산출물(채팅 제공, GitHub 바이너리/제작 소스 미등록): VOCAB990_engram_v10.py SHA256 288b46bb54609225f303e25b20e8e6446daf995d9957e9bcd49c87827e749209; VOCAB990_ENGRAM_X_4K.mp4 SHA256 a8da69e313007b2c5e7649cd121df0a08d572a33e1b6c63bd59680cea0587355 (6209686 bytes); VOCAB990_ENGRAM_X_mobile.mp4 SHA256 991b9896b78341bb17a1ecf82bf8edf37ad0b6fc6613630b947b001643b366cd (1698384 bytes); VOCAB990_ENGRAM_X_preview.html SHA256 cfae3f4f9ccf13659fac22b31df77482960f5052714875e0eb0fce3cf46f9a65; ENGRAM_IX_X_comparison.jpg. 두 MP4 60fps/240프레임/4.000초/무음, H.264 8-bit yuv420p. 
- 검증: py_compile PASS, 09/10의 기하 및 상태 배열 19개 np.array_equal, FPS/N 동일. 4K 렌더 exit 0 및 ffprobe, 모바일 변환 규격, 양쪽 전체 디코딩 PASS. 변환/디코딩 합친 명령 시간 제한 발생 후 개별 디코딩 재실행 PASS. 6개 시점 비교(모바일), 3.96초 완전 검정 확인. 독립 Chromium 390×844 set_content 최초 ended/시작하기/기존 ended/skip/reduced motion 및 pageerror 0. 실제 iPhone/4K 하드웨어 재생/오프라인/앱 통합/최종 미감 및 법률 검토 NOT RUN. 4K 원본 보관용, 모바일 버전 배포 후보이며 용량·성능 기준 승인 필요.
- 실행 파일 동일성 {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true}. main 및 feature/data-safety 무변경. ADR-004 총괄 통합 승인 조건 유지. 다음: 10 사용자 최종 확인, 실기기 및 자산 캐시/실패 경로 검토. 


## UX-02 ENGRAM XI — Final Polishing (2026-12-01 KST)
- 사용자 수정 확정: 형성 과정 정교화, 실색 V. 전환 제거(1안), 더 촘촘한 연결망, 더 큰 후반 확대 및 굵은 광선, 오리지널 사운드, 자연스러운 움직임. 기존 ENGRAM의 기억 연결 모티브, 고정 카메라, 4초/60fps, #CCFF00 및 원본 V. 경로, 암전 이후 최초 온보딩/기존 사용자 홈 유지.
- 구현: 437개 노드/1054개 연결(이전 149/285); 원본 V 다각형 내 불규칙 Delaunay 격자와 별도 원형 점 격자, 연결 그래프 최단경로 기반 활성화 및 연결선 성장, 연결 후 임시 교량 페이드, 최대 31배의 노드별 연속 확대 스케일, 폭 최대 75px(1080p 기준 핵심 설계값; 외곽 광층 별도), 5층 광선 몸체와 핵심광 및 다중 bloom. 실색 로고 채우기 없음. 확장 시작 2.42초 이후, 3.95초 이후 완전 검정. 기존 X보다 노드/경로 변경은 사용자 밀도 요청에 따른 의도적 변경. 점의 원형 연결망 및 음량/음색은 구현상 선택. 물리 기반 3D 렌더 아님.
- 음향: 외부 샘플/멜로디/음원 없이 절차적 합성(배음, 필터 노이즈, 짧은 스테레오 반향, 시간별 envelope), 48kHz 16-bit PCM stereo WAV, MP4 AAC stereo 256kbps 설정. FFmpeg ebur128 모바일 -17.0 LUFS, true peak -3.0dBFS. 실제 청감/음악적 만족도 미검증. 독립 HTML은 초기 무음, 사운드 토글 후 사용자 클릭으로 유음 재생, 유음 play 거부 시 무음 재시도 코드(거부 분기 실제 테스트 미수행). 실제 iOS 자동재생 보장 없음. 앱 설정 연결 미구현.
- 제작: 4K 네이티브 지오메트리 렌더 첫 실행 timeout, 유효 137프레임 복구; 나머지 35+35+33 프레임 분리 렌더 후 영상 concat 및 WAV mux. 실제 ffprobe 240프레임/60fps/4초, 프레임 PTS 0~3.983333초 및 최대 기준 편차 0.00000034초. 4K/모바일 전체 decode 무오류, 표본 11컷, 마지막 프레임 최대 픽셀값 0. 모바일은 Lanczos 1080p 축소. 영상 H.264 yuv420p/AAC stereo 48kHz, 양쪽 4초. 4K 13,235,324 bytes, 모바일 3,586,349 bytes. 기하 자체는 4K 계산, glow는 낮은 해상도 합성.
- 산출물(채팅 제공; GitHub에는 관리 기록만, 영상·제작 소스 미등록): VOCAB990_engram_v11.py SHA256 b806d4a5dbb84dba16ac649c38a9005a33c7079a6262c91a24fb38b79d129516; VOCAB990_ENGRAM_XI_4K.mp4 f8c4c91ebdad1fe8d9afd455e64e9e8c377af500bbec8217844d3da88e1eac88; mobile.mp4 56822b272be83ea2b31c01eff7d8635229b5c657275d83ff78e1ad3f90e99d94; sound.wav 5489926a5c4f984c369a907c13b764dc313a345e4def88a3b03ab0255a95086c; preview.html 10f400e8bcae59cc51c7a96659a242a13f03e13fc5956d34c324fc3d7bf69f9a; ENGRAM_XI_review.jpg.
- Python py_compile, 그래프 연결성 assertion, 렌더/규격/전체 decode, 프레임 PTS, Chromium 독립 시안 최초 ended/목표 화면/유음 replay media state/기존 ended/skip/reduced motion/pageerror 0 PASS. 실제 청감·최종 시각적 만족도·iPhone/PWA/오프라인/법적 검토·통합 NOT RUN. 실행 파일 동일성 {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true}. 기존 운영 앱 및 데이터 변경 없음. ADR-004 총괄 승인 전 통합/배포 금지.


## UX-02 ENGRAM XII — B안 (2026-12-01 KST)
- XI 사용자 피드백: 마침표 등장 합격, V의 fade-in 대신 실제 점 연결 성장, 상단 경계 밀집 및 찌그러짐 제거, B안(확대 없이 연결망 해체/확산), 사운드 전면 개편. 전체 4초/60fps, 원본 경로와 브랜드 및 암전 이후 온보딩/홈 분리 유지.
- 구현: XI 마침표의 좌표/타이밍/색/반경/연결/강도 관련 배열 11개 정확히 동일(np.array_equal); 새 전체 합성 및 소멸로 픽셀 동일성은 아님. V 368노드/909선, 마침표 22노드/49선, 별도 임시 연결 3개. V 최소 최근접 간격 XI 0.233211→XII 2.423638 SVG 단위, 상단(y<25) 0.436838→2.424835, 상단 중앙값 1.81565→2.70819. 전체 노드 437→390은 균일 간격을 우선한 구현 결정. 경계/내부 공동 거리 제약, Delaunay, 그래프 최단 경로 부모선 도착과 자식점 활성화 일치, 실제 선분 성장. 카메라 및 투영 배율 고정, 개별 이동/선 수축/시간차 해체로 확산, 실색 전환 없음. 빛의 최종 미감 및 실제 움직임 체감 사용자 검토 필요.
- 사운드: XI 음원 미사용, 독자적 모달 합성/화성 배음/절제된 공기음/스테레오 반향. 48kHz stereo WAV/AAC. 모바일 -17.1 LUFS / -4.0 dBTP 측정. 실제 청감 및 iOS 자동재생 미검증.
- 4K 네이티브 기하 렌더 타임아웃 후 200프레임 유효 부분 확인, 40프레임 별도 렌더 및 concat, 전체 240프레임/4초/60fps, PTS 최대 편차 0.000000334초, 4K/1080p 전체 디코딩 PASS, 마지막 max=0. 부가 halo 저해상도 합성, 실제 물리 3D 아님. 4K 3,786,873 bytes, 모바일 1,334,365 bytes. py_compile/그래프 연결성/부모선 도착 검증 PASS. Chromium 독립 HTML set_content 최초 ended/시작하기/유음 재생 media state/기존 ended/skip/reduced motion, pageerror 0. 미리보기 기존 XI 모의 UI 유지, 실제 PWA 연결 아님.
- 산출물(채팅 제공, GitHub 바이너리/렌더 소스 미등록): VOCAB990_engram_v12.py SHA256 266cb84a1b951feea5e196224868bdd711b55cd7888d9ea1b120509032a23663; VOCAB990_ENGRAM_XII_4K.mp4 21686fdb6924d93b405cf3097e10edea9faf69c3c1c4cb54799ac63a56823732; mobile.mp4 f134e5039fe79f8d279b300d062fbfc90c22abe126b59a36b49e4dad6e77b62d; sound.wav 4475bc203f5c760e3c9f8d6b1b298f00294d3506bc7cb654a7fcf084fba59d32; preview.html c4d0f7790be45aad7252187c52bb397b47ba3b3e26612d21b53645ad55512aa4; ENGRAM_XII_review.jpg.
- main 실행 파일 동일성 {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true}. 최신 main 총괄 문서(runtime freeze 및 UX-02 독립 유지) 확인. 기존 앱/학습 데이터/feature/data-safety 변경 없음. 최종 미감/청감/법률 검토/iPhone/PWA/오프라인/통합 NOT RUN. 총괄 승인 전 실제 통합 및 배포 금지.


## UX-02 ENGRAM XIII — 무테두리 연결망 및 소닉 로고 (2026-12-01 KST)
- XII 사용자 피드백: 억지 외곽 테두리 제거, 더 천천히 연결되어 V. 형성, 확대 제거, 기억에 남는 사운드. 마침표의 기존 승인 형성 방식과 고정 카메라/4초/60fps/검정·라임/실색 전환 없음 유지. 시각·청각 최종 승인 전.
- 구현: V 내부에만 최소 간격 2.65 SVG 단위의 불규칙 점 배치(실측 2.650448, 경계 최소 여유 0.717099). 외곽 전용 점/테두리 없음. V 235노드/599선, 기존 마침표 22노드/49선과 임시 교량 3개. XII 대비 밀도 감소는 자연스러운 간격과 내부 생성 우선의 구현 결정. 마침표 좌표/색/반경/연결/형성 관련 11개 배열 np.array_equal 확인; 합성 픽셀까지 동일하다는 뜻 아님. V 노드 활성화 0.64~2.68초, 마지막 선 완료 2.79595초, 부모선 도착/그래프 연결성 assertion, 3.31초 이후 국소 해체, 전역 배율·회전 변화 없음, 마지막 암전. 절차적 광학 합성, 물리 기반 3D 아님.
- 오리지널 4음 소닉 로고 A LUMEN/B MOMENTUM/C MEMORIA 자체 합성(48kHz 스테레오, 외부 샘플/음원 미사용), A 기본 채택은 비교용 임시 결정. 각각 -16.0/-15.9/-16.0 LUFS WAV, true peak -4.0/-4.0/-5.7 dBTP. A 모바일 AAC -16.0 LUFS/-4.0 dBTP. 기억에 남는지/실제 청감은 사용자 승인 필요.
- 4K 렌더 최초 timeout(203프레임 확보), 나머지 37프레임 렌더 후 concat 및 A 음향 mux. 2160×3840 및 1080×1920, 60fps/240프레임/4초/H.264 AAC 48kHz stereo. 양쪽 전체 decode 성공, 4K PTS 최대 편차 0.000000334초, 모바일 마지막 프레임 max=0, 표본 11컷 검토. 4K 기하 직접 계산, 부가 halo는 저해상도 합성. 독립 HTML은 A/B/C 선택 후 유음 재생, 최초/기존 사용자 모의 화면 분리. Chromium set_content 390×844 최초/기존 ended, 시작하기, A/B/C 재생 상태, skip, reduced motion, pageerror 0 PASS. iPhone/PWA/실제 청감/최종 미감/법률/오프라인/앱 통합 NOT RUN.
- 로컬 산출물(채팅 제공, 이 브랜치에는 관리 기록만 반영): VOCAB990_engram_v13.py SHA256 53ca8ec3cbb732bfe6845145a6df1d38b17ff60a60dc601a7d49609d0a6db34a; VOCAB990_ENGRAM_XIII_4K.mp4 2a41cc7a024cb5cdeea04ffd7011ae4f2acf015e168cc3a1cf88aab24593af0a; mobile.mp4 86c29ef86e6e68530600dabcb03704374711b74c343e5e2de43307dbd890d009; sound_A.wav 48cd6e02a7df1571cbbcbcbac31d5965c986d207ef0eefc9eebaca67735f9ee5; sound_B.wav 6d85c46f8db5a1c0143ecd045d565f8a96f05494469cf5ba2c25464acb2f0786; sound_C.wav 8dcc99fae53f08ec818f40d565a00f39ffbd7f9ced31c2fe159f0edfe819c422; preview.html ab7851f0e936ef36020d4ac067d2bccd0f633216dd5b3c1be3950dda4ac1d4c4; ENGRAM_XIII_review.jpg.
- main 최신 index blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc 확인. main이 기존 UX 실험 브랜치 생성 이후 진행되었으므로 이전 실행 파일 동일성 주장은 적용하지 않음. 이번 변경은 UX 실험 브랜치 문서만; 운영 앱/학습 데이터/다른 브랜치 수정 없음. 최종 통합 시 최신 안정 기준에서 총괄 승인 및 회귀 시험 필요.


## UX-02 ENGRAM XIV — Signature Resonance (2026-12-01)
- XIII 사운드 A/B/C 모두 사용자 미승인. 멜로디 대신 단일 비선율 공명 사건으로 변경, V 연결 과정 추가 감속 요청. XIII 원본 유지.
- XIV: V 점 활성화 .64–3.08초(기존 .64–2.68초, 2.04→2.44초, 약 19.6% 증가), 마지막 선 종료 3.233초, 첫 해체 3.346초. 전체 4초 유지로 완성 후 여운 구간 축소. 점 235/선 599, 마침표 22/49. XIII와 P/E 및 dot 관련 12개 배열 포함 총 14개 배열 np.array_equal 확인. 외곽 전용점/테두리, 실색, 카메라 확대/회전 없음. 분할 네이티브 4K 렌더 120+120 성공, 합성 후 모바일 Lanczos 축소. 물리 기반 3D 아님.
- 사운드: 외부 샘플/멜로디 없이 필터 노이즈, 연속 피치 변화, 연결 활성화 시점 기반 미세 신호, 3.12초 비화성 모드 공명, 스테레오 반향. 48kHz stereo WAV/AAC, 모바일 -18.4 LUFS, -4.4 dBTP. 실제 청감/기억성/법률 검토 미수행.
- 파일(채팅 제공; 영상과 제작 소스 GitHub 미등록): VOCAB990_engram_v14.py SHA256 88e7ed085f0c03ed448a3a54369ad66c2397cdca77ebbf0a146dba14d86cd86f; VOCAB990_ENGRAM_XIV_4K.mp4 c3e0c1cfb1538294aceed74c5936e115e4edc0588155b8a81af30238e49eab6c (2280855 bytes); mobile.mp4 86cb8c51db0f6830b79760e8b353239a51c1e7a8447277e9d5302267b3a697c8 (797287 bytes); sound.wav 7d1b56b2529b514563c958831c49eb970fa3b648307ce5d21b30d796748fa25a; preview.html c5c5aa0acdb1ccc4e24b3ae54ff64f9058049dcf002787036b8818808fd3cf83; ENGRAM_XIV_review.jpg. 영상 양쪽 H.264/AAC 60fps/240프레임/4초, 2160×3840 및 1080×1920, 전체 decode PASS, 모바일 PTS 최대 편차 3.333e-7초, 마지막 검정 max=0. Python 구문 및 인과적 연결 assertion PASS. 독립 Chromium set_content 최초 ended/목표 화면/유음 media state/기존 ended/skip/reduced motion/pageerror 0 PASS.
- main 최신 index blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc 확인(이전 V3.3.9과 동일하다고 간주하지 않음). 이번 작업은 UX-02 브랜치 관리 문서만 갱신, main 및 실제 앱 실행 파일·학습 데이터 미변경. 실제 iPhone/PWA/오프라인/시각 및 청감 승인/통합 NOT RUN. 운영 앱 적용은 총괄 승인 및 최신 안정 코드 기준 별도 시험 필요.


## UX-02 ENGRAM XV (2026-12-01)
- 사용자 요청: 연결 속도 추가 감속, 전체 5초 이하, 첨부 영상 음향 질감 참고. 첨부 음원 2.843333초 stereo 44.1kHz 분석: 초기 고역 성분에서 이후 저역 중심으로 이동. 원본 음원/샘플 직접 사용 없이 독자 합성. 실제 청감 및 유사성 사용자 평가 필요.
- V 활성화 .64–3.88초(3.24초, XIV 대비 32.8% 증가), 마지막 연결 4.028초, 해체 시작 4.246초, 4.86초 이후 검정. XIV P/E 및 마침표 11개 등 13개 배열 동일. 카메라/배율 유지. 전체 4.900초, 294프레임/60fps, 4K 네이티브 기하 계산(halo 저해상도 합성), 1080p Lanczos 축소. 초기 병렬 렌더 시간 제한으로 중단, 98+98+98 분할 재렌더 성공. 두 MP4 전체 디코딩 PASS, PTS 최대 편차 3.333e-7초, 마지막 black max=0. 음향 48kHz stereo, -17.9 LUFS/-4.3 dBTP.
- 독립 Chromium: 최초 경로 5초 watchdog timeout으로 이동(재측정 영상 currentTime 4.713/4.9초, 최초 완전 재생 FAIL); 기존 사용자 유음 ended, 목표 버튼, skip, reduced motion, pageerror=0 PASS. 5초 상한 우선하여 watchdog 유지, 실제 앱 적용 전 시작 지연/마지막 잔향 잘림 개선 필요. 실제 iPhone/PWA/청감/미감/통합 NOT RUN.
- 채팅 산출물: VOCAB990_engram_v15.py SHA256 6e7ad8543b7525bfaf388bee84ed9ff3cfadf73d385d509cbd1e61679e61d713; VOCAB990_ENGRAM_XV_4K.mp4 57f58d73f72115ac351214f19c9eb461203eb4e1fa4c253746bfdeaa9e1a6ca8 (2562519 bytes); mobile.mp4 c7838360eb5bbe97f056150c1619a40e764b20e1907e33ccc135f4f4cd43aae2 (936589 bytes); sound.wav 9ee0396df71c33cb8dcc7faffe4a5a3f4056143cb69fa84eb73c497d3ea812ab; preview.html 05a55774c072fa768c93e01aeea609c96df570ecff37aaf55a4b4a5d8dad75b8; ENGRAM_XV_review.jpg. 영상 및 제작 소스 GitHub 미등록. main index blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc 조회. 운영 앱 데이터/코드 미변경. 총괄 승인 후 별도 통합 검증 필요.


## UX-02 ENGRAM XV — Two-tone sound revision (2026-12-01)
- 사용자 피드백: XV 음향이 타악기 중심으로 들리며 참고 영상처럼 명확한 두 음(빰–밤) 필요. 실제 첨부 음원 재분석에서 0.5–1.2초 약 155/311Hz, 1.7–2.4초 약 130/261Hz 지속 성분 확인. 정확한 음표/음색 식별은 아님. 참고 음원 자체 미사용.
- 독자 합성: F3(174.614Hz) 2.30초 시작, B♭2(116.541Hz) 3.78초 시작, 각각 1.12/1.05초 지속, 배음과 스테레오 잔향, 타악기/노이즈 샘플 없음. 기본음 FFT 확인, 모바일 -15.4 LUFS/-3.5 dBTP. 청감/사용자 승인 미검증.
- 기존 XV 영상 스트림 copy, 4K/모바일 각각 스트림 SHA256 동일(9afb1fb10ec43a542b5bcb7ee1197d0a12183ea0a13165fb5287eee04f34e7a9 모바일, ccf51e100bd2315257767c65729cd9c108e15c80b8faba5521d98794b71f0241 4K). 전체 디코딩 PASS, 294프레임/60fps/4.900초, AAC 48kHz stereo. 산출물 VOCAB990_ENGRAM_XV_two_tone_{mobile,4K}.mp4 및 .wav, 제작 소스 VOCAB990_engram_XV_two_tone.py 채팅 제공. 기존 XV 보존. 앱/미리보기 HTML 미변경, 기존 5초 watchdog 이슈 미해결. 총괄 통합 승인 및 실기기/청감 검증 필요.


## UX-02 XV — 두 음 음정/음색 보완 (2026-12-01)
- 사용자: 두 음 구조는 적절하나 음이 이상함. 원본 참고 영상 음향 재분석(지속 성분 약 155/130Hz, 약 3반음). 이전 7반음 하강 대신 독자 합성 A(F3→D3, 3반음), B(E3→D3, 2반음). 타격/서브하모닉 제거, 안정된 기본음, 완만한 attack/release 및 상위 배음 스테레오 폭 조정. 참고 샘플 미사용. A/B 음량 -16.0 LUFS, true peak 각각 -8.5/-8.4 dBTP. WAV와 모바일 MP4 채팅 제공, 제작 소스 VOCAB990_XV_tone_refine.py 로컬 생성. 영상 stream SHA256 기존 XV와 동일(9afb1fb10ec43a542b5bcb7ee1197d0a12183ea0a13165fb5287eee04f34e7a9). 두 파일 4.900초/294프레임 H.264/AAC 48kHz stereo 전체 decode 무오류. 4K 신규 mux 및 실제 청감/사용자 승인/실기기 미실시. 운영 코드/학습 데이터 무변경. 기존 watchdog 문제 별도.


## UX-02 XV — Cinematic Duo (2026-12-01)
- 사용자: 기존 두 음은 맞으나 참고 영상보다 약하고 웅장하지 않음. 실제 첨부 MP4 음원 재추출 및 Welch 분석. 참고 두 번째 음 1.7–2.5초 80Hz 미만 에너지 79.5%, 이전 A안 3.7–4.7초 0.1% 미만. 참고 -14.7 LUFS/-1.5 dBTP. 기존 A안 -16 LUFS/-8.5 dBTP.
- 독자 합성 두 음 155.56349/130.81278Hz, 각각 2.12/3.52초 시작; 다층 배음, 옥타브 저역, 짧은 어택 및 합성 공간 반향. 참고 원본 샘플 미사용. 신규 WAV 두 번째 음 3.72–4.55초 80Hz 미만 비중 77.77%, 모바일 -14.3 LUFS/-2.0 dBTP. 실제 청감 미검증; 주파수 유사성이 품질/독창성/법적 안전성 보장 아님.
- VOCAB990_XV_cinematic_duo.py/.wav 및 _mobile.mp4/_4K.mp4 로컬 제작. 양쪽 H.264 294프레임/60fps/4.900초, AAC 48kHz stereo, 전체 decode 무오류. 기존 XV 영상 스트림 SHA256 양쪽 일치. 앱/HTML 및 기존 5초 watchdog 변경 없음. 사용자 승인 및 총괄 통합 승인 필요.


## UX-02 XV — 사용자 제공 원음 비교 (2026-12-01)
- 사용자: 이전 합성음의 음정은 수용 가능하나 웅장함 부족, 첨부 원음과 동일한 소리 요청. 사용자 제공 ScreenRecording_12-01-2026 22-02-34_1.mp4의 AAC 44.1kHz stereo를 PCM WAV로 추출, 음정/음색/속도/볼륨 변경 없이 기존 XV에 2초 지연 및 끝 패딩 후 비교용 AAC 재인코딩. 직접 합성한 신규 독자 음원 아님. 실제 청취 검증 불가. 원음 권리 관계 미확인으로 비공개 비교용에 한정하며 공개 저장소/배포 자산에는 포함하지 않음.
- 산출물 VOCAB990_reference_audio_extracted.wav 및 VOCAB990_XV_reference_comparison_{mobile,4K}.mp4 채팅 제공. 두 영상 4.900초/294프레임, AAC 44.1kHz stereo, 전체 decode PASS 및 기존 XV H.264 스트림 각각 SHA256 일치. 음원/영상 실제 파일 GitHub 미등록. 운영 코드, 기존 독자 합성 후보, 학습 데이터 미변경. 공개 사용 권한 및 총괄 통합 승인 미확인, 기존 watchdog 문제 유지.


## UX-02 XV — Extended Sound (2026-12-01)
- 사용자 제공 원음 유지 및 앞뒤 동일한 결의 음향 추가 요청. 원본 첨부 MP4 재디코딩 PCM과 기존 추출 WAV 샘플 완전 일치 확인. 원음의 앞부분 역잔향 기반 도입 0–1.55초, 원음 1.55–4.403197초, 후반 잔향 4.403197–4.9초. 18ms 진입/65ms 종료 crossfade 제외 원본 122166 stereo sample frames PCM 동일. 별도 음원 미사용, 원음 파생 편집이며 독자 음원 아님. WAV 44.1kHz stereo 4.9초, 모바일 -16.0 LUFS/-1.5 dBTP.
- 산출물 VOCAB990_XV_reference_extended.py/.wav 및 _mobile.mp4/_4K.mp4 채팅 제공. 기존 XV H.264 stream SHA256 각각 동일, 양쪽 294프레임/60fps/4.900초, AAC 44.1kHz stereo, 전체 decode 무오류. 실제 청감 및 사용자 승인 미검증. 원음 권리 미확인으로 비공개 비교용, 영상/음원 공개 저장소 미등록. 앱/학습 데이터 변경 없음. 기존 watchdog 및 실제 iPhone/통합 승인 미해결.


## UX-02 XV — Original Resonance (2026-12-01)
- 사용자 요청: 원음 편집본의 권리 위험 해소. 원본 녹음 및 파생 샘플은 배포 후보에서 제외하고 독립 합성 후보 제작. 기존 원음의 권리자/라이선스 및 법적 비침해 여부 미확인; 편집/피치 변경만으로 권리 해결 불가. 독립 합성도 비침해 보증 아님.
- 새 소스 VOCAB990_XV_original_resonance.py: 외부 음원 입력 없음, 자체 발진기·필터·랜덤 합성 잔향, G3→E3 (4반음), 1.72/3.23초 두 지속음, 별도 도입/여운, 전체 4.9초. 이전 참고 음원 직접 파생 아님. 제작 소스 SHA256 f7d48be652630eb253ff0012dee2f6c5fe52c735aaf7c1d12b69f3147ab2575d, WAV SHA256 11e4cb270fad8265e5febf55a4023030d3cfef31c814d26c964cc76562340913. 최초 측정 -8.6 LUFS로 과도한 음량, 5.7dB 낮춰 최종 모바일 -14.3 LUFS/-7.7 dBTP. 실제 청감 및 독창성 평가 미수행.
- VOCAB990_XV_original_resonance_{mobile,4K}.mp4: 294프레임/60fps/4.900초, H.264/AAC 48kHz stereo, 양쪽 전체 decode 및 XV 영상 스트림 해시 동일 확인. 소스와 영상 채팅 제공, 공개 저장소에는 관리 기록만. 원음 권리 미확인 후보 미등록 유지. 기존 운영 앱/학습 데이터/HTML 변경 없음. 총괄 승인, 기존 watchdog, 실제 iPhone 및 미감/청감/권리 검토 남음.


## UX-02 XV — Grand Resonance (2026-12-01)
- Original Resonance 사용자 긍정 평가 후 더 웅장한 음향 요청. 기존 독립 합성 소스 기준 G3/E3, 1.72/3.23초 onset 및 지속 길이 유지. 저역 옥타브, 5개 detune 보이스의 중역 배음, 부드러운 어택, 도입 상승층, 자체 합성 반향 강화. 외부 음원 및 참고 PCM 미사용. 초기 -9.8 LUFS 측정 후 2.7dB 감쇄, 최종 모바일 -12.5 LUFS/-5.6 dBTP. 청감/권리 검토 미수행.
- VOCAB990_XV_grand_resonance.py/.wav 및 _mobile.mp4/_4K.mp4 로컬 생성. 양쪽 294프레임/60fps/4.900초, H.264/AAC 48kHz stereo, 전체 decode 통과, 기존 영상 stream SHA256 모바일 9afb1fb10ec43a542b5bcb7ee1197d0a12183ea0a13165fb5287eee04f34e7a9 / 4K ccf51e100bd2315257767c65729cd9c108e15c80b8faba5521d98794b71f0241 동일. 기존 앱·학습 데이터 변경 없음. 실제 청감·iPhone·통합 미검증. 기존 watchdog 이슈 및 총괄 승인 조건 유지.


## UX-02 XV — Continuum (2026-12-01)
- Grand Resonance 대비 더 압도적인 음향, 두 음 사이 분절 완화, 시작 즉시 음악 요청. 기존 소스 재조회 및 독립 합성 유지(G3/E3, 1.72/3.23초 onset), 첫 음 지속 1.52→1.90초로 연장하여 두 음 약 0.39초 중첩. B 공통음 및 근음 교차 전환 기반의 지속 화성층, 도입 attack 0.68→0.028초, 중저역 앙상블 강화. 외부 음원 입력 없음. WAV RMS 0–0.1초 -63.4→-21.9 dBFS, 3.0–3.2초 -18.3→-10.6 dBFS. 초기 -8.8 LUFS 과도하여 2.4dB 감쇄, 최종 모바일 -11.2 LUFS/-5.2 dBTP. 실제 청감 미검증.
- 산출물 VOCAB990_XV_continuum.py SHA256 d063fbdb0cb763def6745093084d72b0e444aac05355c538beb79f1425d074d2, .wav 05a3bfd3da0dcfeffc1c44e508ebefa35543f29918fcf173cece01e2a9689284, _mobile.mp4 d5be1b4fe424353f070f50d2cab15315d10d0efa220a5842af369fef245d5de9, _4K.mp4 1afacab4b978e9fad08fd139c4223f4ea2a1385ad173b66ddd28231398e67679. py_compile, 양쪽 H.264/AAC 48kHz stereo 4.900초/294프레임 전체 decode PASS. 영상 스트림 Grand Resonance와 각각 동일. 운영 앱/데이터 및 기존 후보 변경 없음. 소스/영상 로컬, 관리 기록만 GitHub 반영. 기존 watchdog 이슈, 실제 iPhone/청감/권리/통합 검증 및 총괄 승인 남음.


## UX-02 XV — Majesty (2026-12-01)
- 사용자 요청: 첫 음 더 빠르게, 더욱 웅장한 음향. Continuum 실제 제작 소스/영상 확인 후 G3/E3 유지, 첫 onset 1.72→0.75초, 지속 1.90→2.90초, 두 번째 onset 3.23초 유지, 명목상 중첩 0.42초. 독립 합성 저음 옥타브/혼 계열 배음/화성 및 스테레오 잔향 강화, 기존 도입부 즉시 시작 유지. 외부 음원 입력 없음. 초기 -9.7 LUFS 측정 후 0.6dB 감쇄, 최종 모바일 -10.3 LUFS/-4.1 dBTP. 실제 청감 미검증.
- 산출물 VOCAB990_XV_majesty.py SHA256 882703fedeb7a8e2b2661efb25015a491e47a0e277f559b682928cb5d703e4c3; WAV 92a0e2bd015279cefdeb2fabd286b597641c014b2c44a3d2c2b7d204921a022e; 4K MP4 6ba2f69f264396d76e2d6bca2f5d28a5ea38e29d86ffddb3e91fb885fe53c05c; 모바일 MP4 ee5f8daa4e96f8db3243a2b3cc3b35ae41a25981bcb47a6cab6620d74c16f10f. 양쪽 4.900초/294프레임/60fps H.264 AAC 48kHz stereo, ffmpeg -xerror 전체 decode PASS. 영상 스트림 해시 기존 Continuum과 동일(모바일 9afb1fb10ec43a542b5bcb7ee1197d0a12183ea0a13165fb5287eee04f34e7a9, 4K ccf51e100bd2315257767c65729cd9c108e15c80b8faba5521d98794b71f0241). 기존 시안 보존. 운영 코드/데이터 변경 없음. 실제 청감/법적 검토/iPhone/통합 및 기존 watchdog 미해결.


## UX-02 XV — Apotheosis (2026-12-01)
- 사용자 요청: 첫 음 지속 단축, 두 번째 음 앞당김, 압도적 웅장함 강화. 실제 Majesty 소스/영상 확인 후 G3/E3, 첫 onset 0.75초 유지, 첫 지속 2.90→1.98초, 두 번째 onset 3.23→2.40초, 지속 1.67→2.50초, 명목 중첩 0.33초. 공통 화성 교차전환 2.13초 시작, 독립 합성 저역/중고역 팡파르 보강은 두 번째 음에 집중. 초반 도입 강화, 소프트 포화 감소, 최종 모바일 -9.9 LUFS/-1.7 dBTP; WAV 0–0.1초 RMS -22.89 dBFS, .9–1.5초 -12.46 dBFS, 2.8–3.2초 -8.80 dBFS. 초기 후보 -11.6 LUFS에서 도입 및 출력 조정. 실제 청감 미검증. 외부 음원 입력 없음.
- 산출물 VOCAB990_XV_apotheosis.py SHA256 45ad8926e0a6a3f628ad406b79653f61ea827925d0267ad1bc5aa703d92de254; WAV 4ff130f8bcdc70e3ec20f2c8dae7eceae257129b9621ca1e0b5af4280c0286bf; 4K MP4 14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388; 모바일 MP4 a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07. py_compile, 양쪽 H.264/AAC 48kHz stereo, 294프레임/60fps/4.900초, ffmpeg -xerror 전체 decode PASS, Majesty와 영상 스트림 SHA256 일치(모바일 9afb1fb10ec43a542b5bcb7ee1197d0a12183ea0a13165fb5287eee04f34e7a9, 4K ccf51e100bd2315257767c65729cd9c108e15c80b8faba5521d98794b71f0241). 기존 후보 보존, 앱/학습 데이터/HTML 미변경. 실제 청감/권리/iPhone/통합 및 기존 watchdog 미검증 또는 미해결. 공개 저장소에는 관리 문서만 반영.


## UX-02 — ENGRAM XV / APOTHEOSIS 최종 디자인 확정 (2026-12-01)
- 사용자 명시적 승인: ‘이걸로 확정해줘.’ 오프닝 영상 및 APOTHEOSIS 시그니처 사운드를 최종 디자인 기준으로 동결. 미감·청감은 사용자 승인, 독립 기술 검증과 구분. 별도 요청 없이는 영상/음향 변경 금지. 총괄 통합 승인 및 배포 승인과는 별개.
- 확정 파일: VOCAB990_XV_apotheosis_mobile.mp4 (935152 bytes, SHA256 a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07), VOCAB990_XV_apotheosis_4K.mp4 (2561082 bytes, 14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388), VOCAB990_XV_apotheosis.wav (940844 bytes, 4ff130f8bcdc70e3ec20f2c8dae7eceae257129b9621ca1e0b5af4280c0286bf), VOCAB990_XV_apotheosis.py (45ad8926e0a6a3f628ad406b79653f61ea827925d0267ad1bc5aa703d92de254), VOCAB990_engram_v15.py (6e7ad8543b7525bfaf388bee84ed9ff3cfadf73d385d509cbd1e61679e61d713). 기존 기록과 파일 해시 일치 재확인. 사용자 전달용 VOCAB990_APOTHEOSIS_FINAL.zip (4338913 bytes, dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025), JSON manifest 포함, ZIP CRC 및 추출 파일 SHA256 전수 일치. 바이너리/소스는 채팅 패키지에 보존, GitHub는 관리 문서만 갱신(연결 API는 UTF-8 텍스트 파일 쓰기 지원).
- 최종 규격: 4.900초/294프레임/60fps, 2160×3840 master 및 1080×1920 모바일, H.264/AAC stereo 48kHz, 첫 음 0.75초/두 번째 2.40초. 이전 전체 decode 및 stream 보존 PASS 유지; 이번은 해시/보존 검증이며 재렌더 아님. 외부 음원 미사용 독립 합성, 법적 비침해 보증 없음. 원음 파생 후보는 승인 대상에서 제외.
- 최신 main PROJECT_STATUS.md ADR-008에 따라 운영 파일 및 main 변경/배포 금지 유지. 남은 통합 게이트: 기존 5초 watchdog으로 4.713초에 끝난 사례 해결, iOS autoplay/무음 fallback, skip/reduced motion, 최초 및 재실행 흐름, 실제 iPhone/PWA/오프라인 및 데이터 안전 회귀. 실제 실기기 및 통합 미검증. 총괄에게 디자인 확정 보고 후 별도 승인 필요.


## UX-02 ADR-009 독립 통합 준비 — 4K 우선 / HOLD (2026-12-01)
- 총괄 최종 디자인 승인 및 추가 8.5 지시 확인. 최신 `workstreams/02-opening/INTEGRATION_TASK.md` feature branch blob 51c2e5a68250bd31df77148ed163488b23772619 직접 조회(main 동일 경로 404). ENGRAM XV/APOTHEOSIS 동결. ZIP SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025, CRC/manifest/5개 파일 원본 일치, MP4 2종 ffprobe/전체 ffmpeg -xerror decode 재시험 PASS. 재압축/재렌더/재합성 없음.
- `workstreams/02-opening/` 독립 gate.mjs, optional-media.mjs, mock.html, gate-test.mjs, verify-package.py, browser-test.py, media-browser-test.py, OPENING_INTEGRATION.md, REPORT.md 및 검증 로그 등 16개 텍스트 파일 실제 등록 후 fetch 및 로컬 Git blob SHA1 전수 일치 확인. 코드/로그 마지막 등록 commit 9bf6e91a69888261fbe65fcc9c486632f96bfa80. 실제 승인 MP4/WAV/제작 소스는 기존 보존 ZIP 및 채팅 패키지에만 보존. 공개 바이너리 등록 금지. 독립 실행 패키지 VOCAB990_UX02_INTEGRATION_HOLD.zip SHA256 efb348b0de600f9851ba987a7c3540b2c07e0c236268cd5ebbaa780295c7e0e4, CRC/내부 SHA256 전수 검증 PASS.
- 4K 우선, FHD 재생 전 대체, 정적 bootstrap base. 준비를 host 초기화와 병렬 수행, host-ready에서 기다리지 않음; 5초 단일 deadline, 이미 시작된 영상 재시작 금지. muted/playsinline, 허용된 제스처 및 1회 유음 거부→무음 재시도, skip/reduced motion/visibility/pagehide/중복/late promise 방어. optional cache full 200/길이/SHA256, sequential single decoder, Blob, reference Range 200/206/416 helper, 실제 SW 미변경.
- Node 22.16.0 18/18 PASS(실제 SHA/Response 및 모의 DOM/decoder/cache/network). Chromium 144.0.7559.96 HTTP 시험 15개 시나리오 진입 차단 ERR_BLOCKED_BY_ADMINISTRATOR, page-error 빈 결과 제외. WebKit binary 없음. 별도 실제 MP4 주입 standalone Chromium 2/4 PASS: 4K first frame 50.7ms, total294/dropped3, mediaTime4.9, deadline 5001.4ms FAIL(ended 없음); FHD 54.1ms, 294/4, ended 4982.7ms PASS; 유음 거부 주입 후 FHD muted retry 56.7ms, 294/11, deadline 5001.3ms FAIL; skip 320/375/390/430 layout PASS. 첫 standalone 결과 수집 DOM named-property 오류 수정 후 최종 4건. 실제 iPhone/오프라인 PWA/SW Range/메모리/운영 데이터 회귀/법적 검토 NOT RUN. 실제 watchdog 완전 해결 및 strict 5초 실시간 보장 아님, 4K 우선 후보 유지. 5초 상한을 늘리지 않음.
- 06 V3.4.1 안정화 및 운영 코드/학습 데이터/main 미변경. 현재 독립 구현 및 부분 검증 결과 총괄 검토 대기. 안정화 이후 별도 최신 stable base 선별 통합, 기존 feature 전체 merge 금지. 사용자 추가 미감 평가 불필요. 실제 기기 시험/공개 자산 등록/운영 통합/배포 별도 승인 전 HOLD.


## UX-02 ADR-021 — 오프닝 재생 안정성 집중 개선 (2026-12-02) / HOLD
- 최신 ADR021_OPENING_QA_TASK.md blob 2de8e6d41af6386213d505763b4486dee945ae4a 직접 확인. main V3.4.1 및 06 ui-3 QA 소스 읽기만, 원본 ENGRAM XV/APOTHEOSIS 동결, ZIP SHA256/CRC/manifest/5개 파일 전수 일치. 4K 우선, FHD 사전 대체, 정적 로고, 5초 상한 및 host 안전 진입 유지.
- 신규 gate-v2 준비 기준 HAVE_ENOUGH_DATA, 4K 준비 70% slot/FHD 잔여 budget, abort/cleanup, 단일 deadline 관측 보강. 기존 gate/시험/보고서 및 실패 기록 보존. 신규 독립 worker, Chromium/WebKit HTTP 시험, synthetic fixture generator 및 branch-only read-only Actions workflow 등록. 코드·workflow 기준 SHA 2f42e7f1a0f33a9d21572f8e0227746feda61e2f; gate-v2 blob b38e6ba9ad3f77588cae0b1fbeac02f2c4ff5c9e. 원본 및 synthetic 바이너리 공개 등록 없음. 파일 15개 신규 등록 및 로컬 Git blob 일치 확인.
- 실제 승인 원본 Node 기존 18/18+신규 23/23 = 41/41 PASS. 실제 Chromium 144 standalone 2회×4 = 8/8 PASS, 4K ended 4961.4ms 양회(294 total/0,1 dropped), FHD 및 audible-denial injected muted retry 각각 2회 정상 ended. HTTP/SW/iOS 아님. 이전 2 FAIL 보존. Synthetic FFmpeg 7.1.5 생성/ffprobe/full decode 및 별도 Node 41/41 PASS. 합성 영상 결과는 승인 디자인 성능 근거 아님.
- 실제 local HTTP Chromium ERR_BLOCKED_BY_ADMINISTRATOR, WebKit executable absent. Actions workflow 등록, 그러나 connector combined status [] 및 PR-only runs []/public API 접근 불가로 push 실행 ID/jobs/log 미확보. 실제 HTTP/WebKit/CI PASS 미확인, worker/cache/offline 브라우저 시험 미확인. apt ffmpeg 및 runner OS는 완전 버전 고정 아님(버전 로깅). 실제 iPhone/PWA/메모리/권리/운영 회귀 NOT RUN. 엄격 실시간 5초 및 모든 기기 완주 보장 아님. 06 안정화 이후 별도 승인 전 통합 HOLD.
- workstreams/02-opening/ADR021_REPORT.md, ADR021_INTEGRATION.md 및 실제 시험 로그 참조. 채팅 소스·증거 ZIP VOCAB990_ADR021_QA_HOLD.zip 33965 bytes SHA256 afd2df07a8f4201731a863c8c017ba1432ffaeec51eeefe32fd48b389a7d8972, CRC/manifest 검증 PASS, media 미포함. main/운영 코드/06 브랜치/공개 자산/배포 변경 없음.


## UX-02 ADR-021 후속 실제 HTTP QA (2026-12-02) / HOLD
- push Actions 직접 조회 및 job 원본 로그 확보. Run 46830959078 Chromium Node41/41 HTTP19/19, WebKit Node41/41 HTTP16/19. 후속 실제 origin socket outage 및 native reduced preference 시험으로 WebKit 동작 줄이기/FHD/4K 캐시 재생 PASS, worker 문제 잔존. 최종 candidate ffc5b5d30d5d537b546fa9179bfbedcb47333208 / run 46832518657 양 엔진 Node47/47 HTTP19/20 각각. Chromium FHD deadline 4999.4ms/mediaTime4.878885/35 dropped FAIL; WebKit after-reload cache not-full-200 FAIL, 정확 원인 미확정. Chromium SW Range 200/206/416/손상503 PASS. 합성 영상 실제 HTTP CI이며 승인 원본/iOS 아님.
- 실제 원본 ZIP·두 MP4 해시 재확인, 로컬 Node47/47, 기존 standalone 실제 원본 8/8은 역사적 증거. 신규 idle-only optional-cache-qa, 6 tests, independent diagnostic worker/HTTP v2, workflow source-only trigger. gate-v2 및 원본 manifest 변경 없음. 기존 시험/실패 기록 유지. ADR021_FOLLOWUP_REPORT.md 및 두 CI evidence log 참조. 운영 파일/main/06/자산/배포 변경 없음, 실제 iPhone/권리/통합 HOLD.


## UX-02 ADR-021 반복 재생·캐시 수명 진단 (2026-12-02) / HOLD
- 승인 ZIP/5파일 SHA256·CRC·manifest 재검증, 실제 원본 Node47/47, 추가 standalone Chromium 14/14(3×4 및 사용자 제스처 유음2; actual iOS/청취 아님). 원본/5초/4K 우선 동결. 실제 HTTP synthetic run 46833823789 SHA 043e1a2cf2d4f98d571c232ad49a2c1ce2871099: Chromium Node47/47 HTTP30/30, WebKit Node47/47 HTTP25/30. 양 엔진 반복 4K/FHD 각각3/3. WebKit 일반 reload에서 SW 없이 cache name은 남고 keys=[], hit=false 관측; controlled reload 재현, persistent prime 실패. 정확 원인/실기기 미확정. 5 실패 보존.
- 독립 IDB optional video candidate 94e3aa68de710bc10f5e44ddc6ce101d39ce91ae 별도 구현, learner DB 접근 없음. 7개 신규 실제 HTTP 시험, CI 46834721550 진행 중/결과 미확인. 기존 CacheStorage suite 유지. ADR021_REPEAT_REPORT.md 및 CI 로그 참조. 운영/main/06/공개 media/배포 변경 없음.


## UX-02 ADR-021 최종 독립 후보 검증 완료 (2026-12-02) / INTEGRATION HOLD
- 최종 검증 SHA 1459701b6080fe7cc5145d2161e05ead87d4d598, actual CI run 46844455274 completed success, Chromium job143333173431/WebKit job143333173808 각각 Node47/47 + HTTP gate29/29 + IDB7/7 = 83/83, 총166/166 실행 PASS(동일 Node 세트 반복). Synthetic 4.9s/60fps; 원본/iOS 아님. IDB 영상 전용 후보, 기존 CacheStorage 실패 보존. 실제 원본 최신 Node41/41, standalone2/4: 4K mediaTime4.778741 elapsed4999.6ms dropped12/292, FHD mediaTime4.650514 elapsed5007.3ms dropped19/283; 모두 deadline/nativeEnded false/finishCount1. muted retry/skip PASS. 최신 evidence ZIP SHA256 0bb89b945688fb6f256465d71fa0820893f5bcb48afbe56c5ea43c8fdf234b08 CRC+3파일 해시 확인. 5초 엄격 실시간/항상 완주 보장 아님. ADR021_FINAL_REPORT.md 및 FINAL_INTEGRATION, CI logs 참조. 독립 구현 종료/총괄 인계, 실제 iPhone/권리/운영 회귀/IDB 운영 채택 별도 승인. 원본·운영·main·06·배포 미변경.
