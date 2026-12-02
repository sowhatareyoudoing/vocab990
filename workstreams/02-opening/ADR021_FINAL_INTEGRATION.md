# ADR-021 최종 통합 후보 계약 (독립 검증 / 운영 통합 금지)
2026-12-02 · 00 총괄 ADR-021 범위. IndexedDB 영상 전용 후보는 CacheStorage 문제에 대한 별도 제안이며 운영 정책 변경 승인이 아니다.
## 자산 / 성능 계약
- ENGRAM XV / APOTHEOSIS 동결. 4K 2160×3840 / FHD 1080×1920 / 60fps / 294 frames / 4.900s H.264/AAC. 승인 ZIP SHA256 dd3b892c1c3ebb2233b2192f436dbcca6745c633a071da98f9d26a4908b1e025. 4K 14728f21bf7b45970bcce2e8358071c20b835ea8fcddc5d81bbbf49b6d2e7388; FHD a88a0ab295e5e7b9ed8dd7bab67210493eb58768af3f24265a91713f9bc64f07. 원본/사운드/배속/재압축 변경 없음.
- gate-v2.mjs 동결 유지. host bootstrap과 준비 병렬; host ready에서 기다리지 않음. host-protection/오류/데이터 복구 우선. 준비 기준 HAVE_ENOUGH_DATA, 4K 우선, FHD는 재생 시작 전만 대체, 준비 실패 시 정적 로고. launch 기준 공유 5000ms watchdog. 실제 ended+mediaTime>=4.89+elapsed<=5000만 정상 완주. timer scheduling overshoot 별도 기록, 엄격 실시간 보장 불가. 무음 기본, 유음 허용 제스처 실패 시 아직 시작 전/시간 여유 있을 때만 무음 재시도 1회. 중복 gate/해상도 재시작 금지. 최초 온보딩·세션 복귀는 host 소유.
## 독립 IDB 후보
- idb-asset-qa.mjs: ux02-optional-video-qa-v1 / assets, manifest hash version URL key; 완전한 200 및 길이/SHA256 확인된 ArrayBuffer만 저장; tx 완료+재조회 해시 확인. 학습 DB 또는 다른 캐시에 접근하지 않음. primeIDB는 유휴 시 별도 수행, default readOptionalIDB network=false. 선택적 네트워크 허용 시 읽기 실패 후 검증된 full fetch; 이 경로는 persistence를 필수로 하지 않음. open/transaction 별도 1500ms bounded; gate 외부 준비 한도가 더 우선. 오류/차단/저장소 소실은 정적 대체. abort 이후 이미 완료된 write를 롤백한다고 주장하지 않음. 디스크 압박/OS eviction/재설치/앱 종료 후 영구 보존 보장 불가.
- mock-idb.html은 read adapter를 기존 gate-v2에 주입. adr021-sw-idb.mjs는 독립 QA 전용, 검증된 IDB 자산에 대해 200/206/416 반환; 캐시 미스/손상은 네트워크 fallback 또는 503. 네트워크 fallback response는 worker 자체에서 재검증하지 않으므로 직접 미디어 URL 재생의 무결성 계약으로 사용 금지. 실제 gate는 full bytes 검증 후 Blob URL만 재생. Worker의 Range 구현은 단일 Range QA이며 production worker 아님. shell cache/기존 학습 SW/DB 변경 없음.
- 실제 운영에서는 총괄 승인 후 저장소 이름/버전/수명/용량/동시 탭 정책/자산 update cleanup 설계 재검토. 기존 학습 DB와 CacheStorage 전체 삭제 금지. 최초 설치에서 영상 준비가 늦으면 건너뛰기. 오프라인 부팅은 기존 app shell/host 안전성 검증과 함께 별도 시험.
## 승인 게이트
- 현재 검증은 Linux Chromium/WebKit 실제 HTTP의 synthetic MP4와 원본 standalone Chromium/Node 별도 증거. iOS Safari/PWA와 동일하지 않음. 별도 실제 iPhone cold/warm, background/BFCache, 오프라인 shell, 저장 압박/eviction, sound state, 4K/FHD 각각 반복, first frame/play/ended/deadline/dropped frames, 전체 프로세스 메모리 측정 필요. 실제 기기와 권리 검토는 미실시. 06 QA 원본/서버에 개입 금지.
- 통합 담당자는 최신 stable boot contract 및 ui-3 QA 결과 확인 후 별도 승인으로 선별 통합. 전체 feature 브랜치 merge 금지. 공개 자산 등록/실제 앱 통합/배포/main 병합 금지. 실제 권리 검토 필요. 5초 제한과 4.9초 완주 동시 보장 불가. 실패시 안전한 정상 진입 우선.
