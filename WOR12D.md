# WOR12D 모바일 내부 검토
활성 브랜치는 wor12d-dev다. 앱은 wor12d/alpha07-review-candidate-01에 있고 개발 의존성은 wor12d/arch-01의 잠금 파일을 사용한다.

## Windows 검토
x64 Windows용 ZIP을 풀고 START-WOR12D.cmd를 두 번 클릭한다. 포함된 Node.js 22.16.0이 127.0.0.1:18771에서 실행되고 빌드 식별자가 응답하면 수동 학습 화면이 열린다. 재실행하면 같은 빌드의 서버를 재사용한다. 포트의 다른 서비스를 임의로 종료하지 않는다.

## 제품 상태와 데이터
24개 의미의 고정 패키지는 PR86의 SHA-256 및 카드별 바인딩을 사용한다. manual.mjs는 자기평가·FSRS·건설을 한 원장에 반영하고 IndexedDB 트랜잭션에서 이전 기록을 확인한다. 동일 원장에서 3D 시설을 투영한다. 그래픽을 열지 않아도 학습할 수 있다.
백업은 콘텐츠 식별자와 가상 시각 정책, 전체 원장을 포함한다. 복원 시 체크섬과 기록 재생, 시각 규칙을 검증해 전용 조회 슬롯에 한 번만 추가한다. 파일이나 텍스트로 보관할 수 있다. 체크섬은 손상 검사용이다.
수동 슬롯은 시험용 가상 시각을 사용한다. 개인 시각 시험과 시각 복구는 독립 합성 슬롯이다. LOCAL-QA-02는 오류 이후 기존 도메인에서 관측한 최대 단조 시각까지 비교한다. 실제 어휘의 기기 시각으로 전환하려면 수동 슬롯에 수명주기 보호 예약과 커밋 영수증을 결합한 뒤 중단·재시작 시 경계를 검증해야 한다.

## 빌드와 검증
Node.js 22.16.0에서 wor12d/arch-01에 npm ci --ignore-scripts --no-audit --no-fund 실행 후 깨끗한 커밋에서 아래 PowerShell 7 명령을 실행한다.

    pwsh -File scripts/package-wor12d.ps1 -Destination ../mobile-windows.zip
    Expand-Archive ../mobile-windows.zip ../mobile-windows
    pwsh -File scripts/package-mobile-ios.ps1 -WindowsPackage ../mobile-windows -Destination ../mobile-ios.zip

시각·복구는 node --test wor12d/alpha07-local-domain-01/domain.test.mjs, 수동 학습은 앱 디렉터리에서 node --test manual.browser.test.mjs로 확인한다. Edge를 선택하려면 WOR12D_BROWSER_CHANNEL 환경 변수를 msedge로 지정한다.

## iPhone 후보
iOS ZIP의 ios/App/App.xcodeproj를 macOS의 Xcode에서 열어 개인 서명 및 실기기 실행을 검토한다. 첫 네이티브 빌드에서 Xcode가 고정된 Capacitor Swift 패키지 8.6.3을 가져온다. 전용 앱 ID com.gongbuowl.wor12d.mobilereview와 로컬 번들 원점 capacitor://review.wor12d.invalid를 사용한다. 서버 URL, 서비스 워커, 외부 호스팅은 구성하지 않는다. 오프라인 리소스는 앱에 포함된다. 실제 WebKit의 보안 API·IndexedDB·WebGL·파일 공유와 오프라인 재실행은 서명된 실기기에서 확인해야 한다. 실제 사용자 기록, 운영 배포, 콘텐츠 권리 확정은 보류 상태다.

## MOBILE-DEVICE-01
PWA는 동일한 manual.html을 별도 Vite 모드로 빌드한다. Windows 후보는 START.cmd로 127.0.0.1:18772에 실행한다. 기존 18771과 저장소가 분리된다. 첫 실행에서 오프라인 준비 완료를 확인한다. 기기 시각 슬롯은 시험 응답 전용이다. 각 쓰기에 예약, 기기 벽시각·단조 시각 표본, 원장 재생, 읽기 확인을 적용한다. 불확실한 예약은 쓰기를 차단하며 복원은 조회 전용이다. 기기 시각은 인증 UTC가 아니다. 세션당 회상 한도와 별개로 기기 시험 슬롯은 최대 512개 작업 묶음이다.
서비스 워커는 설치 시 파일별 SHA-256을 확인하고 새 버전이 대기하면 모든 앱 창을 닫은 뒤 교체한다. 오프라인 손상 파일은 차단하고 연결 시 다시 검증한다. 캐시 교체는 IndexedDB를 삭제하지 않는다.
기존 Windows 패키지를 푼 폴더를 사용해 아래 명령으로 재현한다.

    pwsh -File scripts/package-device-review.ps1 -WindowsPackage ../MOBILE-REVIEW-01-final -Destination ../device.zip

독립 HTTPS 후보는 -PrivateOrigin https://device-review.invalid 로 예약 원점을 지정해 생성했다. 실제 승인 후 별도 도메인으로 다시 빌드해야 한다. Cloudflare Access에서 별도 애플리케이션과 허용 계정을 지정하고 모든 경로에 인증을 적용한다. Worker 설정은 wrangler.toml.example의 REVIEW_ORIGIN과 동일해야 한다. ACCESS_ISSUER, ACCESS_AUD, REVIEW_EMAIL, ACCESS_JWKS는 비공개 배포 설정에서 제공한다. 서명키 교체 시 JWKS 갱신이 필요하다. 외부 공개·사용 권한 및 배포 승인 전 REVIEW_APPROVED는 no로 유지한다. 미인증 경로, 기본 workers.dev 주소와 미리보기 URL은 닫아 둔다. HTTPS 후보는 시작 시 재인증을 요구한다. 연결이 끊긴 상태에서 새로 시작하려면 인증 만료와 접근 철회를 반영하는 별도 오프라인 권한 설계가 필요하다. 기존 호스트·실사용 기록과 분리한다. iPhone Safari 홈 화면 설치와 실제 기기 재시작은 배포 이후 검증 대상이다.

### DEVICE-REVIEW-GATE
계정의 Workers 서브도메인으로 확인한 후보는 wor12d-device-review-internal.yoosj07.workers.dev다. 이 원점으로 빌드한 후보의 설정 예제는 앱 원점과 일치한다. PR80 어휘 24개와 기존 3D 자산의 소유자 전용 외부 호스팅 권한 확인이 남아 있다. Wrangler 로그인은 확인했으며 Zero Trust 조직 조회는 403을 반환했다. 대시보드에서 이 계정의 무료 Access 이용 가능 여부와 별도 Worker 정책을 확인한 뒤에만 게이트를 연다.

## 학습과 기지 통합
수동 학습 화면에서 새 단어와 복습 대기 수를 표시하고, 정답을 공개하면 문맥 번역과 의미 범위를 함께 보여 준다. 기기 시각 시험 슬롯은 학습을 마친 뒤 세션 종료를 저장한다. 기지에서는 같은 저장 원장의 시설을 선택하고 회전·배치를 미리 보며, 연구소 건설과 시설 업그레이드를 실행한다. 백업으로 불러온 슬롯에서는 시설을 둘러볼 수 있다. 원장 저장 중 학습과 건설 조작을 잠그며, 저장 오류 후에는 쓰기를 보류한다. 배경과 라이팅은 수동 기지 화면에 적용한다. 3D 자산은 기존 V3 묶음을 사용한다.

## PRODUCT-02
수동 앱은 학습과 기지 탐사를 탭으로 제공하며, 전환 중 회상 상태를 유지한다. 연구소 Lv.1·2와 중앙 사령부 Lv.1의 표시용 복셀 메시를 다시 만들었다. 연구소 관측 프레임과 단계별 패널, 사령부 지붕 구조, 합금·유리·발광 부품은 기존 시설 식별자와 배치 범위를 사용한다. 기지 외곽 암반, 별 배경, 실제 그림자, 시설 확대를 수동 렌더러에 적용한다. 학습 계산, 보상·건설 비용, 저장 원장과 다른 시설 자산은 기존 구현을 사용한다.

## PRODUCT-03
홈은 오늘의 복습 대기, 새 단어, 학습한 단어와 복습 일정을 보여 준다. 완료 화면의 자기평가 집계와 기지 Credits는 따로 표시한다. 내부 로컬 모드에는 PR86에서 의미·문맥·번역을 다시 확인한 8개 의미만 추가했다. blanket, suitcase, rinse, yawn, dusty, shallow, aloud, indoors를 사용한다. PR86의 예약 lexeme/sense ID를 유지하고 전용 카드 ID, 원장 핀, 저장 및 복원 슬롯을 부여한다. 기본 24개 패키지와 기존 기록에 마이그레이션을 적용하지 않는다. 사람 검수와 외부 이용 권리는 보류 상태이며, 지정 HTTPS 모드에는 추가 어휘를 포함하지 않는다.
발전소·생태 시설·데이터 센터·격납고 Lv.1은 기존 배치 범위에 새 복셀 메시를 적용한다. 같은 시설 배치에서 카메라와 선택만 바뀌면 시설 메시와 그림자 맵을 재구성하지 않는다. Edge 390×844 소프트웨어 렌더링의 2.4초 회전 관측에서 최종 11,522 삼각형, 41 draw calls, 프레임 간격 P95 83.4ms였다. 실기기 수치는 측정하지 않았다.

## 내부 베타 연속 개발
기기 시각 슬롯에서 명령과 표본을 한 번의 원장 재생으로 검증한다. 저장 완료 후 확인만 끊겼다면 원장과 예약의 결합 증거를 확인해 이어서 학습할 수 있다. 저장 여부를 증명할 수 없는 예약과 이전 형식의 미확정 예약은 읽기 전용을 유지한다.
PR86에서 검수한 생활 어휘 16개를 로컬 학습 슬롯에 추가했다. 기본 24개, 일상 8개, 생활 16개의 기록과 백업은 각자의 콘텐츠 핀을 사용한다. 홈은 최근 7일의 회상 횟수와 복습 자기평가를 보여 준다. 3D 기지의 선택형 둘러보기는 기존 오프닝의 건너뛰기·백그라운드 중단 원칙과 기존 카메라 궤도를 재사용한다. 모션 감소를 켜면 한 번의 시점 전환으로 대체한다.
