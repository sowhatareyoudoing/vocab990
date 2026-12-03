# ADR-028 D0-B0 — 원천 권리 검토 종료 보고
2026-12-03 KST | L00-2 → 00-3 총괄 | **INCOMPLETE** (준비 명세 작성 COMPLETE WITH HOLD)

## 1. 범위 및 근거
총괄 DECISION_LOG c1d797c1979e6e1341255b0127235a5fd1fc16bc 및 MASTER_HANDOVER 2361b35ebee59e77ebd3dcbefca67d4b615e1860 확인. docs/knowledge-management는 승인 원문 대비 1 commit ahead, MASTER_HANDOVER만 변경. D0-R, main, ADR027, L00, L01 동결 ref 각각 지정 SHA와 identical 확인. 신규 branch feature/lexical-engine-adr028-d0-b0 from d6e47257052bceb476bc273e00b2dc8f7cf47586. ADR028, C2/C3/C4/D0/D0-A/D0-R 파일 및 QC_RELEASE_CONTRACT 관련 메타데이터/규칙 확인. 신규 manifest commit d6c00f8943acc77c8b753f7e8811e34d1d5fc460. 고정 500/616, 163 registry, 30/35 및 우선 6/8 불변. D0-R CI47127223720 FAILURE, 30/30 revision PASS, audio0 및 L01 CI47120531893 5/5 SUCCESS, 735/735 집계는 역사 결과로 보존.

## 2. 우선 표본
| Headword | Slot / POS | oldid | WordNet exact-POS 후보 | CMU headword 변이 후보 |
|---|---|---:|---:|---:|
| meeting | v000031:s01 / noun | 96102164 | 6 | 1 |
| contribute | c500-b02-036:t / verb | 95630985 | 4 | 1 |
| conduct | c500-b01-009:g / noun | 95591196 | 2 | 2 |
| conduct | c500-b01-009:t / verb | 95591196 | 6 | 2 |
| present | c500-b01-014:g / noun | 95938053 | 3 | 3 |
| present | c500-b01-014:t / verb | 95938053 | 13 | 3 |
| goods | c500-b03-078:t / noun | 93697608 | 0 | 1 |
| bankruptcy | c500-b03-002:t / noun | 90812125 | 3 | 2 |
WordNet 양성 7/8 (합계 37 후보, goods 0); CMU 6/6 표제어 (표제어 단위 변이 합계 10, conduct/present 중복 합산 금지). 역사 메타데이터이며 정확 의미/발음 확인 아님. exact sense locator 0/8. provider SHA1 재계산 없음. 모든 슬롯 HOLD, source approvals 0, actual comparable 0/8 및 0/35, audio 0.

## 3. 공통 권리 및 원천 계보
- 공식 [Wikimedia ToU §7](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use), [CC BY-SA 4.0 §§2–4](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en), [Wiktionary Copyrights](https://en.wiktionary.org/wiki/Wiktionary:Copyrights) 공통 정책만 재확인. 마지막 문서는 비공식 draft 표시가 있어 독립적 권리 승인 근거로 사용하지 않음. CC BY-SA 원칙상 조건부 복제·내부 이용·파생·상업 배포 가능; 공유 시 귀속, 변경 표시, 적용 대상 파생물 SA 및 추가 제한 금지. GFDL 적용은 개별 자료 확인 필요. 인용/외부 반입/미디어 예외, 구체적 저작자·원천 계보는 미확인. AI 입력/제3자 전송 별도 수신 조건 및 보존/훈련 확인 필요. 배포 지역 DB 권리 및 App Store EULA/DRM 호환 미확정. 정확 항목별 6개 권리 항목 모두 UNKNOWN, 프로젝트 NOT_APPROVED.
- WordNet3.0: C2 기존 라이선스/고지/아카이브 해시 기록 재사용. 같은 WordNet 계보의 OEWN 중복 불가. CMUdict 고정 7479086: BSD형 고지 유지; 내부 권리 ALLOW 기록도 프로젝트 사용 승인과 별개. CMU 파생 IPA는 독립 출처 아님. 두 원천 모두 정확 레코드/원천 계보 미확인, 실제 이용 HOLD. 대체 GCIDE 0.54 GPL3+ 전문 미확인 및 Webster/WordNet upstream; Moby PD 표시의 지역/계보 미확정; Commons/Lingua Libre 파일 미확정. 기존 C2/C4/D0 기록만 이용, 외부 대체 원천 재조사 없음.
- 정확한 독립 원천: 0. 일반 2슬롯은 primary + independent crosscheck; 강화 6슬롯은 two direct independent lexical references + exact context. 품사별 변이/강세 및 인간 음성 요건 유지. 과거 B2 fixture/사전 링크는 실제 사용 아님.

## 4. Request B 조건부 제안
명세 JSON에 8개 슬롯별 최소 범위 및 6개 권리 항목/표시/계보 기록. 00-3이 별도 승인한 경우에만 정확 라이선스·예외·접근 조건 확인 후 기존 고정 자료의 내부 제한 열람: Wiktionary 6 revisions/8 POS slots, 기존 WordNet 최대 37 후보 레코드, 기존 CMU 최대 10 변이 레코드. 신규 데이터셋 취득 없음. 권리 확인에 본문이 필수이면 별도 제한된 인간 열람 권한 요청(권리/locator 확인만), 해소되지 않으면 중단. 자료 수신 서비스 및 조건이 확인되기 전 AI/제3자 전송 금지; 파생 작성·앱 배포 요청하지 않음. 고위험 6슬롯은 독립 second direct 및 exact context 후보를 별도 특정하고 승인해야 함. 현재 승인 요청 가능한 정확 음성 파일 0; 향후 개별 파일 확인 후 8 POS-specific human audio 및 context 최대 8 documents라는 기존 상한은 충분성 보장 아님.
권리 심사와 실사용/언어 검수를 분리. 후속 권리 접근 단계가 불가능하면 별도 라이선스가 명시된 독립 사전·문맥 자료와 미국식 인간 발음 녹음 확보 전략을 총괄이 선택하거나 INCOMPLETE 종료. 같은 조사 반복 금지.

## 5. 한계 및 종료
공통 정책만 확인해도 exact sense의 imported lineage가 증명되지 않으므로 개별 history/author metadata 조회를 선택하지 않음(L00-2의 보수적 범위 결정). 개별 예외, 저작자, 정확 offset/locator null 유지. 법률 인증 아님. 실제 본문/음성/신규 데이터셋 취득, Commons 재시도, Wiktionary revision 재조회, 신규 접근 실험, AI 입력, 언어 검수, 참고 답안, 시험 재실행, 코드·CI·B2 변경, ID 발급, main 병합, 배포 없음. 문서 2개 추가만. Request B/C HOLD, D/E NOT RUN 미승인, F–H 미승인, 엔진 채택 HOLD, V3.4.1 운영/V3.5.0 HOLD. 총괄 판정 요청.
