# ADR-030 · v0.5.2-alpha.1 독립 시험 후보

**부분 개선 / 활성화 HOLD.** 캐시 설치 요청이 실제 HTTP 503으로 거절돼도 두 엔진에서 내장 셸로 재실행할 수 있다. WebKit 영구 프로필의 CacheStorage 항목 소실과 offline 플래그 사용 시 탐색 실패는 미해결이다.

- [승인](https://github.com/sowhatareyoudoing/vocab990/commit/0e48514f8d8b02a0db796e84c6dd9761cc4de879) · 기준 `5ba82800bb8bbda9eb72c0b0a9848392056cd0cc` · [실행 0424d8cf89e036f0f8ebdf240782a72e43d09127](https://github.com/sowhatareyoudoing/vocab990/commit/0424d8cf89e036f0f8ebdf240782a72e43d09127)
- [기존 WebKit 원본 로그](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146561) · [Chromium 대조](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47022686929/job/143968146536). 당시 Ubuntu WebKit은 온라인·cold 모두 두 자산의 page/worker 캐시 조회가 null이었고, embedded 응답 해시만 일치했다. offline 플래그에서는 탐색 오류가 났다. 이 CI의 FAILURE를 유지한다.
- 변경은 `workstreams/03-learning/phase4/server.cjs`와 `browser.cjs` 두 파일이다. 전자는 시험용 캐시 설치 거절을 격리하여 이미 worker에 포함된 두 고정 응답의 활성화를 허용한다. 후자는 설치 실패 주입, 대상별 실행, 셸 바이트 해시 및 정상 종료 전후 전체 준비 백업 해시 비교를 추가한다. 일반 캐시 검증은 누락 시 계속 실패한다. 후보명은 시험 묶음에 적용하며 기존 준비 기록의 버전 필드는 그대로다.

## 기준 재현 및 원인 범위

Windows, Node 22.16.0, Playwright 1.56.1, Chromium 141 및 WebKit 26, loopback HTTP와 새 합성 프로필을 사용했다. 기준 SHA에서 서버를 실제 종료하는 기존 시험만 각 엔진 1회 실행했다. Chromium은 PASS, WebKit은 FAIL. WebKit에서 캐시 이름은 존재했으나 종료 전부터 명명된 캐시의 keys()가 빈 배열이었다. 명시적 cache.match 및 전역 caches.match 모두 누락됐다. 서버 종료 후에만 생기는 현상이라는 설명은 재현 결과와 맞지 않는다.

WebKit에서 addAll을 절대 URL의 put으로 바꾼 격리 실험도 동일하게 실패했다. worker를 등록하지 않은 새 페이지에서도 같은 프로필 방식으로 새 캐시에 'abc'를 넣은 직후 원래 핸들·새로 연 핸들·전역 조회 모두 누락됐다. 메모리 프로필에서는 동일한 세 경로에서 'abc'가 조회됐다. 영구 프로필의 캐시 경로까지 원인을 좁혔다. WebKit 내부 디스크 동작, 실제 Safari와의 동등성, 플래그 탐색 오류의 내부 원인은 확정하지 않았다.

## 실행 결과

| 조건 | Chromium | WebKit |
|---|---|---|
| 정상 설치 → 프로필 정상 종료 → 서버 종료 → 같은 프로필 재실행 | PASS | FAIL. 내장 HTML/JS 바이트와 준비 백업은 일치. 온라인과 재실행 후 page/worker 캐시 모두 누락 |
| 별도 프로필에서 위 절차에 setOffline(true) 추가 | PASS | FAIL. page.goto 내부 오류, 이후 증거 조회 미실행 |
| 캐시 설치 요청에 실제 503 → 정상 종료 → 서버 종료 → 재실행 | PASS | PASS. 두 엔진 모두 503 응답 2회, 실제 내장 응답 2/2와 준비 백업 일치. 주입 시험은 캐시 부재도 확인 |

서버 종료 후 읽힌 셸 SHA-256은 HTML `543ef483600ea67b37d4e4b6e6d11723246a7ebef769f042c5bbfcbe73f94924`, JS `a6887e419e0834dd141fbd6f56c56bb2fd5012be678ed65b1348300e0f6f78e7`. 탐색이 성공한 경우 정상 종료 전후 IDB 전체 준비 백업 SHA-256은 모두 `1d2d0f82c6e8a945385df84c40f2f42f8de995d1e64f67b04b0c3d95e5c44cf4`였다. 구 writer 권한 판정은 HOLD_LEGACY_WRITER였다.

### 재현 명령

기존 Playwright 1.56.1과 해당 브라우저가 준비된 독립 체크아웃에서 실행한다.

```sh
node workstreams/03-learning/phase4/browser.cjs chromium cold-server-stop cold-emulation cache-install-503
node workstreams/03-learning/phase4/browser.cjs webkit cold-server-stop cold-emulation cache-install-503
```

Chromium 종료 코드 0, WebKit 종료 코드 1. 실제 서버 종료와 offline 플래그 시험은 별개 프로필이다. 로컬로 필요한 증거를 확보해 신규 CI나 수치·대규모 저장 회귀는 실행하지 않았다. FSRS·저장 스키마·키·원본 기록 보호 계약 및 운영 코드는 변경하지 않았다. 최초 SIGKILL 원본 손실, 구 writer 퇴역, StorageManager, 물리 내구성과 ADR-017 QA HOLD는 기존 판정을 유지한다. 실기기·실제 데이터·배포는 범위 밖이다.
