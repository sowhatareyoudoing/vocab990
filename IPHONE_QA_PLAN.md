# IPHONE_QA_PLAN — ADR-003 isolated HTTPS test (HOLD)
2026-12-01 KST. **전체 정확한 후보 head CI SUCCESS 및 00번 명시 승인 전 실제 업로드/계정 연결/비용 발생 금지.** 이 문서는 시험 환경 준비만. 운영 sowhatareyoudoing.github.io/vocab990/ 및 main을 변경하지 않는다.

## 1. 준비된 패키지
기준 실행 SHA c78e5ab793cd662f53f86f695c99f23fd3e4c7fe. 성공한 코드 후보 SHA 16d3f808148d1397a81e193229fed980250a5e99, release v3.4.0-data-safety-5. [CI run 46618156421](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46618156421) Artifacts → vocab990-iphone-qa-packages-HOLD (ID 15470004496, 보존 7일). 외부 artifact ZIP을 풀어 내부 ZIP 2개와 SHA256-MANIFEST.json을 확보. 최종 관리 문서-only head에서 동일 runtime 파일로 새 artifact가 생성되면 그 run의 정확한 head SHA/manifest를 우선 사용. 파일 해시를 대조하고 사용자 데이터/토큰/테스트/소스 저장소 전체를 업로드하지 않는다.

| 파일 | 용도 |
|---|---|
| V3.3.9-baseline.zip | 기준 4개 정적 파일(index.html, sw.js, manifest.webmanifest, icon.svg) |
| V3.4.0-candidate.zip | 후보 5개(위 4개 + data-safety.js) |
| SHA256-MANIFEST.json | 두 SHA, release, 파일·내부 ZIP SHA-256, HOLD |

코드 후보 16d3f80 run의 ZIP SHA-256:
- baseline: 4a4e19cffc8ff0d0038e99e2074b86ab4f0eca267f663237a53dca9fe2aa3b42
- candidate: 0411fe1e3136c4f094663967e5541fb0ad72b103156584d36d37fa04044a53eb

ZIP 생성은 git show exact SHA 및 체크아웃 바이트 비교, unzip 목록 allowlist와 추출 후 SHA-256 검증. ZIP timestamps에 따라 재생성 archive hash가 달라질 수 있으므로 해당 run의 manifest를 사용. Windows PowerShell Get-FileHash -Algorithm SHA256 .\V3.3.9-baseline.zip 및 후보 ZIP 확인. CI Ubuntu에서 재생성: checkout exact candidate 및 git history 확보 후 node scripts/prepare-qa-packages.cjs (zip/unzip 필요, qa-packages 폴더가 없어야 함). 어떠한 배포 명령도 없음.

## 2. 독립 Cloudflare Pages Direct Upload — 승인 후 수동으로만
공식 문서 https://developers.cloudflare.com/pages/get-started/direct-upload/ (2026-11-30 갱신) / https://developers.cloudflare.com/pages/configuration/serving-pages/.
1. 총괄 승인, 사용자가 Cloudflare 계정/권한/플랜과 비용 여부를 직접 확인. 실제 계정/프로젝트는 현재 생성하지 않음.
2. Cloudflare dashboard → Workers & Pages → Create application / Get started → Pages Direct Upload (Drag and drop). 고유한 QA 전용 프로젝트명 예: vocab990-qa-<고유문자>. 실제 할당 주소를 기록; 이름 사용 가능 여부 미확정. Pages Direct Upload는 추후 Git integration으로 바로 변경할 수 없다는 공식 제한 있음.
3. V3.3.9-baseline.zip만 업로드하고 **시험 프로젝트의 production deployment**(운영 앱 배포가 아님) 생성. 할당된 https://<QA-PROJECT>.pages.dev/ 를 고정 origin으로 사용. preview/hash URL 및 운영 github.io의 다른 경로 금지.
4. HTTPS 정상, root index, manifest, icon, sw.js 응답/해시 확인. Cloudflare HTML 경로 리디렉션을 고려해 후보 SW는 canonical root를 사용. 공급자 edge가 자산 바이트를 변형하거나 redirect/missing SPA fallback 응답을 반환하면 후보의 엄격한 hash 검증은 실패할 수 있음; 실제 업로드 시 원인 조사. 사이트 캐시/저장소 삭제로 문제 숨기지 않음.
5. 아래 V3.3.9 시험 기록을 생성한 후 같은 QA 프로젝트에서 Create a new deployment → production 환경 → V3.4.0-candidate.zip만 업로드. 실제 할당된 동일 hostname을 확인. 운영 Pages 설정/브랜치 변경 금지.
6. 이후 실패 수정 시 새 release marker 3파일 및 4자산 해시 재생성·CI 후에만 별도 승인된 새 candidate upload. V3.3.9로 무조건 rollback 금지. 기존 V3.3.9와 신규 state가 공존하는 경우 코드 rollback은 데이터 rollback이 아님.

## 3. 기기 실측 계획 — Safari / 홈 화면 PWA 각각
Safari/PWA storage 공유 여부를 가정하지 않는다. 각 환경에서 V3.3.9를 먼저 실행한 후 자체 합성 기록 생성. 동일 QA hostname에서 버전 전환. 먼저 Safari/PWA 각각 backup 내보내기, 합성 데이터의 record, known/learn, due/interval, correct/miss, star, days, session ID/cursor, goal/target/exam/visuals를 기록. 운영 데이터는 절대 사용하지 않음.
- V3.3.9: known/learn/복습/북마크 및 설정, 진행 세션 생성, 외부 JSON backup. 홈 화면 추가 및 실행.
- V3.4.0: 구버전 탭·PWA 종료 안내, migration 동의 전후 원본 확인, ID 고정 매핑, 설정/통계/일정/세션 비교. migration 동의와 SW 전환 동의 구분. 거부→다시 시도, 학습 중 업데이트 안내 지연→일시정지 후 표시, 다른 탭 차단, 승인 후 전환.
- Web Locks API 및 secure context 지원 확인, stale writer 및 실제 V3.3.9 tab write 감지. 시험 origin에서만 충돌을 의도적으로 재현. 정상 사용 불가 시 출시 차단.
- 화면 백그라운드 이동/잠금/복귀, Safari 탭 전환 및 홈 화면 PWA 재실행. 실제 hidden→visible 여부와 안내 재표시 관찰.
- 비행기 모드(물리 network off), 종료/재실행, 학습 및 저장, 재연결 이후 raw/revision/세션 보존.
- 정상 backup 복원(취소/확인), 잘못된 JSON/미지원 version/unknown ID 거부, snapshot 및 외부 backup 복구. quota 스트레스는 합성 데이터와 QA origin에서만, 원본 보존 확인; 저장소 삭제를 일반 복구 방법으로 안내 금지.
- cache missing/실패 release 시험은 QA origin에서만 Safari Web Inspector 등 검증 가능한 방법으로 진행(실기기에서 정확한 캐시 제어가 불가능하면 NOT RUN으로 표시). 동일 릴리스 온라인 복구 및 다른 바이트 거부. 구버전 자동 복귀 금지.
- 오프닝, 카드·검색·설정·분석 UI 및 Safe Area, 발음, 사용자 체감 로딩/저장 시간. 02번 디자인 무변경이나 실제 시각 회귀 필요.

## 4. 기록/합격
기기 모델, iOS 버전, Safari/PWA 구분, 주소, 배포 SHA/파일 hash/시간, 관찰 결과 PASS/FAIL/NOT RUN, 오류 로그(합성 데이터만), 원본/백업 비교 증거를 TEST_CHECKLIST 및 PROJECT_STATUS에 기록. 주요 iPhone에서 Web Locks 미지원/쓰기 불가, 기록 손실/오연결, 필수 offline 실패, 업데이트 실패 또는 필수 시험 미검증 시 출시 차단. 최종 P0 및 V3.4.0 정식 배포는 00번 별도 승인. 현재 실제 시험 배포와 iPhone 시험 모두 NOT RUN.
