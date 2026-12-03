# BUG-UI-004 · 06-2 독립 iPhone QA 인계 (BUILD ONLY / HOLD)

V3.4.1 운영 기준 e19e4a8e3b5300d8e8853c403e32cb64c379b3dc와 후보 9ccff7ee57088c238e7ebcc8abd11c24d9fe816c만 사용한다. 저장 모듈은 release marker 외 바이트 동일, schema 2, legacy24-v1, 영구 ID 24개 및 현재·prev·legacy 키를 보존한다. FSRS 변경 없음. 운영 V3.4.1, 기존 ui-4 origin·서비스 워커·설치·백업에는 접근하지 않는다. BUG-UI-004 OPEN. 새 배포/기기 시험은 별도 승인 전 실행하지 않는다.

## 빌드와 서버 사전 확인
이력이 있는 저장소에서 python qa/ui004/build.py <새 출력 폴더>를 실행한다. 생성 ZIP은 루트에 정확한 런타임 5개만 담고 바이트를 재검증한다. 두 버전은 혼합하지 않는다. 보관 기준은 SHA256-MANIFEST.json의 ZIP 및 개별 파일 해시다.
향후 00이 승인할 별도 HTTPS origin에만 배치한다. 먼저 GET으로 루트/index 별칭, 모듈의 release 쿼리, sw.js, manifest, icon 응답의 최종 URL/HTTP 200/MIME/본문 SHA-256, scope/start_url, HTML·모듈·SW 식별을 기록한다. 인증서 예외·캐시 삭제·강제 갱신 없이 검증한다. 일치하지 않으면 기기 확인을 중단한다.

## 최소 기기 매트릭스 (06-2)
1. 독립 origin의 Safari와 신규 격리 홈 화면 PWA를 별개로 기록한다. 기존 설치는 보존한다. 모드·iOS·기기·release·controller/registration 상태를 기록하고 동시에 둘을 쓰기 상태로 열지 않는다.
2. 합성 기준 상태에 북마크·목표·시험일·중단 세션을 만든 후 외부 합성 백업을 확보한다. 현재·prev·legacy와 revision을 구분한다. 실제 개인 기록·백업을 수집하지 않는다. baseline→후보 전환은 승인된 해당 origin에서만 진행한다.
3. 각 모드의 온보딩/설정에서 날짜를 바꾸지 않고 닫기, 편집 도중 값이 저장되지 않음, 정상 네이티브 picker 선택·확정, 취소, 비우기, 다른 UI로 이동, 비정상·미완성 입력 처리를 관찰한다. 확정 후 재실행해 시험일이 유지되는지, 취소 후 이전 값인지, 저장 보호·중복 커밋·포커스가 정상인지 기록한다. iOS에 조작 자체가 없는 항목은 N/A 및 대체 관찰을 명시한다.
4. 북마크·목표·중단 세션·기존 ID의 보존을 대조하고, 보호 경고·예기치 않은 revision·중간 연도·읽기/쓰기 불확실 시 즉시 쓰기를 멈춘다. 재설치·삭제·자동 롤백은 금지한다. 정확한 SHA, 환경, PASS/FAIL/NOT RUN, 제한된 합성 증거와 00 결정을 06-2 보고에 남긴다.
