# WOR12D 내부 개발
기준은 PR84 fec7100이다. 브라우저 앱은 wor12d/alpha07-review-candidate-01, 고정 의존성은 wor12d/arch-01에 있다. Node 22.16.0으로 해당 의존성 폴더에서 npm ci --ignore-scripts --no-audit --no-fund를 실행한다. Windows에서는 저장소 루트에서 아래 명령으로 현재 커밋의 패키지를 만든다.

    pwsh -File scripts/package-wor12d.ps1 -Destination ../review.zip

ZIP을 풀고 START-WOR12D.cmd를 실행한다. 브라우저에서 http://127.0.0.1:18771/wor12d-alpha07-review/ 를 연다.

## 경로별 상태
- LEARN은 24개 단어의 문맥·정답 공개·자기평가를 제공한다. 결과는 메모리에만 둔다.
- 통합 시험은 PR86의 패키지·카드 해시를 검증하고 등록된 24개 의미로 PR84의 FSRS·세션 제한·보상·세계 원장을 실행한다. 가상 일자와 자동 Good 응답을 사용한다. 완결된 시험 결과를 전용 IndexedDB에 한 번 추가하고 다시 열 때 전체 명령을 재생 검증한다. 버튼을 누르는 사람의 성취 기록은 수집하지 않는다.
- WORLD는 PR87의 회전·배치 미리보기와 PR84의 합성 건설·업그레이드를 사용한다. 미리보기는 저장하지 않는다. 세계 간 보상 이전은 없다.
- PR85의 개인 시각·복구·세계 저장 코드는 alpha07-local-domain-01에 별도 유지한다. 대상 검증은 node --test wor12d/alpha07-local-domain-01/domain.test.mjs 이다. 실제 시계 신뢰, 학습자 기록, 언어·권리 최종 검수, iPhone 검증은 보류 상태다.
- manual.html에서 수동 시험 슬롯을 생성한다. PR86의 공개 후 자기평가를 고정된 가상 시각에서 처리하고 FSRS·보상·건설을 같은 전용 IndexedDB 슬롯에 저장한다. 매 변경 전후 재생 검증과 트랜잭션 내 이전 기록 비교를 수행한다. 다음 과제는 이 프로필의 독립 백업·별도 슬롯 복원 및 실제 iPhone 검증이다.


## 검증 재현
패키지를 푼 디렉터리에서 server.mjs를 직접 실행할 수 있다. 수동 슬롯의 회귀 시험은 앱 소스 디렉터리에서 빌드 후 node --test manual.browser.test.mjs 를 실행한다. Windows의 설치된 Edge는 PowerShell에서 $env:WOR12D_BROWSER_CHANNEL='msedge' 로 선택한다. 검증은 임시 브라우저 프로필을 사용한다.
