# PROJECT_SPEC — 제품 및 기술 명세

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

## 목적과 범위
iPhone 중심 개인 어휘 학습. 무료 정적 배포 우선, Windows 보조 개발. 검증된 인출 연습과 간격 반복으로 학습 효율을 높인다. TOEIC 점수 자체를 추정하거나 보장하지 않는다. 계정 서버/유료 API는 현재 없음.

## 현행 구조 (구현 확인: 정적 코드)
- index.html: CSS, 데이터 배열, SVG, 온보딩, 상태, 스케줄러, 화면 렌더링이 한 파일에 있음.
- manifest.webmanifest: standalone, start_url 및 scope ./, ko, SVG 아이콘.
- sw.js: CACHE=vocab990-v3-1, 설치 시 루트/index/manifest/icon 저장, 동일 origin GET network-first, 실패 시 캐시/탐색 fallback, activate에서 구 캐시 삭제.
- icon.svg: 기존 녹색 계열 V 아이콘. 외부 빌드/런타임 패키지 및 테스트 디렉터리는 기준 트리에 없음.
- 상태: localStorage vocab990-v3. 자세한 계약은 VOCAB_SCHEMA 참조.

## 현행 사용자 흐름
온보딩 0~3: 로고/문구 → 목표(10~990, 10점 단위; 실제 TOEIC 총점 범위 10~990이나 UI 증분은 앱 선택)·일일 신규 선별 1~100·시험일(1/3/6/12개월, 직접 입력, 미설정) → 연상 자료 미리보기/선택 → 완료. 기본 시험일은 목표 페이지에서 3개월로 설정. 다시 보기 가능. 오프닝 약 7초, 스킵 및 reduced motion 경로 존재.
홈: 신규 선별 및 이어하기, 복습 대기, 분류 수, 팩 진행.
학습: 스키밍에서 답 숨김, 아는 단어는 known, 모르는 단어는 learn; 신규 목표만큼 모르는 단어 선별하거나 후보 소진 후 연상 학습; 이어서 기억 확인. 기억 확인은 공개 후 정오답 자기평가. 일시정지/재개, 북마크, 직전 답 취소(단계 종료에서 last 초기화), 발음(en-US, rate .85). 신규 세션 시작 시 기존 세션 대체 확인. 학습 중 내비 숨김.
라이브러리: 팩, 북마크, 복습 대기, 아는 단어, 획득 카드, 취약 단어(누적 miss>0). 영어/한국어 검색, 영문 일치/접두/포함 우선.
분석: 오늘/누적 카드 처리 수(연상 학습 및 복습, 고유 단어 수 아님), 최근 7일, seen/known/due 수. 팩의 7일 이상 간격 지표는 기억 보장 아님.
설정: 목표/시험일/연상 자료, 온보딩 재실행, JSON 다운로드/덮어쓰기 복원. 동기화 없음.

## 향후 계약 (미구현)
- 영구 ID 및 안전한 버전별 스키마, 백업 검사와 실패 시 원상 보존.
- 순수 스케줄러/저장소/데이터/렌더링 분리, 회귀 테스트 선행.
- 회상 이벤트 로그, FSRS 후보 검증, known 재검증 정책 및 신규/복습 균형.
- 4,000개 내외 어휘의 출처·품사·뜻·예문·저작권 검수, 검색/렌더링 성능.
- 오프라인/설치/업데이트 실제 기기 검증, 접근성, 영상 오프닝은 선택적.
비기능 요구: 기본 동작 오프라인, 핵심 학습 중 불필요한 애니메이션 없음, 개인 데이터 로컬 우선, 복구 가능성, iOS safe area. 현재 실제 기기 충족 여부 미검증.

## 변경 및 릴리스
main은 안정 버전 우선. 기능 브랜치 → 변경 범위 검사 → TEST_CHECKLIST → 문서 갱신 → 병합 → Pages 확인. 앱 버전은 동작 변경 시 SemVer 취지에 맞게 증가(기존 V 표기 유지); 스키마/캐시 버전 별도 관리. 캐시 변경은 업데이트 시험 포함. 롤백은 코드 revert 우선; 데이터 변경은 역호환/백업 검토 후 별도 복원(코드 revert가 데이터 복구를 보장하지 않음). 공개 저장소에 개인 백업/비밀 금지. PROJECT_STATUS에 SHA, 검증 범위, 이슈, 다음 작업 기록.

## ADR-002 개발 후보 (main의 현행 구현 설명과 분리)
feature/data-safety에서 V3.4.0 구현: 별도 data-safety.js 검증/저장 모듈과 기존 UI index.html, 영구 ID, v2 schema, backup/restore/recovery, Web Locks 및 revision, 원본 SHA-256, 논리 세션 저장. SW release-specific 완전 자산 cache 및 동의 기반 전환 후보. 실제 iPhone 및 PWA HTTPS gate 미충족; CI 이력은 TEST_CHECKLIST 참조. 기존 V3.3.9 main 및 Pages 변경 금지. 상세 계약 DATA_SAFETY_SPEC.

## ADR-003 PWA 후보 추가 안정화
순차 verified full-body fetch, 정확한 SHA-256 pin 4자산 및 canonical root, cache repair same release only, 다른 release 모듈 차단, 명시 consent 및 활성화 전 검증. 앱 patch/schema 호환 분리. CI 46618156421 SUCCESS, iPhone/Cloudflare deployment 미수행. 운영 V3.3.9 유지.
