# CHANGELOG

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

기준 저장소 커밋 메시지에서 정리한 이력. 과거 버전별 동작을 재실행 검증한 것은 아님. 실제 날짜가 확인되지 않은 과거 항목에는 날짜를 추정하지 않는다.

## Unreleased — 문서 관리 체계 (2026-12-01)
- README 보강 및 명세, 디자인, 로드맵, 이력, 학습과학, 데이터 스키마, 테스트, 현황 문서 추가.
- 앱 실행 파일, SW, manifest, 아이콘, 단어 ID 및 저장 키 변경 없음. 런타임 버전 V3.3.9 유지.

## V3.3.9 — c78e5ab
- 절제된 light-traced 로고, 액체 효과 제거, 두꺼운 완료 체크 복원.
## V3.3.8 — 8dd2b2d
- 기하학적 로고 효과 및 순차 완료 애니메이션.
## V3.3.7 — c28d68c
- 스파크 및 불규칙 액체 채움 실험(이후 제거).
## V3.3.6 — 40d1752
- SVG 윤곽선 및 상승 채움, 전환 개선.
## V3.3.5 — 8453a27
- 경과 시간 기반 한글 타이핑 및 로고 공개.
## V3.3.4 — 7ecd155
- 순차 웰컴 타이핑.
## V3.3.3 — ff8132a
- 목표 라벨, 카드 미리보기, 강조색.
## V3.3.2 — cd5e852
- 고대비 팔레트, 제작자 표시, 전환, 목표 점수 편집.
## V3.3.1 — ec14f9d
- 온보딩 전환, 시험일 프리셋, 실시간 카드 미리보기.
## V3.3 — 255ceb7
- 첫 실행 온보딩, 통합 카드, 정답 숨김 스키밍.
## V3.2 — 986978a / ec5dcf6
- 블랙 대비, 표제어 검색, 버전 라벨.
## V3 초기 — 8b6726a / 021d5e8 / 7a472fd / 7255188 / cac9a5f
- 어휘 미리보기, PWA manifest/아이콘/SW, 24개 벡터 삽화와 모바일 UI.
## 최초 커밋 — a521fd8
- 저장소 초기화.

향후 형식: 버전/날짜, Added/Changed/Fixed/Data migration/Tests/Known issues, 커밋 또는 PR. 문서만 변경 시 런타임 버전 유지.


## Unreleased — UX-02 시네마틱 제작 준비 (2026-12-01, feature branch)
- Added: `cinematic/VOCAB990_preview_gui.py`, 기존 GUI 제작 스크립트의 버전 관리(커밋 [d37cd4a](https://github.com/sowhatareyoudoing/vocab990/commit/d37cd4aeb22490462aa02ab870e3628aa7d08190)).
- Scope: 별도 브랜치에서 제작 및 관리 문서만 변경. V3.3.9 앱 실행 및 학습 데이터 변경 없음. V3.4.0은 후보이며 배포하지 않음.
- Tests: Python AST 문법 및 제공 파일/GitHub blob 일치 PASS. Blender 실제 실행·렌더링·영상 품질·iOS·오프라인·fallback NOT RUN.
- Known issues: Blender 설치 버전/실행 호환성 확인, MP4 제출과 품질 승인, 앱 통합 및 실기기 검증 필요.


## Unreleased — UX-02 THE AWAKENING preview 02 (2026-12-01)
- 1차 사용자 렌더 성공(3초, H.264, 480×432, 90프레임), 시각 품질 미승인.
- Added: `cinematic/VOCAB990_awakening_v2.py` ([25191bb](https://github.com/sowhatareyoudoing/vocab990/commit/25191bb1dce0f82fad82a1fe616a186a31bfd169)). 4.5초 세로형 3D 수렴 및 금속 반사광/라임 정착 시안. 1차 보존. 앱 버전 V3.3.9 및 학습 데이터 변경 없음.
- Tests: 소스 재조회 및 정적 계약 10개 PASS. Python 문법 검사 및 2차 Blender 렌더/품질/기기 테스트 NOT RUN. 앱 미통합·미배포.


## Unreleased — UX-02 CELESTIAL preview 03 (2026-12-01)
- 시안 02 사용자 렌더 성공(540×960, 30fps, 135프레임), 시각 품질 및 로고 방향 FAIL.
- Added: `cinematic/VOCAB990_celestial_v3.py` ([389819e](https://github.com/sowhatareyoudoing/vocab990/commit/389819e81af50ee8d5e47d6dcfbe11e8ac385bef)). 정방향 카메라, 투영 가드, 노이즈 볼륨, 다층 에너지 흐름, 720p 세로 미리보기 및 세로 4K master preset. 5.5초, 기존 시안 보존.
- Tests: 정적 계약 12개 PASS; Python 문법, 실제 투영 가드/Blender 렌더/4K/품질/iPhone NOT RUN. 앱 실행 파일 미변경, 미배포. V3.4.0 데이터 보호 우선(ADR-001), UX-02 릴리스 번호 미확정.


## UX-02 시안 03 검토 결과 (2026-12-01)
- 실제 렌더 및 영상 규격 확인 PASS; 샘플 프레임에서 로고 방향 정상. 사용자 시각 품질 승인 FAIL. 4K 및 앱 통합 보류. 다음 시안은 아트디렉션/정지 프레임 승인 선행 권고.


## Unreleased — UX-02 SIGNATURE EXPANSION concept IV (2026-12-01)
- Added: `cinematic/VOCAB990_signature_v4.py` ([6cb6cf9](https://github.com/sowhatareyoudoing/vocab990/commit/6cb6cf9bf6269bc9fc9656fbc1e0f83188c5530f)). 4초 타임라인, 정방향 카메라, 3개 UV 마스크 광막의 마지막 확장, 42프레임 핵심 시안 기본 모드 및 4K 원본 설정. 기존 01~03 보존.
- Tests: 소스/정적 계약 11개 및 main 실행 파일 4개 blob 동일 확인 PASS. Python/Blender 실행/시각 승인/4K/iPhone NOT RUN. 앱 변경·통합·배포 없음. ADR-003의 P0 게이트 유지.


## UX-02 시안 04/05 검토 (2026-12-01)
- 04 실제 렌더 성공, 시각 승인 실패. 05 PRISM 로컬 영상 프리비주얼 제작: 4초 720×1280 H.264, 원근 확대 중심. Python 문법/렌더/영상 규격 확인, 시각 승인 대기. 소스와 MP4는 채팅 산출물로 제공하고 GitHub에는 관리 기록만 갱신. 앱 변경·통합·배포 없음.


## UX-02 시안 05 사용자 검토 (2026-12-01)
- PRISM은 이전보다 개선되었다는 평가를 받았으나 시각적 품질 승인 실패. 4초 영상 규격 재확인. 다음 아트디렉션 검토 전 추가 렌더 및 통합 보류. 앱 변경 없음.


## UX-02 APERTURE 06 (2026-12-01)
- 기존 SVG와 시스템 글꼴을 보존하는 4초 로컬 광학 모션 시안 및 독립 HTML 제작. 금빛/크리스털/세리프 제외. Python 구문, 실제 720×1280 MP4 및 Chromium 독립 미리보기 검증. 미적 승인·4K·iOS 미검증. 앱 미변경, 관리 기록만 등록.


## UX-02 APERTURE 07 launch flow (2026-12-01)
- 4초 확대 후 암흑 종료 영상 및 독립 흐름 미리보기 제작. 최초 온보딩과 새 실행 스플래시 분리 방향 확정. Added: cinematic/launch-gate.js (4c14c19f8ae9cd52e69dfe2fbdc7f3cdda3c8b64); 기존 앱 부팅과 미연결, 기존 학습 데이터 무변경. 실제 Chromium 독립 시안의 종료/최초·기존 사용자 경로/시작하기/skip/모의 autoplay 거부/reduced motion 확인. 4K·앱 통합·iPhone 미검증. P0/ADR-004 승인 게이트 유지.


## UX-02 APERTURE VIII (2026-12-01)
- 07 확대 화질/흔들림 피드백에 따라 고정 투영 중심, 원본 벡터 기반 네이티브 프레임, 1080×1920/60fps로 로컬 시안 제작. 렌더 타임아웃 후 7개 암전 프레임 보완, 완성 MP4 4초/240프레임 및 전체 디코딩 확인. 시각 승인·4K·실제 기기 미검증. 앱 미변경.


## UX-02 ENGRAM IX (2026-12-01)
- 08 선명도/안정성 사용자 확인, 유사성 우려에 따라 평행 광선 및 터널 방식 대신 고유 기억 연결망 모션 제작. 실제 4초 1080×1920/60fps 영상, 전체 디코딩, 독립 Chromium 최초/기존 사용자 재생 및 skip/reduced motion 검증 완료. 미감/법률/4K/실기기 미검증. 앱 미변경.


## UX-02 ENGRAM X (2026-12-01)
- 09 독창성/빛 질감/확장 형태 사용자 승인. 동일 구조의 마감 개선. 실제 4K 2160×3840/60fps/4초 원본 및 1080p 모바일 후보 제작, 기하/상태 배열 19개 동일, 전체 디코딩/독립 Chromium 재생 통과. 채팅 산출물 제공, 관리 기록만 등록. 앱 통합/배포 없음.


## UX-02 ENGRAM XI (2026-12-01)
- 사용자 요청에 따라 연결망 437노드/1054선, 연결 신호 기반 형성, 실색 V. 제거, 큰 확대/굵은 광선, 고정 카메라 및 4초 유지, 자체 합성 사운드 추가. 4K 네이티브 영상(분할 렌더 복구) 및 1080p 모바일 MP4, WAV, 독립 HTML 제공. 두 영상 240프레임/60fps/4초/H.264/AAC, 전체 decode 및 독립 Chromium 재생 통과. 실제 청감·시각 승인·iPhone/PWA 미검증. 기존 앱 미변경.


## UX-02 ENGRAM XII (2026-12-01)
- B안 적용: 확대 없는 연결망 해체/확산, XI 마침표 파라미터 11개 보존, 인과적 연결선 성장 및 V 경계부 최소 간격 개선. 390개 노드, 자체 합성 사운드 전면 개편. 4K 및 1080p 4초/60fps, 분할 렌더 복구, 전체 디코딩 및 독립 Chromium 재생 통과. 미감/청감/실기기/통합 미검증. 기존 앱 변경 없음.


## UX-02 ENGRAM XIII (2026-12-01)
- 외곽 전용 점 제거, V 내부 불규칙 235노드/599선, 마침표 형성 관련 배열 11개 보존, 실제 연결선 성장 및 약 2.2초 형성, 고정 배율/해체/암전. 오리지널 4음 소닉 로고 3종 및 A 기본 영상. 4K·1080p 60fps/4초, 분할 렌더 복구, 전체 디코딩, 독립 Chromium 후보 선택/실행 검증. 최종 미감·청감·실기기·통합 미승인. 관리 기록만 변경.


## UX-02 ENGRAM XIV (2026-12-01)
- XIII 연결망 및 점 보존, V 활성화 2.04→2.44초, 기존 세 음원 대신 비선율 공명 사운드 제작. 4K/1080p 60fps 4초, 전체 decode 및 독립 Chromium 통과. 관리 기록만 변경; 앱 미통합. 사용자 청감/시각 평가 대기.


## UX-02 ENGRAM XV (2026-12-01)
- V 형성 2.44→3.24초, 전체 4.9초. 참고 음원의 음향 특성을 재해석한 독자 합성 사운드, 4K/1080p 294프레임 완성. 독립 최초 재생은 5초 watchdog으로 일부 잘림 확인. 앱 미통합.


## UX-02 XV two-tone audio revision (2026-12-01)
- 타악기형 음향 대신 두 개의 분리된 지속음 기반 새 합성 사운드. 기존 4.9초 영상 스트림 무변경. 기술 검증 통과; 사용자 청감 미승인, 앱 미통합.


## UX-02 XV tonal refinement (2026-12-01)
- 두 음 구조 유지, 음정 간격 3/2반음 후보와 부드러운 배음·잔향으로 보완. 모바일 MP4/WAV 두 후보 제작, 동일 음량 및 영상 스트림 보존 확인. 사용자 청감 승인 대기. 앱 변경 없음.


## UX-02 XV Cinematic Duo (2026-12-01)
- 두 음 유지, 기존 부족한 저역 및 고차 배음 강화, 참고 수준의 음량과 다층 공명으로 새 음원 합성. 4K/모바일 영상 스트림 보존 및 전체 decode 확인. 청감 미검증, 앱 미변경.


## UX-02 XV 원음 비교 (2026-12-01)
- 사용자 제공 음원 추출 및 기존 XV와의 비공개 비교용 영상 제작. 신규 독자 합성 음원이 아님. 원음 권리 미확인으로 공개 자산 미등록 및 앱 미통합. 영상 스트림 동일/4.900초/전체 decode 확인.


## UX-02 XV Extended Sound (2026-12-01)
- 사용자 제공 원음에 동일 소리 기반 도입/종료 잔향 추가, 4.9초 영상 전체에 음향 배치. 영상 스트림 동일 및 전체 decode 통과. 원음 파생 편집으로 권리 확인 전 공개 배포 금지. 앱 미통합.


## UX-02 XV Original Resonance (2026-12-01)
- 원음 및 파생 샘플 대신 독립 생성 4.9초 두 음 사운드 제작. 4K/모바일 영상 스트림 보존, 전체 decode 및 음량 검증. 원본 권리 및 신규 음원의 법적 비침해 보증 없음. 앱 미통합.


## UX-02 XV Grand Resonance (2026-12-01)
- 기존 독립 합성 두 음과 타이밍 유지, 저역/배음/잔향 강화. 4K/모바일 영상 stream 동일, 전체 decode 및 음량 측정 통과. 앱 미통합.


## UX-02 XV Continuum (2026-12-01)
- 기존 두 음과 시작 시점 보존, 첫 음 연장 및 공통 화성층으로 연결, 도입 즉시 음향, 중저역 강화. 4.9초 영상 스트림 보존, 4K/모바일 디코딩 및 음량 측정 완료. 실제 청감/통합 미검증.


## UX-02 XV Majesty (2026-12-01)
- 첫 음 0.75초로 앞당김, 기존 음정 및 두 번째 onset 유지, 첫 음 지속 연장, 독립 합성 화성/배음/잔향 강화. 양쪽 4.9초 영상 스트림 보존 및 전체 디코딩 통과. 앱 미통합.


## UX-02 XV Apotheosis (2026-12-01)
- 첫 음 1.98초로 단축, 두 번째 음 2.40초로 앞당김, 공통 화성 연결 유지. 두 번째 음의 독립 합성 배음/저역/앙상블 강화 및 도입부 보강. 기존 영상 스트림 보존, 전체 decode 통과. 실제 청감 미검증, 앱 미통합.


## UX-02 ENGRAM XV / APOTHEOSIS — FINAL DESIGN (2026-12-01)
- 사용자 최종 디자인 승인. 기존 4.9초 영상 및 독립 합성 사운드 무변경 동결. 영상/음원/제작 소스/manifest ZIP 보존, SHA256 재확인 완료. 통합 및 공개 배포 미승인; 운영 코드 변경 없음.


## UX-02 ADR-009 독립 통합 준비 (2026-12-01)
- 4K 우선 정책과 동결 원본 무결성 재검증. 독립 gate, optional-media, mock, tests, logs, OPENING_INTEGRATION.md, REPORT.md 추가. Node 18/18; actual Chromium standalone 2/4(4K 및 muted retry deadline FAIL). HTTP admin block, WebKit 미설치. 5초 watchdog 해결 미완료, 실제 iPhone/PWA 및 공개 배포 HOLD. 운영 코드 변경 없음.


## UX-02 ADR-021 (2026-12-02)
- 신규 독립 gate-v2: 충분한 준비 데이터, 4K 준비 시간 분배, 취소/이벤트 정리 및 5초 deadline 강화. 실제 원본 Node 41/41, standalone Chromium 8/8, synthetic local Node 41/41 PASS. 독립 HTTP/WebKit workflow 및 worker 시험 추가, 실제 CI/HTTP/WebKit 결과 미확보. 기존 기록/미디어 동결, 운영 통합 HOLD.


## ADR-021 후속 HTTP QA (2026-12-02)
- 실제 Actions 로그 확보, 동작 줄이기 및 origin outage cache 재생 시험 개선, idle-only cache priming 및 readback 시험 6개, 진단 worker 추가. 최종 synthetic CI Node47/47 양쪽, HTTP19/20 양쪽. Chromium FHD timeout 및 WebKit reload cache validation FAIL 보존. 운영/영상/음원 미변경.


## ADR-021 반복 재생 및 캐시 수명 검증 (2026-12-02)
- 순차 CI 및 확대 실제 HTTP: Chromium30/30, WebKit25/30(저장/재로드 실패5), 양쪽 Node47/47. 원본 추가14/14 standalone. Optional-only IndexedDB 저장 대체 실험 및 7개 HTTP 시험 등록, CI 결과 미확정. 기존 원본/재생 gate/실패 이력 및 통합 HOLD 유지.


## ADR-021 최종 독립 IDB 후보 (2026-12-02)
- 독립 IDB adapter/worker/gate HTTP 회귀 완료. 최종 CI 46844455274 양 엔진 83/83 PASS; 기존 CacheStorage 실패 및 초기 Python 문법 실패 기록 보존. 실제 원본 최신2/4 실패 포함, 5초/4K/원본 동결 유지. 최종 통합 계약 및 총괄 인계 보고서 등록. INTEGRATION HOLD.
