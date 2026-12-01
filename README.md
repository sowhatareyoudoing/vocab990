# VOCAB 990
Personal TOEIC Vocabulary App · made by gongbuowl

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

TOEIC 어휘 학습을 위한 개인용 모바일 우선 PWA. 990점은 목표이지 성과 보장이 아니다.

- [앱 실행](https://sowhatareyoudoing.github.io/vocab990/)
- 현재: V3.3.9, 24개 샘플(4팩×6), 스키밍 → 연상 학습 → 기억 확인, 기초 간격 반복, 검색·북마크·통계·JSON 백업/복원.
- 예정: 데이터 보호 및 테스트, 고유 ID, 검증된 약 4,000개 어휘, FSRS, 분석 고도화. 현재 점수대 팩은 임시 분류.

## 시작 및 실행
GitHub Pages의 HTTPS 주소를 Safari에서 열고 공유 메뉴에서 홈 화면에 추가(실제 기기별 UI 확인 필요). 개발 시 저장소를 복제하고 루트에서 정적 HTTP 서버(예: `python -m http.server 8000`)를 실행한다. npm 빌드는 현재 없다. 앱은 HTTPS에서만 SW를 등록하므로 localhost HTTP에서는 학습 UI만 확인하고 실제 오프라인 검증은 HTTPS 환경에서 실시한다. 개발/배포 origin의 저장소는 서로 다를 수 있다. 실제 기록 백업을 먼저 확보하고 테스트는 별도 origin 또는 테스트 데이터로 한다.

## 문서 지도
| 문서 | 역할 |
|---|---|
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | 다음 작업의 출발점, 확인된 상태·리스크·인수인계 |
| [PROJECT_SPEC.md](PROJECT_SPEC.md) | 기능 계약, 아키텍처, 개발 및 배포 원칙 |
| [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) | 색상, 타이포그래피, 접근성, 애니메이션 |
| [ROADMAP.md](ROADMAP.md) | 우선순위 및 단계별 완료 조건 |
| [CHANGELOG.md](CHANGELOG.md) | 버전별 변경 이력 |
| [LEARNING_SCIENCE.md](LEARNING_SCIENCE.md) | 학습 근거·알고리즘·평가 |
| [VOCAB_SCHEMA.md](VOCAB_SCHEMA.md) | 실제 데이터 구조 및 제안 스키마 |
| [TEST_CHECKLIST.md](TEST_CHECKLIST.md) | 검증 절차·릴리스 게이트 |

## 다른 채팅에서 개발 이어가기
1. 최신 main HEAD를 확인하고 위 문서와 관련 코드 읽기. 문서와 소스가 다르면 현재 구현은 소스를 기준으로 하며 불일치를 기록.
2. ROADMAP의 작업 ID 선택, 범위/수용 조건/영향 받는 데이터 확인.
3. 기능 변경은 별도 브랜치 권장. 데이터 키/ID 유지, 백업 및 마이그레이션 계획, 최소 변경.
4. 테스트 결과(정적/자동/브라우저/iPhone)를 구분하고 CHANGELOG 및 PROJECT_STATUS를 갱신; 요구사항이 바뀌면 관련 명세도 갱신.
5. 커밋 SHA와 다음 작업을 인수인계. 미검증 기능을 완료로 표시하지 않는다.
문서 변경만으로 앱 버전이나 캐시 버전을 올리지 않는다. 저장소는 공개이며 사용자 백업/토큰을 커밋하지 않는다. 별도 라이선스 파일은 기준 트리에 없으므로 임의의 재사용 허가를 가정하지 않는다.

## 개발용 QA (feature/data-safety)
Node 22.16.0: `npm test` (VM baseline + KNOWN 재현), `npm run check:syntax` (전체 script/SW/manifest), `npm install --ignore-scripts`, `npx playwright install chromium webkit`, `npm run test:browser` (격리 loopback/가상 상태). 패키지 lockfile 생성 후 npm ci로 전환 예정. 실제 iPhone 및 HTTPS SW 테스트는 별도. KNOWN PASS는 안전성 FAIL이며 수정 완료가 아니다. 상세 [DATA_SAFETY_SPEC.md](DATA_SAFETY_SPEC.md), [TEST_CHECKLIST.md](TEST_CHECKLIST.md). 실제 백업을 저장소에 넣지 않는다.

## ADR-002 V3.4.0 개발 후보 QA
Node 22.16.0, git history c78e5ab 필요. `npm ci`, `npm run check:syntax`, `npm run test:baseline`(기존 13, 5개 역사적 결함 재현), `npm test`(신규 안전성+catalog), `npx playwright install chromium webkit`, `npm run test:baseline:browser`, `npm run test:browser`, `npm run test:pwa`(별도 self-signed HTTPS loopback, openssl 필요). 최신 결과 TEST_CHECKLIST. 실제 iPhone/서비스 별도 origin은 별도 승인. 릴리스 후보 수정 후 배포 시 index.html/data-safety.js/sw.js의 release marker 동시 증가. main은 V3.3.9 유지. Draft PR #1 merge 금지.

## ADR-003 QA package / release integrity
CI 46618156421 전체 SUCCESS(실제 iPhone 미검증). `npm test` includes appVersion compatibility and pinned asset SHA-256 verification. `npm run test:pwa` isolated HTTPS includes actual waiting, migration/update consent, mixed module, old writer, cache repair and failed release. CI creates HOLD artifact with baseline/candidate ZIP + SHA256-MANIFEST.json; no deploy. See IPHONE_QA_PLAN.md. Recompute exact 4 asset hashes and bump release marker in index/module/SW together for future runtime change; never disable hash or bypass validation. 00 approval required before upload. P0 pending actual device.
