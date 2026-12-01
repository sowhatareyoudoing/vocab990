# UX-02 독립 통합 준비 결과 (2026-12-01)

총괄의 8.5 최신 승인 지시서(feature/ux-02-cinematic-opening, blob 51c2e5a68250bd31df77148ed163488b23772619)를 직접 읽음. main의 같은 경로는 404였고 지시서는 해당 feature 브랜치에 존재. main index blob e72f7be1d3acfdf1163c021bc44a5e16b69880bc, PROJECT_STATUS blob a47b11a03c32295ed11e071bfde895e261c64538 확인. 운영 소스 수정 없음.

## 결과
- 승인 ZIP 4338913 bytes 및 SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025 직접 확인. CRC, manifest, 5개 파일 SHA256 및 로컬 원본 일치; MP4 2종 ffprobe 및 ffmpeg -xerror 전체 decode PASS. 재렌더/재합성/재압축 없음.
- 독립 gate, optional-media/cache, mock shell, 검증 스크립트 및 명세 제작. 4K 우선, FHD pre-play fallback, 정적 base, 5초 단일 deadline, 무음 재시도 1회, 상태 전이 방어. host-ready를 기다리는 것이 아니라 host-ready에서 준비 여부를 검사. 준비 부족 즉시 진입. 실제 데이터 접근 없음.
- Node v22.16.0 18/18 PASS (실제 SHA/Response/Range + 모의 DOM/decoder/cache/network/오류). 실제 5초 timer 시험 포함. 상세 node-test.log.
- Chromium 144.0.7559.96 로컬 HTTP 접근 ERR_BLOCKED_BY_ADMINISTRATOR: 15개 시나리오 진입 불가, page errors 1개는 실행 페이지 없음으로 평가 제외. browser-http-blocked.log 보존. WebKit 실행 파일 미설치. 이 환경 제한을 피해 운영 origin에 접근하지 않음.
- 별도 standalone document (set_content, 동일 승인 MP4 바이트를 주입; HTTP/cache/SW 미사용) 실제 Chromium 4개: 2 PASS / 2 FAIL. 4K: 50.7ms first frame, 294 total/3 dropped, mediaTime 4.9, deadline 5001.4ms FAIL (ended 없음). FHD: 54.1ms first frame, 294/4 dropped, mediaTime 4.9, ended 4982.7ms PASS. FHD injected audible denial: muted retry 확인, first frame 56.7ms, 294/11 dropped, mediaTime 4.9, deadline 5001.3ms FAIL. FHD skip/layout 320/375/390/430 CSS px PASS; skip 217.1ms, 버튼 높이 44px, 각 viewport 경계 내. 실제 iOS 재생 정책 및 실제 청취 아님. 첫 독립 스크립트는 DOM named property result 때문에 3개 결과 수집 오류, openingResult로 교체 후 위 최종 시험. 시간초과를 정상 재생으로 표기하지 않음. media-browser-results.json/log 참조.
- 5초 deadline 타이머는 유지. 이벤트 loop에 따른 약 1.3–1.4ms overshoot 관측, strict real-time cap 보장 불가. 실제 4K 완주 미해결. 준비 분리로 4.713초 중단 기존 사례 완화 가능성이 있으나 동일 기기/동일 환경 재현은 아님. 4K 우선은 조건부 후보 유지, FHD 기본 정책으로 되돌리지 않음.
- HTTP cache/offline/실제 SW Range/실제 iPhone 14 Pro Max/PWA, 메모리, 반복 cold/warm, 운영 데이터 회귀, 권리 검토 NOT RUN. Node cache hit/miss/corrupt/quota 및 200/206/416 reference helper 검증은 실제 browser cache/SW 대체 아님.
- 참고 원음/파생 파일 제외. 제작 소스와 라이선스 최종 법적 검토 별도. 디자인 최종 사용자 및 총괄 승인 유지, 추가 미감 평가 요구 없음.

## 승인 요청
독립 코드/명세와 부분 검증 결과 검토 요청. 통합/공개 자산 업로드/main 병합/배포 승인 요청이 아님. 안정화 및 실제 기기 재검증 이후 별도 판단. 본 브랜치 전체 병합 금지. 운영 코드/06 브랜치 변경 없음.
