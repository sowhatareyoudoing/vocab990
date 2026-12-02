# TEST_CHECKLIST — 릴리스 검증 기준

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

이번 문서 작업: 정적 코드/트리/커밋 분석 수행; 실제 브라우저, 자동화 실행, iPhone 시험 미수행. 체크박스는 이후 작업의 실행용이며 통과 기록이 아니다. 테스트 데이터는 별도 origin/프로필 사용. 실제 백업 공개 금지.

## 변경마다
- [ ] 기준 HEAD 및 변경 파일 목록, 의도하지 않은 변경 없음.
- [ ] JS 문법 검사(인라인 script 추출 후 node --check), manifest JSON 및 SVG 검증.
- [ ] 자동 테스트(구축 예정): 고정 시계, scheduler·ID·저장·마이그레이션·세션.
- [ ] 실행 콘솔 오류/네트워크 오류 확인, 관련 문서와 버전 갱신.
- [ ] 롤백 경로와 원본 백업 검증.

## 기능/데이터 회귀
- [ ] 신규/기존 사용자 시작, 온보딩 4단계·스킵·재보기·reduced motion.
- [ ] 목표 점수 경계/직접 입력, 신규 목표 정수 1~100, 시험일 월말·윤년·미설정.
- [ ] 스키밍 known/learn, 목표 도달 및 후보 소진, 빈 큐, 팩별 시작.
- [ ] 연상 자료 on/off, 답 공개 전 뜻/예문/이미지 비노출, 발음/예문 발음.
- [ ] 기억 확인 전 평가 불가, 연속 정답 1→2→4→8→16→32→60일, 오답 10분, 기기 시간/시간대.
- [ ] 일시정지/재실행/재개, 세션 대체 취소/승인, 단계 끝 및 undo 동작 정의 확인(현재 마지막 카드 전환 후 undo 초기화).
- [ ] 북마크, 한국어/영어 검색·순위·빈 결과, 필터 및 취약 단어.
- [ ] 집계는 연상/복습 카드 처리 수와 일치; known/seen/due 및 최근 7일 확인.
- [ ] JSON 백업/복원 정상, 취소 시 무변경, 오류/미래 버전/ID 손상/잘못된 세션 거부(현행 미흡, 수정 후).
- [ ] ID 재정렬/추가 후 동일 단어 기록 유지(현행 위치 기반이므로 개선 후 시험), 저장 용량 오류, 원본 유지.
- [ ] 새 기기/스토리지 삭제 후 복원 절차.

## 실제 브라우저 및 iPhone
- [ ] Safari 및 데스크톱 브라우저 화면/콘솔; iPhone Safari 및 홈 화면 PWA 각각 기록.
- [ ] HTTPS 첫 설치, 온라인 초기 캐시→비행기 모드 재실행, 재연결 및 이전 캐시 갱신.
- [ ] 기존 기록 있는 이전 버전에서 업데이트 후 기록/북마크/설정/세션 보존.
- [ ] 320/375/390/430px 등 뷰포트, 가로/짧은 화면, Safe Area/키보드/확대 글자.
- [ ] 오프닝 중 스킵/탭 연타/백그라운드 복귀/오류 fallback; 체크 굵기와 잔상/잘림.
- [ ] VoiceOver, 터치 영역, 포커스 순서, 대비, reduced motion.
- [ ] 100/500/1,000/4,000개 테스트 데이터로 시작/검색/렌더/저장 성능 측정(향후), 기기 및 측정치 기록.
- [ ] 영상 채택 시 무음 자동재생 실패/저전력/오프라인/포스터 및 스킵 검증.

## 결과 기록
날짜(KST) / 앱 버전 / SHA / 환경(OS·브라우저·기기) / 테스트 항목 / 예상 / 실제 / PASS·FAIL·NOT RUN / 증거 / 후속 이슈.
릴리스 게이트: 데이터 손실/앱 실행 불가/세션 손상은 차단. 미수행 실제 기기 시험은 미검증으로 표시. 문서 전용 변경은 파일 diff 및 기존 실행 파일 blob 동일성 확인을 우선하며 런타임 시험 통과를 주장하지 않는다.


## UX-02 중간 검증 기록 (2026-12-01, feature branch)
기준 `bedd619fdfd396139ca12c3ddf7d51afe77a07bc`; 제작 소스 커밋 `d37cd4aeb22490462aa02ab870e3628aa7d08190`; 앱 버전 V3.3.9 유지.
| 항목 | 환경 / 증거 | 결과 |
|---|---|---|
| Python 문법 | Python ast.parse, 기존 GUI 파일 blob SHA f474df29a12a3f19b7138f01943555ddd3c22427 | PASS |
| 제작 소스 동일성 | GitHub fetch_file blob SHA와 제공 파일 해시 비교 | PASS |
| Blender 장면 생성/렌더 | 사용자 Windows, 설치 완료 보고만 확인 | NOT RUN |
| 영상 품질/인코딩 | 실제 MP4 미제출 | NOT RUN |
| 앱 기능·데이터 회귀 | 실행 코드 미변경, 실제 기기 테스트 없음 | NOT RUN |
| 영상 자동재생/실패·스킵·reduced motion·오프라인 | 영상 통합 전 | NOT RUN |

영상 승인 게이트: 실제 렌더 MP4의 90프레임/길이, 검은 배경, 로고 위치/크롭, 마지막 프레임 및 SVG 전환, 입자/빛 품질, 파일 크기, 무음·코덱을 검증한다. 후보 통합 후 기존 오프닝 및 학습 동작/저장 보존, 실제 Safari/PWA, 느린 네트워크/자동재생 거부/저전력/백그라운드/오프라인에서 fallback을 시험한다. 미수행은 PASS로 표시하지 않는다.


## UX-02 시안 01 결과 및 시안 02 검사 (2026-12-01)
| 항목 | 결과 | 증거 |
|---|---|---|
| 01 Blender 실제 렌더 | PASS | 사용자 제출 MP4, ffprobe 480×432/30fps/90프레임/3초/H.264 |
| 01 시각적 승인 | FAIL | 사용자 품질 불만족, 프레임에서 평면 윤곽 및 최종 작은 검은 점 확인 |
| 02 소스/정적 계약 | PASS | 25191bb1dce0f82fad82a1fe616a186a31bfd169, blob dd9863319f533099061fc36dc203b5d411eefcc0; 10개 검사(해시, 세로 규격, 길이, 로고 경로, 최종 색/재질 전환 설정, 액체 없음, 모트 종료, 무음 H.264, 별도 장면, 별도 출력) |
| 02 Python 문법 및 Blender 실제 실행 | NOT RUN | 실제 인터프리터/Blender 환경 미실행 |
| 02 영상 승인/최종 프레임 색상/크롭/노이즈 | NOT RUN | 사용자 렌더 제출 필요 |
| iPhone 재생/오프라인/스킵/대체 경로/데이터 회귀 | NOT RUN | 통합 전 |


## UX-02 시안 02 결과 및 시안 03 검사 (2026-12-01)
| 항목 | 결과 | 증거 |
|---|---|---|
| 02 실제 렌더 | PASS | 사용자 MP4 ffprobe: H.264, 540×960, 30fps, 135프레임, 4.5초, 139550 bytes |
| 02 시각적 승인 및 로고 방향 | FAIL | 사용자 품질 불만족, 최종 로고가 뒤집히고 점 왼쪽 위치 |
| 03 소스 동일성/정적 계약 | PASS | 389819e81af50ee8d5e47d6dcfbe11e8ac385bef, blob 3ded50196566844852062c9351cf6c005bbdd35a; 12항목(해시, 고정 카메라, 투영 가드, 원형 로고, preview/master 규격, 길이, 볼륨 종료, 스트림/모트, 최종 평면 로고, 무음, 별도 장면) |
| 03 실제 Python/Blender 투영 가드 | NOT RUN | Blender 내부에서 6프레임 검사 예정 |
| 03 미리보기/최종 4K 렌더 및 시각 승인 | NOT RUN | 사용자 PC 실행 필요 |
| 03 앱 통합 및 실제 기기 | NOT RUN | 00번 승인 전 미통합 |


## UX-02 시안 03 사용자 렌더 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 실제 렌더 및 규격 | PASS | ffprobe H.264, 720×1280, 30fps, 165프레임, 5.5초, 878700 bytes |
| 로고 방향 | PASS (표본 프레임) | 8개 추출 프레임 중 로고 표시 구간 정방향 및 오른쪽 점 확인 |
| 시각 품질 | FAIL | 사용자 미승인, 녹색 안개/평행 곡선/스포트라이트 |
| 4K, 앱 통합, iPhone, 오프라인 | NOT RUN | 시각 승인 전 보류 |


## UX-02 시안 04 검사 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 정적 계약 | PASS | 6cb6cf9bf6269bc9fc9656fbc1e0f83188c5530f, blob 1431693dfc401c4811fc38b6ca52e9cea9bb8d29; 11개(해시, 120프레임, 42프레임 핵심 모드, 해상도, 고정 카메라/전 프레임 가드, 원본 로고, 광막 3개, 클린 홀드, 전체 안개 없음, 무음, 별도 장면) |
| 실행 파일 동일성 | PASS | main과 index.html, sw.js, manifest.webmanifest, icon.svg blob SHA 동일 |
| Python 문법/Blender 실행/120프레임 투영 가드 실제 실행 | NOT RUN | Windows에서 실행 필요 |
| F12 정지 시안/1.4초 핵심 영상 | NOT RUN | 사용자 승인 및 투명 소재 렌더 검사 필요 |
| 4초 전체/4K/시각 승인/앱 통합/iOS | NOT RUN | 승인 전 보류 |


## UX-02 시안 04/05 렌더 검토 (2026-12-01)
| 항목 | 결과 | 증거 |
|---|---|---|
| 04 렌더 규격 | PASS | 사용자 MP4, ffprobe 720×1280, 42프레임, 1.4초 |
| 04 시각 승인 | FAIL | 사용자 미승인, 단순 수평 발광 |
| 05 Python 구문 | PASS | py_compile |
| 05 실제 렌더 및 규격 | PASS | 로컬 ffmpeg H.264 720×1280/30fps/120프레임/4초/2314116 bytes |
| 05 표본 프레임 방향 및 확장 | PASS | 8개 프레임 육안 확인: 확대 및 원근 확장, 마지막 V. 정방향 |
| 05 미감 승인/4K/iOS/앱 통합 | NOT RUN | 사용자 승인 필요 |


## UX-02 시안 05 최종 사용자 평가 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 05 영상 규격 재확인 | PASS | ffprobe 720×1280, 120프레임, 4초 |
| 05 시각 승인 | FAIL | 사용자가 이전보다 나아졌으나 수준 미달로 평가 |
| 06, 4K, 앱 통합, 실기기 | NOT RUN | 신규 제작 및 승인 전 |


## UX-02 시안 06 검사 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 원본 로고 및 wordmark 규격 | PASS (소스) | main SVG 두 경로, CSS font-family/850/-0.9px/clamp 동일 |
| Python 구문 및 영상 | PASS | py_compile, ffprobe H.264 720×1280, 30fps, 120프레임, 4초, 304611 bytes |
| 방향 및 정착 | PASS (표본) | 8개 추출 프레임의 마지막 정방향 V. 및 오른쪽 점 확인 |
| 독립 HTML Chromium | PASS | set_content 재생 완료, 재재생, reduced motion; pageerror 없음 |
| file:// 및 iPhone/PWA/4K/미적 승인 | NOT RUN | file:// 관리자 정책 차단; 실제 기기·4K 및 사용자 승인 필요 |


## UX-02 시안 07 실행 흐름 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 07 영상 규격/샘플 프레임 | PASS | ffprobe 720×1280, 30fps, 120프레임, 4초, H.264; 복귀 없이 마지막 검정 |
| gate JS 문법/소스 동일성 | PASS | node --check, GitHub 재조회 4c14c19f8ae9cd52e69dfe2fbdc7f3cdda3c8b64 |
| 최초 및 기존 사용자 영상 종료/목표 버튼 | PASS (독립 Chromium) | set_content 모의 화면, ended 각각 확인 및 시작하기 클릭 |
| skip/자동재생 거부/reduced motion | PASS (독립 Chromium) | 실제 클릭/모의 rejected play/미디어 설정, pageerror 없음 |
| 실제 앱 상태·세션·오프라인·타임아웃·background/iPhone/4K | NOT RUN | 운영 부팅 미연결; 총괄 승인 및 통합 시험 필요 |
| 영상 품질 및 환영 화면 실제 픽셀 동일성 | NOT RUN | 사용자 승인 및 실제 기기 비교 필요 |


## UX-02 08 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 07 사용자 평가 | FAIL | 확대 저화질/흔들림 피드백 |
| 08 Python 구문 | PASS | py_compile |
| 08 최초 렌더 전체 완주 | FAIL | 실행 제한, 233/240 프레임 |
| 08 보완 영상 규격·디코딩 | PASS | 7개 검정 프레임 추가 후 ffprobe H.264 1080×1920/60fps/240프레임/4초; ffmpeg 전체 decode 무오류 |
| 08 고정 중심/원본 벡터 | PASS (소스/표본) | ANCHOR, center 불변, 확대 단조, 8개 표본 프레임; 흔들림 체감 및 미감 사용자 검토 필요 |
| 08 HTML 실행/실기기/4K/앱 통합 | NOT RUN | 독립 시안 단계 |


## UX-02 ENGRAM IX 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 08 선명도/안정성 | PASS (사용자 평가) | 사용자 확인, 미감 개선 및 유사성 우려 별도 |
| 09 Python 구문/렌더/디코딩 | PASS | py_compile, ffprobe 1080×1920/60fps/240프레임/4초/H.264, 전체 decode |
| 09 표본 프레임 | PASS | 9개 검토, 정방향 원본 V., 연결망 확장, 3.96초 픽셀 최댓값 0 |
| 09 독립 Chromium | PASS | set_content 390×844 최초/기존 ended, skip, reduced motion, pageerror 0 |
| 실행 파일 동일성 | PASS | {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true} |
| 시각 승인/법적 검토/4K/실기기/앱 통합 | NOT RUN | 승인 전 보류 |


## UX-02 ENGRAM X 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 09 콘셉트/빛 질감/확장 | PASS (사용자) | 기존 형태 마감만 개선 요청 |
| 10 Python 구문/구조 보존 | PASS | py_compile; 19개 기하/상태 배열 np.array_equal, FPS/N 동일, 149 노드/285 연결 |
| 네이티브 4K 및 모바일 렌더 | PASS | ffprobe 각각 2160×3840 / 1080×1920, 60fps/240프레임/4초; 양쪽 전체 decode 무오류 |
| 표본 프레임 | PASS | 6개 시점 IX/X 비교, 3.96초 black max=0 (모바일) |
| 독립 Chromium | PASS | 최초 ended, 시작하기, 기존 ended, skip, reduced motion, pageerror=0 |
| main 실행 파일 동일성 | PASS | {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true} |
| 최종 시각 승인/법률/실기기/오프라인/통합 | NOT RUN | 사용자·총괄 승인 및 별도 시험 필요 |


## UX-02 ENGRAM XI 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| Python 구문/그래프 연결성 | PASS | py_compile, dijkstra 연결성 assertion; 437 노드/1054 연결 |
| 최초 4K 렌더 완주 | FAIL | timeout, 137 유효 프레임 복구 |
| 분할 렌더/concat/영상 규격 | PASS | 137+35+35+33=240, 2160×3840 / 1080×1920, 60fps, 양쪽 4초, H.264 AAC, 전체 decode 무오류 |
| 프레임 PTS/암전 | PASS | 최대 기준 편차 0.00000034초, 표본 11컷, 마지막 max=0 |
| 음향 기술 규격 | PASS | 48kHz stereo, 4초, -17.0 LUFS / -3.0dBFS true peak |
| Chromium 독립 미리보기 | PASS | 최초 ended, 목표 화면, 유음 재생 media state, 기존 ended, skip, reduced motion, pageerror 0 |
| main 실행 파일 동일성 | PASS | {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true} |
| 실제 청감/미감/유음 거부 경로/iPhone/PWA/통합 | NOT RUN | 별도 승인 및 실기기 검증 필요 |


## UX-02 ENGRAM XII 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| XI 마침표 파라미터 | PASS | 좌표/타이밍/색/연결/강도 등 11 배열 일치, 픽셀 동일성 아님 |
| V 최소 간격/그래프/부모선 도착 | PASS | 2.423638 SVG 단위, 상단 2.424835, 그래프 연결성 및 부모선 finish=onset 검증 |
| 최초 4K 렌더 | FAIL | timeout, 200/240 유효 프레임 |
| 분할 복구 및 규격 | PASS | 200+40, 양쪽 240프레임/60fps/4초/H.264 AAC, 전체 decode 무오류, PTS 편차 0.000000334초, 마지막 black max=0 |
| 사운드 기술 규격 | PASS | 48kHz stereo, -17.1 LUFS / -4.0 dBTP |
| 독립 Chromium | PASS | 최초/기존 ended, 시작하기, 유음 media state, skip, reduced motion, pageerror=0 |
| main 실행 파일 동일성 | PASS | {"index.html":true,"sw.js":true,"manifest.webmanifest":true,"icon.svg":true} |
| 최종 미감/청감/iPhone/PWA/오프라인/통합 | NOT RUN | 사용자 및 총괄 승인 필요 |


## UX-02 ENGRAM XIII 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 마침표 배열 11개 / V 기하 및 그래프 | PASS | XII 배열 동일, V 최소 간격 2.650448, 경계 여유 0.717099, 부모선 도착 검사 |
| 최초 4K 렌더 | FAIL | timeout, 203/240프레임 |
| 분할 복구·전체 decode·규격 | PASS | 203+37, 4K/1080p 240프레임/60fps/4초, PTS 최대 편차 0.000000334초, 마지막 black max=0 |
| 소닉 로고 음향 기술 검사 | PASS | 48kHz stereo, A/B/C -16.0/-15.9/-16.0 LUFS, true peak -4.0/-4.0/-5.7 dBTP |
| 독립 Chromium | PASS | 최초/기존 ended, 시작하기, A/B/C 유음 재생 media state, skip, reduced motion, pageerror 0 |
| 최종 미감/실제 청감/기억성/iPhone/PWA/법률/통합 | NOT RUN | 사용자 검토·총괄 승인 및 실기기 시험 필요 |


## UX-02 ENGRAM XIV 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| XIII 구조/마침표 보존 | PASS | 14개 배열 np.array_equal, P/E 및 dot |
| 구문/연결 인과성 | PASS | py_compile 및 assertion |
| 4K/모바일 영상 | PASS | 분할 120+120, 양쪽 240프레임/60fps/4초 H.264 AAC 전체 decode |
| 시간 연속성/암전 | PASS | 모바일 PTS 최대 편차 3.333e-7초, 마지막 max=0 |
| 사운드 기술 규격 | PASS | 48kHz stereo, -18.4 LUFS/-4.4 dBTP |
| 독립 Chromium | PASS | 최초/기존 ended, 목표, 유음 media state, skip/reduced motion, pageerror 0 |
| 실제 iPhone/청감/미감/통합 | NOT RUN | 사용자 및 총괄 승인 필요 |
| 운영 앱 코드 | 변경 없음 | 이번 UX-02 관리 문서만 갱신 |


## UX-02 ENGRAM XV 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| XIV 연결망/마침표 | PASS | 13개 배열 동일 |
| 4K/모바일 전체 규격/디코딩 | PASS | 294프레임/60fps/4.900초, H.264/AAC, PTS 최대 편차 3.333e-7초, 마지막 max=0 |
| 음향 규격 | PASS | 48kHz stereo, -17.9 LUFS/-4.3 dBTP |
| 독립 최초 완전 재생 | FAIL | 5초 watchdog, 영상 4.713초에서 종료된 사례 |
| 독립 화면 연결/기존 유음/skip/reduced motion | PASS | Chromium ended 및 목적지, pageerror 0 |
| 실제 기기/청감/미감/통합 | NOT RUN | 승인 및 후속 테스트 필요 |


## UX-02 XV two-tone 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 영상 보존 | PASS | 기존/신규 H.264 스트림 SHA256 일치(각 해상도) |
| 두 음/규격 | PASS | FFT 기본음 약 175/117Hz; 48kHz stereo, -15.4 LUFS/-3.5 dBTP |
| 전체 재생 기술 규격 | PASS | 4.900초/294프레임/60fps, 양쪽 전체 decode |
| 실제 청감/실기기/앱 통합 | NOT RUN | 기존 5초 watchdog 별도 해결 필요 |


## UX-02 XV tonal refinement 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 두 모바일 영상 전체 decode/규격 | PASS | H.264 294프레임/4.900초, AAC 48kHz stereo |
| 원본 영상 스트림 보존 | PASS | SHA256 9afb1fb10ec43a542b5bcb7ee1197d0a12183ea0a13165fb5287eee04f34e7a9 일치 |
| 후보 음량 균형 | PASS | 양쪽 -16.0 LUFS; -8.5/-8.4 dBTP |
| 실제 청감/4K 신규 mux/실기기/통합 | NOT RUN | 사용자 승인 필요 |


## UX-02 XV Cinematic Duo 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 4K/모바일 영상 스트림 보존 및 디코딩 | PASS | 각각 SHA256 기존 XV 일치; 294프레임/4.900초, 전체 decode 무오류 |
| 음향 기술 규격 | PASS | 48kHz stereo, -14.3 LUFS/-2.0 dBTP, 두 번째 음 80Hz 미만 에너지 77.77% |
| 청감/실기기/통합 | NOT RUN | 사용자 승인 및 기존 watchdog 보완 필요 |


## UX-02 XV 원음 비교 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 원본 영상 스트림 보존 | PASS | 모바일/4K 각각 SHA256 동일 |
| 전체 decode 및 길이 | PASS | 두 파일 H.264 294프레임/4.900초, AAC stereo 44.1kHz |
| 청감/원음 사용 권한/앱 통합 | NOT RUN | 비공개 비교만, 공개 배포 미승인 |


## UX-02 XV Extended Sound 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 원본 PCM 보존 | PASS | 크로스페이드 외 122166 stereo sample frames 동일 |
| 영상 보존/규격/디코딩 | PASS | H.264 stream SHA256 각각 동일, 294프레임/60fps/4.900초, AAC 44.1kHz stereo, 전체 decode |
| 음량 | PASS | 모바일 -16.0 LUFS/-1.5 dBTP |
| 청감/권리/실기기/통합 | NOT RUN | 비공개 비교용, 승인 필요 |


## UX-02 XV Original Resonance 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 독립 합성 소스/구문 | PASS | 외부 음원 입력 없음, py_compile |
| 영상 보존/규격/디코딩 | PASS | 각각 원본 XV SHA256 일치, 294프레임/60fps/4.900초, 전체 decode |
| 최종 음량 | PASS | -14.3 LUFS/-7.7 dBTP, 48kHz stereo |
| 청감/법적 검토/실기기/통합 | NOT RUN | 사용자/총괄 승인 및 권리 검토 필요 |


## UX-02 XV Grand Resonance 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 기존 영상 stream 보존/전체 decode | PASS | 4K/모바일 각각 SHA256 동일, 294프레임/60fps/4.900초 |
| 음향 기술 규격 | PASS | 48kHz stereo, -12.5 LUFS/-5.6 dBTP |
| 실제 청감/법적 검토/iPhone/통합 | NOT RUN | 사용자 및 총괄 승인 필요 |


## UX-02 XV Continuum 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 영상 보존/디코딩 | PASS | 양쪽 기존 H.264 stream SHA256 동일, 294프레임/4.900초 전체 decode |
| 도입부/연결 구간 | PASS (수치) | WAV 0–0.1초 RMS -21.9dBFS, 3.0–3.2초 -10.6dBFS, 첫 음 0.39초 중첩 설계 |
| 음향 기술 규격 | PASS | 48kHz stereo, -11.2 LUFS/-5.2 dBTP |
| 실제 청감/법적 검토/실기기/통합 | NOT RUN | 사용자 및 총괄 승인 필요 |


## UX-02 XV Majesty 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 영상 스트림 및 규격 | PASS | 기존 Continuum과 각 SHA256 동일, 294프레임/60fps/4.900초 |
| 전체 디코딩 | PASS | 양쪽 ffmpeg -xerror 정상 종료 |
| 음향 기술 규격 | PASS | 48kHz stereo, -10.3 LUFS/-4.1 dBTP |
| 실제 청감/실기기/통합/권리 | NOT RUN | 별도 승인 및 검토 필요 |


## UX-02 XV Apotheosis 검증 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 합성 코드 | PASS | py_compile, 외부 음원 입력 없음 |
| 영상 스트림/규격/전체 decode | PASS | Majesty와 각각 SHA256 동일, 294프레임/60fps/4.900초, ffmpeg -xerror |
| 음향 기술 규격 | PASS | 48kHz stereo, -9.9 LUFS/-1.7 dBTP |
| 실제 청감/권리/실기기/통합 | NOT RUN | 사용자 및 총괄 승인 필요 |


## UX-02 ENGRAM XV / APOTHEOSIS 최종 디자인 승인 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| 디자인/청감 사용자 승인 | APPROVED | 사용자 ‘이걸로 확정해줘’ |
| 기존 영상·음원·소스 무변경 | PASS | 이전 기록과 SHA256 일치 |
| 보존 ZIP 검증 | PASS | CRC 및 추출 파일 SHA256 전수 확인 |
| 기존 영상/음향 기술 시험 | 이전 PASS 유지 | 동일 파일, 이번 재디코딩 미수행 |
| 최초 실행 5초 watchdog | OPEN | 기존 XV 4.713초 종료 사례 |
| 실제 iPhone/PWA/통합/법적 검토 | NOT RUN | 총괄 승인 및 후속 시험 필요 |
| 운영 main/배포 | 변경 없음 | feature 관리 문서만 갱신 |


## UX-02 ADR-009 독립 통합 시험 (2026-12-01)
| 항목 | 결과 | 근거 |
|---|---|---|
| ZIP SHA256/CRC/manifest/5개 파일 | PASS | verify.log, 원본 일치 |
| MP4 2종 ffprobe/전체 decode | PASS | verify.log/decode.log |
| Node 상태/오류/캐시 mock/Range helper | PASS 18/18 | node-test.log |
| Chromium 실제 4K 완주 | FAIL | media clock 4.9, deadline 5001.4ms, 294/3 dropped |
| Chromium 실제 FHD 완주 | PASS | ended 4982.7ms, 294/4 dropped |
| Chromium 유음 거부 주입 후 무음 완주 | FAIL | muted retry 성공, deadline 5001.3ms, 294/11 dropped |
| Chromium skip/layout | PASS | 320/375/390/430 CSS px |
| Chromium HTTP/실제 cache offline | BLOCKED | ERR_BLOCKED_BY_ADMINISTRATOR; 진입 실패 15건 |
| WebKit | NOT RUN | binary 미설치 |
| iPhone/PWA/실제 SW Range/메모리/운영 회귀/권리 | NOT RUN | 별도 승인 및 실기기 필요 |
| 코드·로그 GitHub 원문 일치 | PASS | 16개 fetch, Git blob SHA1 일치 |
| 공개 바이너리/main/운영 코드/06 변경 | 없음 | 독립 workstream 및 관리 문서만 변경 |


## UX-02 ADR-021 검증 (2026-12-02)
| 항목 | 결과 | 근거 |
|---|---|---|
| 승인 ZIP/5개 파일 | PASS | SHA256/CRC/manifest/ffprobe 기존 일치 |
| 기존+신규 Node | PASS 41/41 | 실제 승인 MP4 hash, 모형 DOM/decoder/cache, 실제 digest/Response |
| Chromium 원본 standalone | PASS 8/8 | 2회 4K/FHD/muted retry/skip, 4K ended 4961.4ms 양회 |
| Synthetic local | PASS 41/41 Node | FFmpeg synthetic generation/ffprobe/decode, 별도 증거 |
| 실제 HTTP Chromium | BLOCKED | 관리자 navigation 정책 |
| 실제 WebKit | NOT RUN | 로컬 실행 파일 없음 |
| 독립 Actions | 등록 완료/실행 미확인 | push run ID/jobs/log 접근 불가, 실제 CI count 없음 |
| 실제 HTTP CacheStorage/offline/SW Range | NOT RUN | 독립 시험 코드만 등록 |
| 실제 iPhone/PWA/메모리/권리/운영 회귀 | NOT RUN | 별도 승인 필요 |
| 운영/main/06/공개 media | 변경 없음 | HOLD 유지 |


## ADR-021 후속 QA (2026-12-02)
| 항목 | 결과 | 근거 |
|---|---|---|
| 승인 ZIP/MP4 SHA256 | PASS | 이전 동결 해시 일치 |
| 실제 원본 Node | PASS 47/47 | 기존41+prime6; mock DOM/cache, real digest |
| 실제 HTTP baseline Chromium/WebKit | 19/19 · 16/19 | CI 46830959078 synthetic |
| 최종 CI 양 엔진 Node | PASS 47/47 각각 | 46832518657 synthetic |
| 최종 Chromium HTTP | FAIL 19/20 | FHD deadline, mediaTime4.878885, dropped35 |
| 최종 WebKit HTTP | FAIL 19/20 | cacheAfterReload not-full-200 |
| 동작 줄이기/4K/FHD origin-offline cache 재생 | PASS 양 엔진 | 최종 실제 HTTP synthetic |
| Chromium SW Range/손상 | PASS | 200/206/416 및 503 |
| 실제 iPhone/PWA cold offline/권리/운영 통합 | NOT RUN | 별도 승인 |


## ADR-021 확대 반복/캐시 수명 (2026-12-02)
| 항목 | 결과 | 근거 |
|---|---|---|
| 승인 ZIP 및 5파일 | PASS | SHA256/CRC/manifest/ffprobe |
| 로컬 원본 Node | PASS 47/47 | mock storage/decoder + 실제 digest |
| 원본 standalone 추가 | PASS 14/14 | 3×4+유음2 |
| CI Node | PASS 47/47 각각 | 46833823789 synthetic |
| Chromium HTTP | PASS 30/30 | job143297203828 |
| WebKit HTTP | FAIL 25/30 | job143297204299, CacheStorage lifecycle5 |
| 양 엔진 반복 4K/FHD | PASS 각3/3 | native ended under 5s |
| 별도 IDB candidate HTTP | PENDING | 46834721550, 7 cases, 미확인 |
| 실제 iPhone/rights/operation | NOT RUN | 별도 승인 |


## ADR-021 최종 독립 후보 (2026-12-02)
| 항목 | 결과 | 근거 |
|---|---|---|
| 최종 CI 양 엔진 Node | PASS 47/47 각각 | 46844455274 synthetic |
| 최종 CI 양 엔진 실제 HTTP gate | PASS 29/29 각각 | jobs143333173431/143333173808 |
| 최종 CI 양 엔진 IDB reload/offline/Range | PASS 7/7 각각 | synthetic, origin outage |
| 최종 CI 총 실행 | PASS 166/166 | 동일 Node 세트 반복 포함 |
| 실제 원본 최신 Node | PASS 41/41 | 기존+v2 gate, real digest |
| 실제 원본 최신 standalone | FAIL 2/4 | 4K/FHD deadline, muted retry/skip PASS |
| 실제 원본 FHD 경과시간 | 5007.3ms | strict real-time 5s 보장 아님 |
| 증거 ZIP CRC 및 3파일 SHA256 | PASS | 최신 ZIP 재확인 |
| 이전 CacheStorage 실패 | OPEN / 보존 | IDB 독립 대체 후보, 원인 미확정 |
| 실제 iPhone/PWA cold offline/권리/운영 회귀 | NOT RUN | 별도 승인 |
| 총괄 인계 | 보고서 등록 | ADR021_FINAL_REPORT.md, INTEGRATION HOLD |
