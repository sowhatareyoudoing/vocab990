# VOCAB 990 — ENGRAM XV V. icon asset v0.1
2026-12-01 KST · 별도 브랜치 · 운영 통합 HOLD.
## 출처와 제작
사용자 첨부 IMG_1427.png(1290×2796 RGB), SHA256 df2ec46a6c7c843a4589bde34ce2d166bfe12a2b1de451ee2f5b386dd28f2dc0. 원본 화면 UI는 보존/공개하지 않음. 승인된 ENGRAM XV의 실제 픽셀에서 (207,899,1107,1799) 900×900 crop. 연결망 기하, 선과 점의 위치, 비율, 발광 세기 및 하이라이트 유지. 브랜드 색의 명목값 #CCFF00: G/B 채널 보존, R=round((204G+51B)/255); 밝기별 자연스러운 색 변화 있음. 배경 #000000. Lanczos 리사이즈, 불투명 RGB PNG, 메타데이터 제거. 앞서 AI 생성된 이미지는 사용하지 않음. 1024는 스크린샷 기반 업스케일이며 원 렌더 해상도 복원 아님. 향후 원본 렌더 파일이 확보되면 동일 프레임/구조로 무손실 고해상도 자산 검토. 로고 재해석 금지.
## 자산
1024px master(미래 App Store 후보; 실제 심사/요건 검증 별도), 512/192px any, 180px apple touch, 512px maskable 별도 여백. Maskable: 900px crop을 1260px 정사각 검정 캔버스 중앙 배치 후 512px 축소. 0.4×512=204.8px safe-zone; 모든 nonblack pixel의 중심 최대 반경 197.035px로 통과. 120/80/58px 축소 실측 미리보기에서 V. 형태 식별; 세부 선은 작은 크기에서 합쳐질 수 있음. iPhone 홈 화면은 실제 자산을 크기 조정해 배치한 모의 레이아웃이며 실기기 설치 아님.
## 통합 계약 (제안, 실행 변경 금지)
- main a109d0e965ec69900ea1468addd24fb21ae3bb84의 manifest.webmanifest와 sw.js, index.html 확인. 현 manifest는 icon.svg만 any로 등록, HTML에 apple-touch-icon 없음. 본 디렉터리 manifest.candidate.json은 상대 경로 예시(독립 위치), root 운영 manifest가 아님. 기존 start_url/scope/theme/background/app identity를 임의 변경하지 않음.
- 추후 승인된 최신 안정화 소스 확인 후 버전 또는 content hash를 파일명에 포함한 PNG URL로 manifest any 192/512 및 별도 maskable 512 등록, HTML link rel=apple-touch-icon에 180px PNG 등록. 기존 icon.svg는 해당 시점의 호환/캐시 정책에 맞춰 별도 결정. 1024 원본은 앱스토어 자산으로 별도 보존, PWA 필수 precache 대상 아님.
- 현 SW의 validated()는 모든 자산에 UTF-8 fatal TextDecoder를 실행하므로 PNG를 ASSETS에 단순 추가하면 검증 실패 가능. 통합 시 digest는 모든 raw bytes에 적용하고 UTF-8 decode/문서 식별은 HTML/JS/JSON/SVG 텍스트에만, PNG는 signature/IHDR 규격 검증. MIME image/png 및 정확한 versioned URL, SHA-256 목록 갱신. 릴리스 ID 및 기존 HTML/module/manifest 연동·해시를 정확히 재생성, 안정화 후보의 timeout/복구/세대 보호/동의 정책 유지. 새 worker 완전 검증 후 기존 승인된 활성화 흐름, 무조건 skipWaiting/unregister/캐시 삭제 금지.
- 별도 HTTPS origin Chromium/WebKit: 신선한 설치, 정확한 URL·응답/MIME/해시, 누락/손상/redirect/혼합 릴리스 거부, 오프라인 fetch 및 기존 릴리스 업데이트, 캐시 손상 복구, 기존 안정화 전체 회귀, 운영 데이터/ID/설정 유지 확인. iPhone 실기기: 신규 설치 아이콘과 기존 홈 화면 아이콘 갱신 관찰, 기존 아이콘은 OS 캐시에 의해 즉시 갱신되지 않을 수 있음. 앱 삭제/재설치·웹사이트 데이터 삭제를 일반 업데이트 절차로 요구하지 않음. 백업/보호 정책을 유지하며 기존 아이콘 갱신 실패는 별도 보고. 실제 기기 및 App Store 적합성 NOT RUN.
## 검증 상태
로컬 Pillow/NumPy로 실제 원본 crop 및 5 PNG 생성, 지정 해상도·RGB·모서리 검정 및 maskable 반경 시험 PASS(최초 1200px maskable canvas 시험에서 206.254px > 204.8px 실패, 1260px로 여백 보완 후 PASS). 로컬 Git blob SHA1을 계산한 뒤 GitHub create_blob 반환 SHA와 5/5 일치 확인. asset-hashes.json에 원본·자산 SHA256와 blob 기록. 실제 PWA manifest 설치/worker/기기 갱신 시험은 NOT RUN, 운영 코드 변경 금지. 원본 스크린샷 및 AI 생성 이미지는 저장소에 등록하지 않음.
