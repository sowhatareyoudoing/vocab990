# UX-02 독립 통합 명세 — ENGRAM XV / APOTHEOSIS
2026-12-01 KST · 승인 지시서 Git blob 51c2e5a68250bd31df77148ed163488b23772619 · 공식 디자인 동결. 운영 통합 HOLD.

## 1. 소유권 및 경계
- 06번 V3.4.1 bootstrap/데이터 읽기·쓰기·복구·업데이트가 최우선. 이 작업은 그 코드/서비스 워커/저장 키를 변경하지 않는다. `finish`는 오프닝 터미널 알림일 뿐, host의 readiness 또는 data-safe를 의미하지 않는다. 오류/보호 화면이 필요하면 host가 `stop()`하고 화면을 직접 관리한다. Host만 최초 온보딩/기존 홈·세션 복구를 결정하며 idempotent하게 단 한 번 진입한다. Mock의 route는 실제 앱 데이터를 사용하지 않는다.
- `createOpening`은 문서당 단일 인스턴스를 host가 소유. `prepare` 1회, `launch` 1회. cold 신규 document에서만 재생 후보. reload/back_forward, BFCache/pageshow, visibility 복귀, 일반 탭/화면 이동, worker update에 의해 다시 실행하지 않는다. controllerchange를 재생 트리거로 사용하지 않는다. 실제 iOS의 cold/warm 식별은 navigation API만으로 보장되지 않아 통합 시 검증 필요. 보호 화면/초기화 실패에 `launch({hostSafe:false})` 또는 `stop()`.

## 2. 자산과 선택
- 승인 ZIP 4338913 bytes SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025. MP4 해시 및 크기는 optional-media.mjs의 고정 manifest. 둘 다 4.900초/294프레임/60fps H.264/AAC 48kHz stereo. 4K 2160×3840 2,561,082 bytes 우선; FHD 1080×1920 935,152 bytes 대체; 정적 브랜드 로고 최종. 원본 파일 재압축·편집 없음. WAV 및 제작 소스 보존용.
- `prepare({network:false,allow4K:true})`를 host 초기화와 병렬로 시작하고 host-ready에서 기다리지 않는다. 준비 단계 공통 3500ms 상한은 독립 실험값이며 host 지연 예산 아님. 검증 완료된 단일 Blob과 단일 video에 metadata/loadeddata 준비. 4K 부재/검증 실패/디코드 오류 시 남은 준비 예산에서 FHD 시도. `allow4K:false`는 실제 기기 검증으로 성능 부족이 확인된 경우만 host가 선택하는 입력. MediaCapabilities/지원 조회는 참고, 현재 자동 기기 분류 없음. 둘 다 미준비거나 host-ready에 늦으면 즉시 정적 로고/정상 진입, 로딩 화면 강제 대기 없음. 준비 뒤 실패하여 대체 준비가 완료되지 않았으면 정적 진입. 재생 요청 뒤 해상도 재시작 금지. 동시에 두 해상도 디코딩하지 않음.

## 3. 시간 및 실패 처리
- `launch()` 호출을 오프닝에 의한 추가 지연 t0로 정의. 이미 준비된 video에 1배속 play, 동일 5000ms deadline. 준비 시간은 host 준비와 실제로 겹칠 때만 별도이며 host가 영상 준비를 기다리면 안 된다. Mock의 준비 버튼은 시험 환경이지 실제 사용자 필수 행동이 아니다.
- `playing`, 첫 video frame callback, media currentTime, `ended`, wall time 구분. `ended`와 currentTime>=4.89가 5초 안에 확인돼야 정상 완료로 분류. media clock 4.9라도 `ended` 지연 시 deadline. 로딩/버퍼링/late play 시 타이머 연장 또는 playbackRate 변경 금지. 5초 목표와 완주 충돌 시 진입 우선. JS event loop/OS suspend 때문에 엄격한 실시간 상한을 보장할 수 없으며 실측 overshoot도 별도 기록. 현 시험 4K deadline 5001.4ms, 무음 재시도 5001.3ms로 목표 미충족. 향후 실기기에서 종료 여유/이벤트 스케줄링 검토, 디자인이나 5초 목표는 변경하지 않는다.
- AbortController + generation/serial + done latch. 완료 시 media pause/src 제거/load 및 object URL revoke, 이벤트/타이머 제거. 늦은 play promise는 무시. 준비 네트워크 abort는 최선 노력이며 digest/Cache.put 등 이미 진행된 작업이 즉시 취소되는 것은 아님. immutable hash URL을 사용; 데이터/정상 앱 상태 변경 없음. 한 번 끝난 gate 재사용 금지. Skip 버튼/Escape, reduced motion, visibility hidden/pagehide, host stop, media error는 즉시 터미널 처리. 정적 로고는 host bootstrap base에 남고 overlay는 즉시 사라짐; 별도의 강제 로고 표시 시간 없음. 종료 reason/선택/경과/프레임 통계만 독립 로그.

## 4. iOS 음향
- 기본 mute/defaultMuted/playsinline. 사용자가 소리를 허용한 선택은 host가 명시적으로 전달하고 가능한 사용자 제스처 내 play. 유음 자동 재생 보장 안 함; NotAllowedError 시 아직 재생/first frame 시작 전이고 남은 시간이 4.9초 이상일 때만 같은 영상에서 muted play 1회. 그 외/무음 거부/오류는 정적 진입. 별도 오디오 중첩 재생/강제 탭/기기 볼륨 변경 없음. 실제 iOS 정책 및 자동 재생은 실기기 시험 필요. WebKit 공식 지시서 링크 https://webkit.org/blog/6784/ (이번 조회 실패), Apple https://developer.apple.com/documentation/webkit/delivering-video-content-for-safari (JS 페이지, 본문 미확인). 지시서가 제시한 정책에 따른 보수적 설계이며 최신 동작 단정 금지.

## 5. 캐시와 오프라인
- 독립 선택 캐시 `ux02-optional-apotheosis-v1`; SHA256 version URL; CacheStorage hit마다 full 200/길이/hash 확인. 틀린 optional entry만 제거; cache read/write/quota 실패가 부팅을 막지 않음. 네트워크 full GET은 별도 허용된 비필수 준비 과정에서만, 순차 4K→FHD; 기본 host-critical 경로 cache-only. cache put은 검증된 바이트만 비동기. 첫 설치에는 영상이 없어 정적 진입할 수 있으며 이후 유휴 시 4K 우선 준비 권장, FHD는 4K 부적합/실패 시 준비. 저장 공간 회수 정책은 별도 통합 시 결정, 필수 shell/학습 저장소 삭제 금지. CacheStorage·WebCrypto 미지원/비보안 origin이면 정적 대체. 실제 운영 worker 수정 없음.
- 플레이어는 검증된 전체 바이트의 Blob URL로 재생하여 미디어 HTTP Range 경로를 회피하는 prototype. 운영 CSP blob: 허용 여부, 메모리 복제와 iOS Blob 디코딩 검증 필요. 향후 직접 URL 사용 시 Range 요청을 보존하고 검증된 full 200만 저장; single range 206(Content-Range/Length/Accept-Ranges), unsatisfiable 416 처리. `rangeResponse`는 독립 reference helper로만 단일 range 계산 시험, multipart/If-Range/HEAD 등 실제 SW 규격은 미구현. https://web.dev/articles/sw-range-requests 참고. 전체 PWA offline navigation/설치/활성화 시험은 본 prototype에서 미실시.

## 6. 실행 및 출시 게이트
- ZIP 내 `mock.html`, `gate.mjs`, `optional-media.mjs`, `assets/`를 같은 로컬 디렉터리에 두고 `python -m http.server 8765 --bind 127.0.0.1`로 독립 시험. 브라우저에서 http://127.0.0.1:8765/mock.html 로 이동, 선택 자산 준비→앱 실행. `?first`/`?resume` 경로 mock. 운영 origin 금지. `node --test gate-test.mjs`; `python verify-package.py /path/to/VOCAB990_APOTHEOSIS_FINAL.zip`; `python browser-test.py` 및 `python media-browser-test.py` (Python playwright 및 system Chromium 필요). 실행환경 차이로 실패할 수 있음. HTTP blocked 로그와 독립 브라우저 로그를 구분.
- 실제 iPhone 14 Pro Max 별도 QA origin, 4K/FHD 각각 Safari 및 설치 PWA 반복 cold/warm, 온라인/오프라인, first frame/media ended/elapsed, total/dropped frames 지원 여부, 사운드 자동재생/무음, 메모리 peak(가능하면 Xcode Instruments; JS heap은 전체 디코더 메모리 아님), skip/VoiceOver/safe area/보호화면/재실행/캐시 quota를 기록. 실제 하드웨어에서 4K 성공률/부팅 지연/FHD 비교 후 총괄이 최종 결정. 기기 시험 기준 횟수/수용 임계값은 별도 승인 전 제안으로만 유지.
- V3.4.1 안정화 이후 최신 stable base를 새로 읽고 선별 통합. 기존 UX-02 브랜치 전체 병합 금지. 01 전환 인터페이스, 06 bootstrap/cache 소유권 협의. 원본·파생 참고 음원 제외, 독립 합성 법적 비침해 보장 없음. 실제 권리 및 라이선스 확인, 공개 자산 등록/운영 코드/main/배포는 별도 승인 전 금지.
