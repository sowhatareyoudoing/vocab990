# ADR-023 / BUG-UI-004 — 06-2 패키지 증거 보존 및 격리 시험 계획 검토
2026-12-03 KST. 00-2 승인 범위: 증거 보존과 계획 검토만. BUILD ONLY / HOLD. BUG-UI-004 OPEN, V3.5.0 HOLD, V3.4.1 운영 및 기존 ui-4 QA 유지.
## 불변 출처
빌드 커밋 9d161d158622c46d0eaeb5fb50aab1525815d759, qa/ui004/IPHONE_QA.md (blob 0b6dac39c94d7a6c9940cd54df630bc67086c3ef), qa/ui004/build.py (a8788f347a7da2328f5c808782bade8461b134b3), .github/workflows/ui004-build-only.yml (a026e6b975fa88979b753ff77b0ea02e8bfcceb0). 실제 경로는 루트 IPHONE_QA.md가 아닌 qa/ui004/IPHONE_QA.md. CI 47018541726 / job 143954113931 SUCCESS, 원본 로그에서 checkout SHA, 빌드 출력 세 해시, 업로드 digest, ID, 크기 확인. Ubuntu 24.04.5; checkout 및 upload-artifact SHA 고정. 빌드 전용; 실기기나 브라우저 동작 성공의 증거 아님. 
Artifact 15676922900, ui004-build-only-HOLD, 77091 bytes, 생성 2026-12-03 11:18:00 KST, 만료 예정 2026-12-10 11:17:59 KST, expired=false 조회. https://github.com/sowhatareyoudoing/vocab990/actions/runs/47018541726/artifacts/15676922900
## 독립 검증 / 장기 보존 기준
외부 ZIP 원본 재다운로드 후 Python으로 해시, CRC, 정확한 멤버 3개, manifest 해시, 내부 ZIP 2/2 CRC 및 해시, 정확한 루트 멤버 구성, 런타임 10/10 해시, SW 자산 pin 8/8, HTML/module/SW release marker 6/6 확인. 저장 모듈은 release 문자열 치환 외 바이트 동일; manifest 및 SVG 양쪽 바이트 동일. scope/start_url ./, standalone. ZIP 저장 순서·고정 타임스탬프·mode를 적용하여 추출된 파일들로 두 내부 ZIP을 재구성, 원본과 바이트 동일 2/2. 이는 다운로드 파일 재구성 검증이며 전체 git 원본에서 build.py 재실행한 결과는 아님. 기준/후보 commit 존재는 직접 확인. 
외부 ZIP SHA256 7444cf5d0744b9c3b91481a18b3d30e6e69a603bf4ba0b829e05dff6a48433b9
SHA256-MANIFEST.json SHA256 d4420f797799480f89cc8d8e1d7afb9a864649482748c54cd24ff86418bb6c75
| 항목 | v3.4.1-stability-1 | v3.4.1-ui004-1 |
|---|---|---|
| commit | e19e4a8e3b5300d8e8853c403e32cb64c379b3dc | 9ccff7ee57088c238e7ebcc8abd11c24d9fe816c |
| ZIP bytes | 111845 | 112765 |
| ZIP SHA256 | e82505ef74ae91d0e34cd2663c55c67d8f34e66efecc036ce6c03572dc26adcf | 0cbf862515441379a668a270ac2303c5a378e1d3d45ad923ec9898da062b5f59 |
| index.html | d4bb0290b9f0df0b532ff32be1fd66f7a35b6aef7ee381160cea998cb7b26952 | 814d8305e190239a3794afea0b577cb75d0d0a9f2d4915794fa15c54b0547e41 |
| data-safety.js | dae6029c052b3923de0a51f0da4222c98958ed11332c4455e7e39486e402ee89 | 2032c6dedbc5a8ea2d5ef98c6bb6a2b1de817fc3c0926728b640861cd8ef2d5c |
| sw.js | 13cc5418010bf9aff5f005a0f08b6a59d08c356f78cab856a03301bb4ea09577 | 643a07710097512ba9537ee51bc47d86c4cd75765008a4548ce07beff585b160 |
| manifest.webmanifest | 24129458237bbe1e3b27a713eb82b7be38491e3eab937f995e9e5e52379a9de7 | 동일 |
| icon.svg | 5f5d6b4aa59233241189504b575d0c6519e46e952231f7dc18f6e14bece572f8 | 동일 |
원본 Artifact ZIP은 대화 첨부로 제공(보관용, 배포 금지). GitHub에는 해시·불변 SHA·CI 로그 핵심 증거·재현 절차를 문서로 영구 참조 가능하게 보존. ZIP 자체를 Git에 추가하거나 Artifact 보존 기간을 변경하지 않음. 대화 첨부의 장기 보존 기간은 보장하지 않음.
## 만료 이후 재현 절차 (절차 보존만, 실제 재빌드 미실행)
전체 이력이 있는 별도 로컬 clone에서 git fetch --all --tags, git checkout --detach 9d161d158622c46d0eaeb5fb50aab1525815d759. git cat-file -t <두 commit SHA>로 존재 확인, python3 qa/ui004/build.py <존재하지 않는 새 출력 디렉터리>. sha256sum <출력 디렉터리>/* (또는 Python hashlib)로 두 내부 ZIP 및 manifest의 위 해시와 대조. 원본 멤버 5개/ZIP, SW pin·release를 다시 검증하고 불일치 시 중단. 동일 SHA256을 얻어야 승인 원본과 동일한 내부 패키지로 인정. 새 Actions Artifact 외부 래퍼 ZIP 해시는 압축 및 메타데이터에 따라 다를 수 있으며 원래 외부 digest를 재사용하지 않는다. 원본 CI 47018541726 및 Artifact ID를 새 실행으로 대체하지 않음. 재실행 필요시 별도 승인.
## 향후 격리 실기기 시험 계획 검토 (전부 NOT RUN)
원래 IPHONE_QA.md의 4개 단계 유지. 추가 권고: (A) 총괄이 기존 운영 및 ui4와 다른 HTTPS origin을 명시 승인. 단순 경로 분리만으로는 동일 origin localStorage 격리 보장 불가. 기준→후보 같은 격리 origin, Safari/standalone 별도 합성 프로필 또는 독립 시험 상태, 동시 쓰기 금지. (B) 모드별 baseline/후보의 실제 native picker 조작 비교, 온보딩 및 설정 각각 기록. 초기값 및 합성 backup, 24 IDs·schema 2·legacy24-v1·current/prev/legacy·revision 기록. (C) 날짜 무변경 닫기/취소/미완성·invalid 입력은 의도하지 않은 저장이 없어야 하고, 확정된 새 날짜 및 의도적 비우기는 각각 해당 상태가 한 번만 반영되어야 함(날짜 관련 revision 변화, 다른 설정의 정상 커밋과 분리). 이동/blur와 확정의 이벤트 차이는 실제 관찰 기록; iOS에 없는 키보드 조작은 N/A, 대체 native 관찰 기록. (D) 정상 재실행 후 날짜와 다른 합성 기록 보존 대조; 측정 기능 없으면 byte/revision 결과는 NOT RUN, UI 관찰과 구분. 기존 ui4 진단/시험을 이 후보에 그대로 가정하지 않음. (E) 미래 시험 시 HTTPS 5/5·alias·query·MIME·scope·release 검사 후 실행; 기존 origin·실제 백업 접근 금지. PWA 활성화/일치 확인 가능 여부 사전 검토, 불확실하면 중지. 기준과 후보 각 결과 및 회귀를 기록; 기준에서 결함 재현되지 않으면 후보 PASS만으로 해결 선언 금지. 날짜 관련 의도치 않은 commit, 중간 연도, 데이터 유실, 보호 경고, identity mismatch 시 중단. 추가 실행 코드/측정 도구 구현은 별도 승인.
## 종료
현재 실제 HTTPS 배포, iPhone 조작/시험, 기존 ui4 변경, 실행 코드 수정, CI 재실행, Codex 변경, main 병합 모두 미실행. 기록 전용 문서 커밋 [skip ci]. BUG-UI-004 OPEN / V3.5.0 HOLD. 향후 별도 시험 승인 대기.
