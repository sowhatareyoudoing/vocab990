# ADR-032-R1 PCLE 제한적 재시험 — 최종 종료 보고
2026-12-05 KST | L00-2 → 00-3 | **INCOMPLETE / PAUSE**
## 1. 승인·동결
공식 승인 3a38dae3ddac17113404655ffbf1b4de94af7704 확인. 연구 브랜치 research/lexicon-pcle-adr032, 재시험 기준 246da104b4fc3318842fa690e69fded40a8153e2, 원본 기준 e9b01c16f2e70203928e85e4b7ae28022ef185b2. v1 계약/실패 기록 보존. P2.inputs에서 draft/review/C4의 기존 SHA256·Git blob·byte metadata 직접 추출, P2 출력 digest는 revision metadata에서 추출. 64/40 lowercase hex, 7개 입력 식별자 및 byte 수와 cross-pin 검증 PASS. v2 계약 commit 558be6499441d94b475ca3482947307dc781923a blob ec3fbd1e7b1e2fda9fc40c8633cc2fea3cf6f4f0, 재조회 및 v1 scope/comparison/safety/utility 동일 확인. 독립 원본 SHA256 재계산 NOT_RUN(신뢰 가능한 native crypto 없음); provider identity와 기존 digest cross-pin만 확인.
## 2. 실제 비교
고정 6개 표제어/8슬롯, historical OLD/NEW 16 records/128 fields. 기존 P2 실제 packet/queue+field-review+unapplied revisions를 기준군으로 사용; 과거 P2 adapter 자체 및 기존 CI 재실행 없음. 동일 입력에 대한 keyed audit 기준군 1회, 최소 PCLE sidecar compile/audit 1회, 재현성용 PCLE fresh rebuild 1회; 추가 재시도 0. 동일 AI/connector JS, canonical key-sorted JSON 규칙 재사용(직접 module import 불가, 동일 로직 구현). 양쪽 공통 projection/validation 활용, 별도 독립 구현이나 독립 언어 검증이 아님.
| 측정 | P2+field-review | PCLE |
|---|---:|---:|
| 자동 audit field projections | 128 | 128 |
| 신규 수동 판단/데이터 작업 (audit 내부) | 0/0 | 0/0 |
| 초기 자동 처리 논리 단계 | 1 | 2 |
| 반복 audit 논리 단계 | 1 | 1 |
| 초기 처리 wall ms | 1 | 3 |
| 반복 audit wall ms | 6 | 4 |
| 초기+반복 처리 wall ms | 7 | 7 |
| 공통 audit UTF8 bytes | 171284 | 171284 |
| 추가 sidecar UTF8 bytes | 0 | 97458 |
| HOLD | 128 | 128 |
| audit 내부 도구 호출 | 0 | 0 |
출력 canonical bytes 완전 동일. PCLE fresh rebuild canonical sidecar 및 audit bytes 동일. 다만 Date.now() 정밀도/순서/캐시/carryover 제약, 단 한 번 비교, 단조 시계 없음, 실제 생산·언어 검수 작업 미실행. 6→4ms를 효율 개선 근거로 인정하지 않는다. 새 수동 작업 감소 없음, 초기+audit 실측 7ms 동일, sidecar 97458B 및 초기 논리 단계 추가. 설계·구축 active time 미측정. 실제 생산 효율 및 경제성 향상 미입증.
## 3. 안전성 및 한계
범위 한정 안전성 PASS: 128 HOLD, 16 priority HOLD, 7 atomic groups/12 proposed fields unapplied, 20 example pairs/32 collocation pairs, 163 registry HOLD. exact Sense Anchor 0, admitted Evidence Atom 0, independent evidence 0; 8 candidate metadata slot records만 보존. Typed claim은 frozen identity/AI editorial/AI pronunciation candidate 구분. Mechanical check는 기존 절차 기록; Proof는 출처 추적/검증 기록이지 정확성 인증 아님. conduct/present 동사 IPA/variants, goods usage, bankruptcy legal sense의 기존 미해결 16필드 유지. Synthetic negative 9/9 PASS(권리 누락/unknown, stale hash, fake independence, invalid ID, false release, priority routing loss, fabricated anchor/atom). 기존 0/35 actual comparable, formal QC/D/E NOT_RUN, human0, adoption HOLD. 공유 projection에 대한 제한적 검증이며 범용 validator/lexicon engine 인증 아님. 
## 4. 실제 비용·작업량
v1 실패: 공유 입력 읽기 1703ms만 기록, 총시간/active 미측정. R1 승인/기준 확인 4 reads 685ms; 교정 8 reads+1 write 4352ms(등록 전 1452ms 포함, 이중 합산 금지); v2 readback 3 reads 686ms; 시험 8 reads(계약 714ms, 입력 7개 1218ms), connector 내 비교/검사 111ms(공유 preflight 62ms, 재현성 3ms, 부정시험 6ms 포함); script/sidecar 등록 2 writes 5166ms; 결과 JSON write 시간 별도 미측정. 해당 7개 입력의 UTF8 bytes 회당 864722, 교정+시험 두 회 1729444B(다른 문서 제외). R1 보고 전 측정된 상기 비중복 구간 합 12932ms; v1의 기록된 구간을 더한 누적 14635ms. 총 소요시간, 사용자/AI active time, 초기 작성 비용, 누적 전체 비용은 NOT MEASURED. 결과 등록 뒤 readback 3 reads 719ms 별도; 포함한 R1 부분합 13651ms, v1 포함 부분합 15354ms. 보고서 등록·최종 diff 확인은 위 합계 제외. 실제 추가 유료 서비스 0, 사용자 수동 검수/시험 개입 0. 사용자 부담 및 시간 절감률의 일반화 금지.
## 5. 등록 및 종료
검증 스크립트 commit 6f3617d087aec2f1418056380664a1e65802c6c9 blob 02a6d2e7f493410daaac0eff43507a1796093e68; sidecar commit c21318e24b3fe6b4a1e193826ee8790bb0ce67e9 blob 2e45ed6d4a66a21015438acf592c5fe835602b94; 결과 JSON commit bff605819047b5bebc37d752eff6dbb5885b083b blob 1a0258722430413cbe9ad464094288b6ae5b92f3. 세 파일 재조회 및 보호 조건 대조 PASS. 신규 외부 원천/데이터셋, 신규 영구 ID, Codex/CI 실행 요청, 유료 서비스, 기존 파일 수정·삭제, ADR027 개정, 운영 통합 및 출시 없음.
**판정:** preflight PASS, 제한적 safety PASS, equivalence PASS, canonical bytes reproduction PASS, utility NOT_DEMONSTRATED. 종합 **INCOMPLETE / PAUSE**. 비교군과 동일한 검수 의무를 유지했으나 실질적 부담 감소를 입증하지 못했다. PCLE 본격 구현·추가 재시험 권고하지 않음. 기존 자료와 모든 HOLD 보존, 추가 작업 없이 총괄 종료 판단 대기.
