# V3.4.1 ADR-008 구현 및 검증 인수인계
2026-12-01 · 06번 · 개발 브랜치 fix/v3.4.1-stability · 운영 main V3.4.0 유지
승인 main a109d0e965ec69900ea1468addd24fb21ae3bb84; 최종 후보 runtime 구현 기준 955f6c79e220a5e27ed83450dc045d377cab0ba1. 이 문서를 포함한 정확한 HEAD의 전체 CI 및 00 승인 전에는 모든 패키지 HOLD. 운영 배포 및 main 병합 금지.

## 구현
- index.html: 외부 모듈 전 정적 초기 안내와 독립 bootstrap/no-script, 모듈/스크립트/rejection/render 오류, 2초 지연 안내 및 18초 보호(동의 대기 제외, foreground 재평가). 실패 단계와 whitelisted 로컬 진단, 안전한 읽기 재확인과 별도 명시적 생성/이관, 원본/후보 내보내기. 기존 정상 오프닝/학습 UI 유지.
- data-safety.js: 단일 operation/epoch, lock·digest 이후 및 setItem 직전 guard, raw+legacy+prev 재검증, lock 완료 후 상태 확정, 중단 시 쓰기/상태 publish 차단. PREV/KEY 쓰기 시도 결과 불확실하면 추가 쓰기 차단, 읽기 전용 재검증으로 정상 상태 확인. 이미 실행된 setItem을 취소하지는 못함. 파일 read/복원·검증·업데이트 등 UI 토큰도 별도 확인. schema2/legacy24-v1/저장 키/단어 ID/학습 알고리즘 유지.
- sw.js: 18초 bounded shell/설치/활성화/동의 처리, 실제 작업 settle까지 repair single-flight, 늦은 cache/digest 결과 guard. exact SHA 및 mixed release 차단, 기존 단독 client 확인 유지. 실제로 이미 요청된 cache.put/delete/skipWaiting은 취소 불가. 새 worker 정상 lifecycle 및 명시적 적용만 사용. 기존 V3.4.0 worker 자체는 소급 수정 불가.
- UI-001 설정 시험일 입력 class에 한정된 CSS; UI-002 확인 문자열 4개의 실제 개행. 02 오프닝 디자인/manifest/icon 변경 없음.
- V3.4.1, v3.4.1-stability-1. 4 asset hashes 재생성. CI에서는 역사적 68 + 진단 11 및 candidate 회귀를 분리, 실제 3.4.0 상태/backup과 미래 버전 검사 유지. exact SHA의 3 ZIP 생성(배포 명령 없음). 역사적 재현 PASS는 원래 제품 결함 안전성 PASS 아님.

## 실행 이력
- 첫 구현 7a108fc / CI 46659330530: historical 79/79, 후보 Node 63/63 및 일반 브라우저 10/10, HTTPS 12/16, 신규 UI/boot browser NOT RUN. 다중 client 차단 안내 문구 변경으로 기존 assertion timeout 4건. 실제 patch 전환/이전 cache 누락+waiting 새 worker 8/8 PASS. 실패 기록 보존.
- 41f63b15d6ee095da58c7abf8ff419020da50b7b / [CI 46660181389](https://github.com/sowhatareyoudoing/vocab990/actions/runs/46660181389): 다중 client 차단 문구 복원, worker match/body/hash/put/install/activate 지연 시험 추가. historical 79/79, 후보 106/106(13+37+20+2+8+16+10) 전부 SUCCESS. 동작/시간 제한/시험 성공 조건 완화 없음.
- 955f6c79e220a5e27ed83450dc045d377cab0ba1: failureStage와 READY/PROTECTED 구분, PREV storage 변경 감지, render/rejection/file-read/복원 문구 및 cache 실제 손상 회귀 추가. 최종 문서 포함 정확한 HEAD의 CI 결과를 확인할 것. 이전 artifact 사용 금지.
- 최종 runtime SHA-256: index d4bb0290b9f0df0b532ff32be1fd66f7a35b6aef7ee381160cea998cb7b26952; data-safety dae6029c052b3923de0a51f0da4222c98958ed11332c4455e7e39486e402ee89; sw 13cc5418010bf9aff5f005a0f08b6a59d08c356f78cab856a03301bb4ea09577; manifest 24129458237bbe1e3b27a713eb82b7be38491e3eab937f995e9e5e52379a9de7; icon 5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8. Node CI에서 독립 재검증 및 ZIP 추출 확인 필요.

## 최소 iPhone QA (별도 00 승인 이후, 아직 NOT RUN)
기존 QA origin https://vocab990-qa.pages.dev/ 의 합성 V3.4.0 기록만 사용. 같은 고정 HTTPS origin에서 3.4.0 baseline 확인/합성 백업 → 최종 승인 후보 ZIP 배포(해시 확인) → Safari/PWA에서 최초 실행 및 재실행, 기록·설정·세션/북마크 확인, PWA 오프라인 한 카드 학습 및 재실행/복귀, 설정 날짜 카드 경계 및 복원 확인 문구(취소) 확인. 실제 정식 기록 사용 및 개인 백업 제출 금지. 이전 3.4.0 QA 상태가 사라졌으면 합성 데이터만 재구성. 새 계정/비용/배포 별도 승인. 전체 수동 시험 반복하지 않음. PWA가 열리지 않으면 재시도 전 비파괴 증거만 확보; 데이터 삭제/재설치/자동 rollback 금지. 운영 release는 QA 결과와 00 최종 승인 이후에만.

## 잔여 위험
BUG-PWA-001 P0 OPEN, 실제 원인 미확인. 이번 것은 검증된 취약 경로 방어 개선이며 원인 해결 보장 아님. HTML 미수신, OS/렌더러 hang, JS 실행 불가, 브라우저가 중단된 worker의 전역 상태를 폐기하는 경우까지 앱이 통제할 수 없음. 실제 iPhone WebKit/물리 offline/백그라운드/저장 quota/운영 기기 재발률 NOT RUN. 저장소의 완전 삭제 감지·다중 키 원자성·old writer 경합 보장 불가. 00의 별도 QA 및 위험 승인 필요.
