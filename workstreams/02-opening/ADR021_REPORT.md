# ADR-021 — UX-02 오프닝 재생 안정성 결과 / HOLD
2026-12-02 KST · 독립 준비만. ENGRAM XV / APOTHEOSIS 및 4K 우선 정책 동결. 00 승인 지시서 blob 2de8e6d41af6386213d505763b4486dee945ae4a 직접 확인. main V3.4.1 index blob fb7b42ac8b3a32c57ea8cef386c42f66ae245377 / sw.js 83a9e0b1384f7a0f34165f8b3acba2668b482403, ui-3 QA index blob 1c5c64653051e59d0efbe713942dfa57f2b47e42 및 ADR020 지시서 읽기만 수행. 두 브랜치 변경 없음.

## 무결성 및 범위
- 승인 ZIP SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025, CRC, manifest, 내부 5개 파일 SHA256 및 ffprobe 사양 재검증 PASS. Node 실제 MP4 hash 검사 PASS. 기존 MP4/WAV/제작 소스 무변경. CI용 영상은 자체 생성 black/lime test box 및 220Hz sine, 별도 synthetic fixture; 승인 디자인 영상 아님. 참고 원음 및 파생 파일 미사용, 법적 비침해 보증 없음.
- 역사적 gate.mjs, gate-test.mjs, mock.html, optional-media.mjs, REPORT.md와 이전 2 PASS / 2 FAIL 기록 보존. 신규 gate-v2.mjs, gate-v2-test.mjs, adr021-original-test.py, adr021-http.py, adr021-sw.mjs, synthetic-ci.py 및 독립 workflow 등록. 코드 및 workflow 기준 commit 2f42e7f1a0f33a9d21572f8e0227746feda61e2f (실행 CI 확인 전). gate-v2 blob b38e6ba9ad3f77588cae0b1fbeac02f2c4ff5c9e. 동결 원본/합성 MP4 및 승인 음원은 GitHub 미등록.

## 구현
- `HAVE_ENOUGH_DATA`(readyState >=4) 준비 및 launch 재검사; 선행 play/seek/배속 변경 없음. 기존 >=2보다 보수적으로 준비 부족을 정적 진입 처리. 준비 전체 3500ms 기본, 4K 70% slot(2450ms), FHD 남은 시간(실험 정책, host boot 지연 예산 아님). per-attempt abort, bounded wait, 이벤트 정리, 늦은 결과 무시. host-ready에서 준비를 기다리지 않음. 단일 decoder. 실제 재생 시작 뒤 FHD 재시작 금지.
- 5000ms 단일 추가 지연 제한 유지; `timeupdate`/first-frame/playing/promise에도 deadline 확인, ended와 media time 및 nativeEnded 진단 기록. deadline 종료는 mediaTime 4.9여도 실패. JS/OS scheduling jitter 때문에 strict real-time 상한 보장 불가. mute retry 최대 1회, 실제 유음 자동재생/iOS 동작 보장 아님. motion change/pagehide/host-protection/skip 및 stale promise 방어.
- 독립 QA worker는 versioned optional media GET만 범위로 하며 검증된 full-200 cache에서 200/206/416 반환; cache corrupt 제거, 미스 시 network 또는 503. production worker/필수 shell/학습 데이터 미사용. 전체 offline PWA shell 시험과 동일하지 않음.

## 검증 결과 (실제 원본 vs synthetic 구분)
- Node v22.16.0: 실제 승인 MP4 바이트를 사용한 역사적 시험 18/18 + 개선 시험 23/23 = 41/41 PASS, 0 fail/skip. DOM/decoder/네트워크/cache는 모형, SHA/Response/Range는 실제 Node Web APIs. `adr021-node.log`.
- 실제 Chromium 144.0.7559.96 standalone set_content (HTTP/SW 미사용), exact approved MP4 주입: 2회 x 4 = 8/8 PASS. 1회차 4K ended 4961.4ms, first frame 42.2ms, 294 total/0 dropped; FHD 4961.6ms 294/0; FHD audible denial injection then muted retry 4961.5ms 294/2; skip/layout PASS. 2회차 4K ended 4961.4ms 294/1; FHD 4961.4ms 294/0; muted retry 4961.8ms 294/0; skip PASS. 실제 ended/nativeEnded 및 currentTime 4.9 확인; 실제 소리 청취 아님. 적은 반복 수 및 한 환경의 결과, 원인 확정/모든 기기 완주 보장 아님. 이전 실패 원본 기록 유지.
- Synthetic local fixture generation (FFmpeg 7.1.5, H.264/AAC, 4.9s, 294 frames, same resolutions), ffprobe + ffmpeg -xerror full decode PASS; 동일 Node 41/41 PASS (별도 synthetic evidence). `adr021-synthetic.log`. CI는 임시 작업 디렉터리에서 synthetic manifest 및 mock import 교체만 수행; production frozen manifest 변경 없음.
- 실제 local HTTP: Chromium navigation ERR_BLOCKED_BY_ADMINISTRATOR; WebKit executable absent. 관리자 정책 우회하지 않음. HTTP cache/offline/worker Range 및 WebKit의 실측 결과 확보 못함. `adr021-http.py`는 19개 시나리오(4K/FHD playback, denial/muted, pre-play fallback, pending, motion, failure, timeout, background, cache offline hit/missing/corrupt, range, layout, host protection, stale, worker range, page errors)를 구현; 아직 HTTP PASS count 없음.
- GitHub Actions `.github/workflows/opening-qa.yml` 독립 branch push only, contents:read, pinned checkout/setup-node SHA, Node exact 22.16.0, Python Playwright 및 직접/전이 pip 버전 고정, ubuntu-24.04 runner와 apt ffmpeg 설치 버전은 고정되지 않으며 버전 로그 기록. Chromium/WebKit matrix, synthetic local generation, Node and actual HTTP test, failure exit nonzero. Workflow와 코드 fetch 및 blob 일치. GitHub connector combined status [] / PR-only workflow run lookup [] 및 public workflow/API inaccessible: push run ID/jobs/logs 미확보, 실행 여부/결과 미확인. CI 설정 등록을 실제 실행 성공으로 간주하지 않음. 승인 media CI artifact 등록 없음.

## 남은 문제 및 판단
독립 구현 완료, 로컬 원본 재생 개선 확인. 실제 HTTP/WebKit/CI 결과 및 반복 기기 성능·메모리·오프라인 PWA/Safari·권리·운영 회귀 미검증. 4K 우선 정책은 유지하되 최종 출시 승인 HOLD. 06 ui-3 QA 이후 총괄 별도 승인에서 실제 iPhone 시험/통합을 결정. 5초 상한과 4.9초 완주 동시 보장 불가. 영상/음향 변경, 운영 코드/main/배포, 사용자 추가 디자인 평가 없음.
