# UX-02 ADR-021 최종 결과 및 총괄 승인 요청
2026-12-02 KST · 독립 구현 및 최종 합성 HTTP CI PASS / INTEGRATION HOLD
## 1. 결론
ADR-021 지시서 blob 2de8e6d41af6386213d505763b4486dee945ae4a 범위의 독립 구현, 시험 및 통합 명세 작성 완료. 최종 IndexedDB 영상 전용 후보는 실제 HTTP Chromium 143.0.7499.4 및 WebKit 26.0에서 각각 Node47/47 + gate29/29 + storage7/7 = 83/83, 합계 166/166 실행 PASS. Node47은 양쪽 runner에서 동일 세트 반복, 166개 서로 다른 시험을 뜻하지 않는다. CI는 자체 합성 영상이며 실제 원본/실기기 보증 아님. 원본 재생 간헐적 시간 초과와 권리/실기기/운영 회귀 미검증 때문에 INTEGRATION HOLD 유지. 독립 후보 채택·통합은 별도 총괄 승인 요청.
## 2. 최종 후보 및 증거
- branch feature/ux-02-cinematic-opening, 검증 소스 SHA 1459701b6080fe7cc5145d2161e05ead87d4d598. Run 46844455274 completed success: https://github.com/sowhatareyoudoing/vocab990/actions/runs/46844455274. Chromium job143333173431, WebKit job143333173808 모두 success. 원본 job log 재조회, adr021-final-chromium-ci.log / adr021-final-webkit-ci.log 보존. 초기 전체 gate CI 46844132085 Python nested quote SyntaxError는 1459701에서 수정, 기존 실패 이력 유지.
- ENGRAM XV 및 APOTHEOSIS 동결. 4K 2160×3840/FHD 1080×1920, 60fps/294 frames/4.900s, H.264/AAC. ZIP SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025, 4K SHA256 14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388, FHD SHA256 a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07. 앞선 검증에서 ZIP/5파일/전체 decode PASS, 재렌더·재압축·재합성 없음. 비공개 보존 ZIP에서 확보 필요. 공개 저장소/CI에 동결 바이너리 등록 없음.
## 3. 개선 내용
- HAVE_ENOUGH_DATA 준비 조건, 4K 우선/FHD 사전 대체/정적 로고, host-ready 무대기, 공유 5000ms watchdog, native ended 판정, 무음 재시도 1회, skip/reduced motion/lifecycle/duplicate/late callback/host protection.
- CacheStorage 방식은 WebKit 일반/controlled reload에서 cache name은 유지되나 key 소실 재현. 정확한 브라우저 내부 원인 미확정. 기존 시험/실패/로그 보존. 46834721550 legacy Chromium29/30 WebKit25/30; 별도 IDB7/7 각각. 최종 CI는 독립 IDB 후보를 대상으로 하며 legacy 실패를 PASS로 바꾸지 않음.
- 오프닝 영상 전용 DB ux02-optional-video-qa-v1 / assets. 학습 DB 접근 없음. full200/길이/SHA256 확인, tx complete+재조회 검증, 유휴 준비, bounded open/tx, read adapter, missing/corrupt/denied safe exit, 명시적 네트워크 허용 시 verified fetch, corrupt 4K→FHD/복구. 독립 worker Range 200/206/416, corrupt+origin outage 503. mock gate의 Blob bytes 검증 유지. Worker 네트워크 fallback 자체는 재검증하지 않아 직접 영상 URL 무결성 경로로 사용 금지. 자세한 계약 ADR021_FINAL_INTEGRATION.md.
## 4. 검증 결과 구분
| 시험 | Chromium | WebKit |
|---|---|---|
| 최종 CI Node (synthetic, mock DOM/storage 일부) | 47/47 | 47/47 |
| 실제 HTTP gate 회귀 (synthetic) | 29/29 | 29/29 |
| 실제 HTTP IDB 저장/재로드/origin outage/Range (synthetic) | 7/7 | 7/7 |
| 합계 | 83/83 | 83/83 |
- 최종 반복 4K/FHD 각각 3/3 양 엔진; Chromium 4K 4960.9–4962.2ms, FHD audible 4951.1–4951.2ms; WebKit 4K 4901–4902ms, FHD audible 4902ms. 실제 native ended 및 mediaTime4.9. WebKit stalled timeout 5002ms 관측(시험 허용 관측 여유 5050ms, 정상 ended는 <=5000ms 엄격). 실행시간 5초 완전 보장 아님. Origin socket outage는 전체 PWA cold offline과 구분.
- 원본 이전 standalone Chromium 8/8 및 추가 14/14, 이전 원본 Node47/47 별도 기록. 최신 실제 원본 Node 기존+gate-v2 41/41, standalone Chromium144.0.7559.96 2/4. 4K FAIL: mediaTime4.778741, elapsed4999.6ms, firstFrame57.9ms, total292/dropped12, nativeEnded=false, finishCount1. FHD FAIL: mediaTime4.650514, elapsed5007.3ms, firstFrame57.7ms, total283/dropped19, nativeEnded=false, finishCount1. FHD injected audible denial→muted PASS elapsed4962.6ms/294 total/6 dropped; skip/layout PASS elapsed188.2ms. 두 timeout 모두 정상 완료 아닌 deadline 및 single finish. 부하 원인 미확정. 최신 보존 ZIP VOCAB990_ADR021_FINAL_ORIGINAL_EVIDENCE.zip 3766 bytes SHA256 0bb89b945688fb6f256465d71fa0820893f5bcb48afbe56c5ea43c8fdf234b08, CRC 및 내부 3파일 SHA256 전수 확인. ZIP에 승인 원본 바이너리 미포함.
## 5. 잔여 위험과 승인 요청
1. 00 총괄은 영상 전용 IDB 후보를 운영 통합 방식으로 채택할지 결정. 기존 CacheStorage의 원인 해결로 오인하지 말 것. 저장 공간/eviction/동시 탭/자산 업데이트·삭제/기존 DB 보호 추가 설계.
2. 최신 stable/06 ui-3 QA 이후 별도 ADR로 선별 통합과 비공개 시험 자산 사용 범위 승인. 기존 feature 전체 merge 금지. 4K 우선/5초/원본 동결 유지. 실제 iPhone cold/warm, Safari/PWA, 유음 정책, 정상 완주/timeout/first frame/dropped frames/메모리, 오프라인 shell·저장소 소실·학습 데이터 회귀 검증. 5초와 4.9초 항상 완주 동시 보장 불가: 정책 변경은 별도 승인 요청 사항, 이번에는 변경 없음.
3. 독립 합성 최종 사운드(참고 원음/샘플 미사용)의 권리/공개 배포 적합성 별도 검토. 법적 비침해 보장 없음. 실제 iPhone/운영 통합/법적 검토 NOT RUN. 실제 출시 판정은 별도 승인.
- 운영 코드/학습 데이터/06/다른 브랜치/main/공개 미디어/배포 변경 없음. 이번은 독립 개발 종료 기록 및 총괄 인계용 보고서이며 운영 통합 승인 아님.
