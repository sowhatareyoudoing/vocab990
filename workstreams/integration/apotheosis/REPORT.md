# 00-3 개발 총괄 제출 · ADR-029 APOTHEOSIS 독립 통합 후보

**판정 — 독립 iPhone QA 진행 권고, 정식 출시 보류.** 운영 V3.5.0을 기준으로 만든 v3.5.1-rc.1에서 날짜·저장·복구·업데이트 회귀와 합성 오프닝 시험을 통과했다. Windows Edge에서는 원본 수동 재생이 가능했지만 자연 시작에서는 한 번도 재생되지 않았다. iPhone 원본 재생과 배포 권리는 미확인이다.

## 기준 및 변경

- 브랜치 `integration/v3.5.1-apotheosis`, [실행 SHA dffaa0e59ccea53bf1596fa44e28af013014157d](https://github.com/sowhatareyoudoing/vocab990/commit/dffaa0e59ccea53bf1596fa44e28af013014157d). 운영 기준 `31153245cba0f67b375e33cdf0c44085ac57bc27`, 트리 `2081221503d78fe92008c34513a0c7260b8bbd06`. [전체 구현 차이](https://github.com/sowhatareyoudoing/vocab990/compare/31153245cba0f67b375e33cdf0c44085ac57bc27...dffaa0e59ccea53bf1596fa44e28af013014157d).
- 운영 근거는 [출시 QA](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47269933272), [배포](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47277994653), [HTTPS 검증](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47278313473) 및 총괄 기록 `77e2f5eabd0873c6b4337470f0e4101b0c55cabb`, `d49c0f33b2c4049c019e1a1f49907e418ba1ee7e`이다.
- ui-5 `07271a74198fec32e1e0aea788a0169b39af5adb`의 모달, 준비·재생 제어기, 설정 재생·보호 화면 연결을 선별 반입했다. 원본 QA `8a35cca5554cd1248c91c17603e13ab3715da09a`에서 ZIP 공급기와 측정기를 재사용했다. 과거 740회·250회는 이번 시험 실적에서 제외했다. [ui-5 보고서](https://github.com/sowhatareyoudoing/vocab990/blob/9610f1204681d096214656393d6b34c527c1f6b1/workstreams/integration/ADR029_REPORT.md)
- 구현 변경 파일은 아래 12개다. 이 보고서가 별도의 13번째 파일이다.

```text
index.html
sw.js
data-safety.js
.github/workflows/apotheosis-rc.yml
workstreams/integration/apotheosis/host.cjs
workstreams/integration/apotheosis/measure.cjs
workstreams/integration/apotheosis/package.cjs
workstreams/integration/apotheosis/release-tests.py
workstreams/integration/apotheosis/supply-store.js
workstreams/integration/apotheosis/supply.html
workstreams/integration/apotheosis/supply.js
workstreams/integration/apotheosis/update.cjs
```

## 사용자 동작 및 데이터

4K 우선 준비 후 재생 전 FHD를 시도한다. 앱 시작 시 준비가 끝났고 보호 경고·중단 세션 등의 우선 조건을 만족할 때만 영상을 표시한다. 기본 무음, 사용자 동작으로 음향 활성화, 건너뛰기, 동작 줄이기, 보호 화면 우선 및 단일 종료를 유지한다. 정상 완주는 native ended와 mediaTime ≥ 4.89초를 모두 요구한다. 재생 시점에 건 5초 타이머는 JS 스케줄링에 따라 조금 늦게 호출될 수 있다. 준비를 기다리기 위해 학습 진입을 멈추지 않는다.

운영 데이터 모듈은 RELEASE만 변경했다. 저장 appVersion 3.5.0, schema2, legacy24-v1, 24개 영구 ID와 순서, 날짜 편집·확정·비우기, 중단 세션·북마크·설정·이전 스냅샷 계약을 보존했다. 운영 디자인, ENGRAM XV 아이콘과 전환, 매니페스트, Service Worker 설치·사용자 승인 업데이트 절차를 유지했다. SW 릴리스 식별자와 셸 해시를 갱신했다. 기존 V3.5.0 브랜드 표기는 유지하며 정확한 후보 식별은 진단 RELEASE로 한다.

## 공급 및 권리

일반 앱은 현재 경로의 선택 영상 캐시를 읽고 전체 길이·SHA-256을 검증한다. 운영 사용자에게 영상을 전송하는 경로는 없다. Windows WebKit의 독립 시험에서 CacheStorage 공급 후 즉시 재조회가 실패했다. 이에 별도 시험 경로 `/adr029-private-qa/`에만 기존 독립 IndexedDB의 읽기 경로를 연결했다. 패키지의 supply.html에서 사용자가 직접 선택한 승인 ZIP을 로컬 검증하고 2개 영상만 전용 저장소에 기록한다. 이 경로에서도 앱은 학습 데이터와 분리된 읽기 전용 소비자다. 시험 패키지의 9개 런타임 파일은 후보와 바이트 단위로 같다. 원본·음향·ZIP은 GitHub와 Artifact에서 제외했다. 운영 공급 정책과 영상·음향의 배포 권리 승인이 별도로 필요하다.

| 실제 원본 | 바이트 | 이번 검증 SHA-256 |
|---|---:|---|
| ZIP | 4,338,913 | dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025 |
| 4K | 2,561,082 | 14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388 |
| FHD | 935,152 | a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07 |

## Ubuntu CI와 합성 시험

[Actions 47280420380](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380) **6/6 jobs SUCCESS**. 승인 출시 회귀 154/154, 운영 main → 후보 직접 업데이트 4/4, 합성 호스트 3/3으로 TAP 합계 161/161이다.

| 원본 로그 | 실적 |
|---|---|
| [Node](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/job/144864391390) | 동결 기준 13, 저장·카탈로그 39, ADR-008 20 |
| [브라우저](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/job/144864391255) | 동결 기준 2, 브라우저 8, 설정·온보딩 날짜 및 장애 주입 22 |
| [UI](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/job/144864390936) | 기존 통합·진단 15, 정확한 셸·레이아웃 3 |
| [PWA](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/job/144864391401) | 기존 32, Chromium·WebKit × 루트·하위경로에서 운영본 직접 업데이트 4. 사용자 승인, 기록 바이트, 오프라인 쓰기·재실행 확인 |
| [Chromium·Chrome](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/job/144864391230) 및 [WebKit](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/job/144864391163) | 3개 호스트 모두 합성 FHD 수동·4K 준비 완료 후 자동 재생에서 ended. 합성 Chromium은 VP9, Chrome·WebKit은 H.264 시험. 준비 시간을 확보한 4K 시험은 자연 시작 성공률에서 제외 |

각 호스트는 작은 화면, 보호 경고, 건너뛰기, 백그라운드, 거부·오류·정지와 기록 보존을 검사했다. 정지 watchdog 실측은 5000.2~5001ms. 별도 Windows Chromium·WebKit 시험에서 정확한 크기의 해시 불일치, 응답 지연, HTTP 206, 동작 줄이기 각각 정상 앱 복귀와 시험 기록 보존을 확인했다(8/8). 동작 줄이기에서 영상 조회는 0회였다.

## Windows 실제 원본

Node 22.16.0, Playwright 1.56.1. 새 임시 프로필과 루프백 HTTP, 합성 학습 기록만 사용했다. 인증서 예외나 보안 정책 변경 없이 실행했다. 아래는 같은 후보 9개 실행 파일로 측정한 결과다.

| 환경 | 자연 시작 | 수동 4K | 수동 FHD | 이미 열린 앱에서 서버·네트워크 차단 후 FHD |
|---|---|---|---|---|
| Edge 158.0.4370.45 | 0/3 완주, 준비 전 앱 진입 | 4/4 완주(메모리 측정 1회 포함) | 1/1 완주 | 1/1 완주, 4942ms, 294프레임 중 손실 0 |
| Chromium 141.0.7390.37 | 0/3 | 디코딩 실패 | 디코딩 실패 | 재생 실패, 앱 진입 |
| WebKit 26.0 | 0/3 | 디코딩 실패 | 디코딩 실패 | 재생 실패, 앱 진입 |
| Google Chrome 원본 | NOT RUN | NOT RUN | NOT RUN | Windows 관리 정책의 기존 실행 차단. Ubuntu Chrome은 합성 전용 |

Edge 4K 일반 수동 3회에서 준비 245.4~475.6ms, 첫 프레임 54.6~64.6ms, 정상 종료 4942.2~4943.2ms. 프레임 손실은 1/294, 1/294, 0/294였다. 별도 메모리 표본 실행은 준비 94.5ms, 첫 프레임 55.4ms, 종료 4941.5ms, 손실 1/294. 재생 중 프로세스 트리 working set 합계 776,413,184~783,679,488바이트(공유 페이지 중복 가능, 영상 단독 점유량 아님). FHD는 준비 65.4ms, 첫 프레임 43.4ms, 종료 4941.6ms, 손실 0/294였다. 세 엔진 모두 공급·수동 재생 시도 및 별도 열린 앱 오프라인 시도 전후의 합성 기록이 일치했다.

Windows WebKit은 코덱 지원 질의에 probably로 답했으나 실제 원본 준비에서 decode 오류가 발생했다. Chromium은 H.264/AAC 지원 질의가 빈 문자열이었다. HTTP 원본 측정에서는 앱이 HTTPS에서만 SW를 등록하므로 controller 대기가 20초 후 실패했다. **실제 원본을 공급한 프로필의 브라우저 완전 종료 후 오프라인 재실행은 NOT RUN**이다. 위의 열린 앱 시험과 Ubuntu HTTPS 셸 시험은 별도 결과다.

## 재현과 iPhone 확인

1. 실행 SHA를 독립 폴더에 체크아웃한다. Node 22.16.0에서 `npm ci --ignore-scripts --no-audit --no-fund` 후 Playwright 1.56.1용 브라우저를 준비한다. Ubuntu 전체 명령과 환경은 [고정 SHA 워크플로](https://github.com/sowhatareyoudoing/vocab990/blob/dffaa0e59ccea53bf1596fa44e28af013014157d/.github/workflows/apotheosis-rc.yml)에 있다.
2. `node workstreams/integration/apotheosis/package.cjs <새-출력-폴더>`. 생성된 `adr029-private-qa/SHA256.json`과 런타임 파일을 비교한다. [CI 패키지](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/artifacts/15815980014), [Chromium·Chrome 합성 화면](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/artifacts/15815905475), [WebKit 합성 화면](https://github.com/sowhatareyoudoing/vocab990/actions/runs/47280420380/artifacts/15815301695).
3. `node workstreams/integration/apotheosis/measure.cjs msedge <비공개-ZIP> <출력-폴더> <결과.json>`. 엔진 인수에 chromium 또는 webkit도 가능하다. 손상 ZIP 거부 → 정상 ZIP 두 해상도 → 새 프로필이 아닌 같은 시험 프로필의 재기동 3회 → 설정에서 수동 재생 → FHD 전용으로 반복한다. Windows 루프백 HTTP의 마지막 SW 대기 실패는 위와 같이 기록한다. 열린 앱 오프라인 재현은 FHD 공급 후 앱을 열고 준비 종료를 기다린 뒤 브라우저의 네트워크를 오프라인으로 전환하고 로컬 서버를 중지한 상태에서 설정의 ‘오프닝 다시 보기’를 누른다.
4. 실제 iPhone은 NOT RUN. 별도 승인된 신뢰할 수 있는 HTTPS 시험 origin과 합성 기록을 사용한다. Safari 및 홈 화면에서 빈 공급·양쪽 공급·FHD만 공급을 차례로 시험한다. 자연 시작과 수동 재생, 오디오 버튼·건너뛰기, 동작 줄이기, Safe Area·회전, 잠금·복귀, 서버 차단 후 완전 종료·재실행을 따로 기록한다. 실제 소리 출력·볼륨, 전체 294프레임, 첫 프레임·완주·종료 이유, 시험 데이터 전후 일치, 기존 날짜 보존을 확인한다.

**권고** — 수동 재생 후보로 독립 기기 검증을 진행한다. 배포 권리, iPhone Safari·홈 화면 원본 재생, 자연 시작의 제품 수용 기준과 지원 불가 환경의 처리에 대한 결정 후 출시를 재심의한다. 운영 main 병합·배포 및 기존 QA 서버 변경은 수행하지 않았다.
