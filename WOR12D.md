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
