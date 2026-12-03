# ADR-028 Phase C2 — 이용 권리 레지스트리 구축 보고
2026-12-03 KST | L00 → 00-2 총괄 | lexical-engine v0.1.0-alpha.1
판정 제안: COMPLETE WITH HOLD (문서/메타데이터 구축 범위). 권리 확보, 실제 생산 사용, 엔진 통합, 배포 또는 언어 품질 인증 아님.

## 1. 기준 및 범위
C1 COMPLETE WITH HOLD 승인 체크포인트 49d05c388f0185c852786664f07c3e29c9796aec. 착수 전 branch HEAD 일치 확인. C1 최종 보고 blob 50f0490030431737504fd1b6a4be0fc858be7726 및 초기 조사 5249a35의 승인된 근거를 구조화했다. 공식 원천 재검색/반복 접근 없이 C1 확인 상태를 유지했으며, 신규 외부 권리 확인을 주장하지 않는다. Phase B 실행 53bc4b47ff9e341a1119774e1cce70a450bc505b, 인계 3591c63ffc8b9ec2eec711c8ee0586ca64d352fe, CI47075645572 SUCCESS(역사 승인). 기존 B2 및 ADR027 기준 변경 없음.

## 2. 산출물
source-rights-registry-v1.json, schemaVersion 1.0.0, ADR028_SOURCE_RIGHTS_METADATA_ONLY.
최초 등록 e7f3c8ebf3796b914af28cc300363575c44538c6; 정정 6c1b0e6cd93cf725581b30ac3d8fffc044ae9f09 (blob b540b72f6d2be0f181eb35bc025020c69e8550c9). 정정은 ETS의 법적 제한과 내부 취득 금지 분리, SA 의무 상태 정의, upstream 관계 및 archive hash 범위 명확화. 최초 기록 보존. 
163 sourceKey 레코드: C1 보고서의 기관 host 140개(별칭 분리), 공개·상용 어휘/상위 원천·시험/플랫폼 14개, 예외·미식별 fallback 9개. NGSL/TSL 12개 개별 배포 유형은 상위 레코드 아래 별도 UNKNOWN/HOLD 메타데이터(163개 분모에 중복 산입하지 않음). 이 수는 실제 독립 출판자·검증된 문서·허가된 자료 수가 아니다. sourceKey는 레지스트리 관리 키이고 어휘 영구 ID 아님.
| 법적 권한 | ALLOW | RESTRICTED | DENY | UNKNOWN | 합계 |
|---|---:|---:|---:|---:|---:|
| 자료 취득 | 0 | 8 | 0 | 155 | 163 |
| 내부 연구/검수 | 1 | 6 | 0 | 156 | 163 |
| 파생 제작 | 0 | 5 | 3 | 155 | 163 |
| 앱 배포 | 0 | 6 | 3 | 154 | 163 |
RESTRICTED는 조건 충족/허가 필요 상태이며 현재 실행 허용이 아니다. DENY는 해당 무허가 이용 범위의 금지이지 모든 가능한 계약/법정 예외에 대한 법률 판정이 아니다. ALLOW도 확인한 법적 범위에 한정. 각 레코드 4개 projectApproval NOT_APPROVED, AI 입력·제3자 전송도 NOT_APPROVED, historicalRecords PRESERVE_ONLY, metadataReview APPROVED_C2. effectiveStatus 163/163 HOLD. 실제 원천 사용 승인 0.

## 3. 주요 원천 분류
| 원천 | 취득 / 내부 / 파생 / 앱 배포 | 조건/우선순위 |
|---|---|---|
| WordNet 3.0 | R/R/R/R | 고지·면책 유지, 기존 고정 원천 P1 |
| CMUdict 고정 commit | R/A/R/R | 소스/바이너리 고지, 기존 고정 원천 P1 |
| OEWN 2025 | R/R/R/R | CC BY4.0 및 upstream, 정확 파일 검증 미완료 P2 |
| NGSL/TSL 1.2 | R/R/R/R | 페이지 수준 CC BY-SA4.0, 개별 배포본 UNKNOWN, P2 |
| IPA-dict en_US 1.0 및 upstream 변환 도구 | U/U/U/U | 고정 라이선스/계보/데이터 버전 미확정, HOLD |
| Merriam-Webster / Collins | R/R/D/D | 비상업 열람과 상업 제작/AI 검수 구분, 미허가 사용 제외 |
| Cambridge / AHD | U/U/U/U | 약관 접근/적용 범위 불명, HOLD |
| ETS | R/U/D/D | 지정 라이선스 가능 자료와 시험 문항 제한; 실제 시험 취득 내부 금지 |
| Apple | U/U/U/R | 플랫폼 정책일 뿐 자료 라이선스 아님 |
| 기관 host / 예외 / 미확인 | U/U/U/U | 개별 문서 권리/판본/원출판자 검증 전 차단 |
A=ALLOW, R=RESTRICTED, D=DENY, U=UNKNOWN. 사전 정의/예문/음원과 독립적인 사실/자체 집필 구분. AI input, training, commercialUse, thirdPartyTransfer는 별도 필드. 상용 원문을 AI 추론에 사용해도 학습과 자동으로 동일시하지 않으며, 별도 허용 확인 없이는 차단. 라이선스/notice, attribution, shareAlike(의무 상태), 지역 및 recheck 조건을 명시. 한국 저작권법/DB 권리/외국인 저작물, App Store 4.1/5.2/EULA 및 실제 배포 지역 검증 전 출시 HOLD. 
## 4. 계보 및 기본 차단 설계
sourceKey, versionStatus, source locator/hash/확인일, license, evidence URL/locator/access, hostAliases, lineage.group/upstream/independence/documentGroup, 4단계 legalPermissions, useConditions, projectApproval, effectiveStatus. 정확한 버전·해시·문서·일자는 확보되지 않으면 null/UNKNOWN. C1 출처 접근 결과를 그대로 구분하여 기록(새 열람 주장 없음). 
WordNet/OEWN 의미 계보와 CMUdict/IPA-dict/변환 발음 계보는 각각 최대 1개 독립 근거; upstream sourceKey는 계보 차단용 참조이지 동일 리비전의 정확한 사용 증거가 아님. 동일 문서 별칭·번역·재게시·동일 corpus 파생은 중복 불인정. 별도 출판 그룹도 실제 원문 lineage 불명 시 독립성 UNKNOWN. 업무 문맥은 정확 원문 documentGroup 필요. host만으로 ALLOW 불가; 실제 문서 판정이 상위 host에 우선, 상충/미확인/미승인은 fail closed. SEC 민간 공시, NASA 계약자, CDC 주정부 문서는 명시적 예외. unknown-source 및 historical-uninspected fallback 모두 HOLD. 개별 파일 UNKNOWN은 상위 공개 페이지 라이선스보다 우선 차단. C1 55 JSON 조사와 미검토 named/scalar 자료의 한계를 그대로 유지. 이 설계는 향후 엔진 활용 후보이며 현재 실제 검증기에서 적용됐다고 주장하지 않는다.

## 5. 검증·한계
등록 전 JSON parse, sourceKey 중복 없음, 필수 4개 권한 enum, upstream 참조 존재, projectApproval 4개 미승인, effectiveStatus HOLD를 메타데이터 작성 과정에서 검사. 최초 등록 후 GitHub 원문을 다시 parse하고 의미 정정 및 4개 상태/승인/HOLD 재검사 후 저장, 최종 집계 위와 일치. 독립 검증기, 런타임 적용, 신규 외부 권리 감사, 언어 검수, 파일별 라이선스/지역 권리 확인, 비용/속도 실측 모두 NOT RUN. 140 host의 publisher가 host로 대체된 것은 출판자 미확정 placeholder이며 법적 주체 확정 아님. C1의 불완전한 원천 인벤토리를 전수 인증으로 확대하지 않는다. 현 단계에서는 보수적 권리 분류 및 차단 정책을 문서/JSON으로 표현하는 데 한정한다.
신규 데이터셋 다운로드, 유료 API, 외부 문의, 원본 수정, 실제 어휘 검수, 영구 ID 발급, 실행 코드/CI 변경·실행 없음. 전용 workflow paths .cjs/.mjs 및 workflow 자체로 제한 확인. JSON/MD만 추가. 기존 실패 이력 유지.

## 6. 재개 / 승인 요청
C2 COMPLETE WITH HOLD 승인 요청. C3는 B2 6/616 및 610 HOLD_NO_B2_EVIDENCE의 구조적 원인과 원천/권리 연결 설계 평가에 한정. 실제 변경 제안 가능 범위 확대, B2 수정, 신규 데이터 취득은 별도 승인. C4 30개 표본 사전등록 NOT RUN. Phase D–E 평가 NOT RUN, F–H 미승인. C2 승인 및 C3 착수 확인 요청.
