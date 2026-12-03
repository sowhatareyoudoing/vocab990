# ADR-028 Phase C1 — 공식 원천·권리 근거 조사
2026-12-03 KST | L00 → 00-2 | C1 PARTIAL (공식 라이선스 주요 확인 완료, 아래 HOLD 잔여). 본 문서는 권리 조사 기록이며 C2 실행용 레지스트리, 법률 자문, 자료 취득/출시 승인 또는 실제 언어 검수가 아니다.

## 1. 인계 및 범위
HEAD 3591c63ffc8b9ec2eec711c8ee0586ca64d352fe 일치 확인. ADR028_LEXICAL_ENGINE_TASK.md (blob 0ae0bc897dc1ae4b9345fcb0085f52a2a1e8c205), PHASE_B_FINAL_REPORT.md (9dac6b11417be329cdf6adadf8e05100d6573656), PHASE_C_HANDOFF.md (5bc1d964217f62ef5b94f765fcd3395663566a94) 확인. Phase B 실행 53bc4b47ff9e341a1119774e1cce70a450bc505b, CI47075645572 SUCCESS는 승인된 인계 기록에 근거; CI 재실행/원본 로그 재감사 없음. B2 6/616 합성만, 나머지 610 HOLD_NO_B2_EVIDENCE. 실제 언어 변경·권리 승인·출시 불가.
역사 기록: CATALOG500_THIRD_PARTY_NOTICES.md (9d315afdfaa3607a99d4f700cbf0d57fe4a64c96), PHASE_A_CHECKPOINT.md. 기존 판정·원문·등급 보존. 신규 검토는 공식 웹 정책 및 라이선스 페이지의 열람/검색 색인 확인에 한정. 확인일은 아래 모두 2026-12-03 KST; 정책 버전이 표시되지 않으면 날짜 기준 관측본으로만 표시. 원천 데이터 다운로드 및 해시 신규 산출 없음. 링크는 권리 증명과 별개이고 실제 자료의 취득/검수/파생/배포는 별도 승인 필요.

## 2. 신규 확인 — 공개 어휘 원천
| 원천/정확 범위 | 기존 기록 | 신규 공식 근거와 판단 | 남은 제한 |
|---|---|---|---|
| Princeton WordNet 3.0 (2006) | NLTK archive SHA256 cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59; lookup only | https://wordnet.princeton.edu/license-and-commercial-use 및 https://wordnet.princeton.edu/citing-wordnet : 사용·수정·복제·상업 배포 허용, 모든 복제/수정본에 고지·면책 유지, 인용, Princeton 홍보 사용 제한. | 기존 archive 재다운로드/재해시 NOT RUN. 원 저작권 유지. 사전 정의 복사 없이 뜻/문형 검증 보조. |
| Open English WordNet 2025 (2025-12-31, 일반 어휘판; 2025+ 별도) | 정확 버전 미확정 HOLD | https://en-word.net/downloads 및 https://github.com/globalwordnet/english-wordnet/blob/main/LICENSE.md : CC BY 4.0, Princeton 기반 데이터 원 라이선스 유지 및 양쪽 출처 표시. https://creativecommons.org/licenses/by/4.0/ : 상업 사용/변경 가능, 표시/라이선스 링크/변경 표시/추가 제한 금지. | 일반 어휘판을 후보로 제안할 뿐 선택·취득 미승인. 실제 release 내부 고지/해시 및 개별 계보 NOT RUN; WordNet과 독립 증거로 중복 계산 금지. |
| CMUdict commit 74790861f652b15e4ac49015a90074ad62a27690 | 1993–2015 notice; ARPAbet lookup | https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/LICENSE : 고정 commit의 BSD-style 2-condition 사용/재배포 허용, 소스 고지/조건/면책 유지, 바이너리 동봉 문서에 표시. 상업 금지 조항 없음. | raw URL 열람 실패했으나 해당 commit GitHub LICENSE 페이지 확인. 원본 재해시 미실시. ARPAbet→IPA 변환 및 POS/발음 변이 검증 별개. |
| IPA-dict en_US | 신규 검토 대상; 기존 확정 버전 없음 | https://github.com/open-dict-data/ipa-dict/blob/master/LICENSE (MIT, 2016 dohliam) 및 https://github.com/open-dict-data/ipa-dict/blob/master/README.md (데이터별 예외): 미국식 데이터는 수정 cmudict-ipa와 syllabify 기반. MIT 일반 조건은 상업 이용 가능, 고지/허가문 유지. | master 가변 ref, 정확 데이터 commit 및 upstream 라이선스/고지 전체 미확정 HOLD. CMUdict 계보 동일 가능성으로 독립 발음 근거 불인정. en_UK 등 다른 데이터까지 MIT 일반화 금지. |
| NGSL 1.2 (2023-04; 2809) | 역사 CC BY-SA 4.0 | https://www.newgeneralservicelist.com/new-general-service-list : Browne/Culligan/Phillips, 명시 CC BY-SA 4.0. | 개별 파일 고지/해시 미확인. |
| TSL 1.2 (1250; 공개 페이지에서 정확 릴리스일 미확정) | 역사 CC BY-SA 4.0 | https://www.newgeneralservicelist.com/toeic-service-list : Browne/Culligan, 명시 CC BY-SA 4.0, 준비자료 기반 목록. | 실제 시험 출제 빈도/순위/커버리지에 사용 금지. 개별 파일 고지/해시 미확인. |
NGSL/TSL 공통: https://creativecommons.org/licenses/by-sa/4.0/ : 상업적 복제 및 변경 가능, 저작자/라이선스/변경 표시, 공유하는 적용 대상 파생물 동일조건(또는 허용 호환 라이선스), 추가 법적·기술적 제한 금지. 데이터베이스 권리 적용 범위, 단순 집합 vs 파생 DB, 앱 내 기술 제한 및 배포 구조는 별도 검토. 앱 전체가 자동으로 SA 대상이라 단정하지 않음. 공식 도메인은 newgeneralservicelist.com (https://www.newgeneralservicelist.com/faqs-4). 전 목록 취득·재배포 및 라이선스 적용 설계 승인 전 HOLD.

## 3. 상용 사전
| 원천 | 기존 기록 | 신규 공식 근거/범위 | 제한 |
|---|---|---|---|
| Merriam-Webster 온라인, 약관 2024-10-23 | 참조만, 권리 미확정 | https://www.merriam-webster.com/i/terms-of-use : 개인 비상업 이용, 일부 비영리 교육 제한, AI 개발/학습·컴퓨터 분석용 자동 추출에 서면 동의 필요. https://dictionaryapi.com/info/copyright : 저작권 고지. | 본 상업 앱 생산/AI 검수에서 무허가 추출·사전 내용 이용 승인하지 않음. 단순 기존 출처 포인터 유지와 원문 사용 구분. 실제 entry 판본/이용 계약 없음. |
| Collins Dictionary 온라인 | 참조만 | https://www.collinsdictionary.com/terms-and-conditions : 개인 비상업 열람 및 제한적 가정용 발췌, 상업적 사용·수정·저장·배포는 사전 허가 필요. | 정확 사전판/약관 효력 날짜 미확정. 본 프로젝트 내 내용 사용 HOLD; 상업 재사용 무허가 금지. |
| Cambridge Dictionary 온라인 | 참조만 | https://dictionary.cambridge.org/about (공식 색인: 저작권/약관 적용); https://dictionary.cambridge.org/license (언어처리·전자 앱 데이터 별도 라이선스 제공). | Dictionary 약관 직접 열람 실패. Cambridge Core 약관은 별개 플랫폼이므로 대체 근거로 사용 안 함. 정확 entry 판본 및 권리 미확인 HOLD, 배포 허가 없음. |
| American Heritage Dictionary (추가 발견) | catalog500.json URL에 포함 | https://www.ahdictionary.com/ (기존 포인터의 host) | 공식 현행 약관/정확 판본 확인 미완료. C1 잔여에 추가; HOLD. |
공개 접근, 인용, URL 또는 자체 작성 예문은 상용 사전의 내용을 프로젝트에 추출/파생/배포할 권리와 동의어가 아니다. 법정 예외 적용은 개별 사실/관할에 따라 달라 자동 승인 금지. 상용 사전 권리 공백으로 ADR027의 직접 사전/독립 교차 근거 요건 완화 금지.

## 4. 기존 기관 업무 문맥 원천
고정 catalog500.json에서 URL 문자열 host/고유 URL만 프로그램 투영. 20개 .gov host, 고유 원 URL 30개 (중복 제거; 역사 sidecar 전체 조사 아님). 문서 본문을 채팅에 복사하거나 외부 전송하지 않음. 미국 연방 공식 직무 저작물은 미국 저작권법 17 USC 101/105에 따라 일반적으로 보호 대상이 아니지만 법정 예외, 양도받은 권리, 계약자/외부 기고, 해외 권리, 상표/로고와 약관은 별개. https://www.copyright.gov/title17/92chap1.html. 주·지방정부/민간 자료에 이 조항 자동 적용 금지.
| 기관/host | 공식 근거 또는 확인 범위 | 판단/잔여 |
|---|---|---|
| CFPB / consumerfinance.gov | https://www.consumerfinance.gov/privacy/website-privacy-policy/ (2023-12 개정, 2024-12-12 페이지 수정): 자체 자료 공개영역, 출처 표시 권장, 제3자/상표 별도 | 기존 Regulation Z 1026.7/11의 정확 버전·외부 주석 대조 HOLD |
| SBA / sba.gov | https://www.sba.gov/about-sba/open-government/about-the-sba-gov-website/ : 정부 정보 공개영역, 민간 자료 예외 | 기존 plan/manage business 두 URL의 작성자·현재 버전·접근 및 범위 HOLD |
| NIST / nist.gov | https://www.nist.gov/copyrights-disclaimers : 표시된 저작물 예외, 출처 표시 권장; https://www.nist.gov/open/copyright-fair-use-and-licensing-statements-srd-data-software-and-technical-series-publications 별도 데이터 조건 | 2017-07 risk guidance 기사/첨부 자료 작성자·권리 및 해외 적용 확인 HOLD |
| OSHA / osha.gov | https://www.osha.gov/laws-regs/standardinterpretations/1992-09-15 규정 공개영역 설명; https://www.osha.gov/harwoodgrants/grantmaterials/bylanguage/ 제3자 자료 권리 예외 | employer responsibilities / hazard identification / 1926.1427 별도 본문·버전 HOLD |
| Acquisition.gov / acquisition.gov | 17 USC 101/105; FAR 27 일반 제3자 권리 구분 https://www.acquisition.gov/index.php/node/30438/printable/print (사이트 전체 재사용 허가 아님) | FAR subpart 52.2, 17.106-1, 52.246-19, 13.106-3, 16.603-2 및 FAC2005-17 버전·출처 대조 HOLD |
| SEC / sec.gov | 기존 두 URL은 EDGAR 민간 계약 exhibit (825313/000110465902001048, 879585/000110465923119120) | SEC 공개 호스팅은 민간 계약에 공공영역 부여 아님; 실제 권리 UNKNOWN/HOLD |
| GovInfo / govinfo.gov | 기존 CFR-2024-title17-vol3 sec210-2-01; 연방 규정 후보 | 공식 게시판 정책·정확 문서 권리 확인 HOLD |
| EDRN/NCI / edrn.cancer.gov | 15th workshop agenda, 발표자/외부기고 가능 | 별도 정책 및 문서 확인 HOLD |
| OPM / opm.gov | training-program-management; 일반 open data FAQ https://www.opm.gov/frequently-asked-questions/open-data/general/what-is-open-data/ (해당 페이지 권리 증명 아님) | 정책/문서 HOLD |
| HRSA / hrsa.gov | sample renovation budget narrative | 정책/문서 HOLD |
| FAA / faa.gov | DER recurrent online topics | 정책/문서 HOLD |
| USCIS / my.uscis.gov | international appointment | 정책/문서 및 접근/개인정보 범위 HOLD; 로그인/개인 자료 취득 금지 |
| NSF / nsf.gov | e-recruit application guide | 정책/문서 HOLD |
| CBO / cbo.gov | publication/62105 | 정책/문서 HOLD |
| LOC / guides.loc.gov | small-business-hub marketing/promotion, 외부 자료 링크 가능 | 정책/문서 HOLD |
| Recreation.gov / recreation.gov | rules-reservation-policies; 운영 계약 및 제3자 가능 | 약관/문서 HOLD |
| Michigan / michigan.gov | consumer alert avoiding unhappy returns | 해당 주 기관 권리/문서 HOLD |
| Minnesota / mn.gov | DHS financial reports and forecasts | 해당 기관 권리/문서 HOLD |
| Redlands / redlands.gov | facility rentals | 지방정부 및 공급자 권리 HOLD |
| Virginia / law.lis.virginia.gov | code title55.1/chapter22/section55.1-2241 | 법령 원문과 편집/부가자료의 권리 및 공식 사이트 정책 확인 HOLD |
정확 문서 locators는 고정 catalog500 원본에서 필요한 row만 조회. URL 수는 source occurrence/독립 문서/권리 승인 수가 아님. C2 전 기관별 공식 정책 및 기존 실제 문서 작성자/권리/관할/판본·locator/lineage를 확인; 현재 어떤 기관 행도 프로젝트 상업 배포 허가로 승격하지 않음. 기존 historical pin 43개 이름 확인, 모든 ledger의 추가 host/문서 inventory는 NOT RUN. 우선 범위가 frozen catalog임을 명시하고 후속 범위 보완.

## 5. 시험·플랫폼 정책
- ETS TOEIC licensing policy, effective June 2017: https://www.ets.org/legal/permissions/licensing.html# ; 공개 샘플도 복제 허가 필요, 일부 지정 자료만 유상 라이선스 가능, 전체 공개 시험지/개별 문항은 라이선스 불가, 번역 제한, 기간·지역별 계약, 상표 표지 사전 검토, 로고/홍보 제한, 영문 및 현지 언어 고지 조건. https://www.ets.org/legal/permissions.html ; https://www.kr.ets.org/content/ets-org/es/en/home/legal/trademarks.html (상표 지침). 실제 시험 원천 취득/재현/번역/상표 사용 승인 없음. 기존 ETS 포인터는 유지하되 근거 권리 미확정. 제품명·설명·상표·고지·지역 별도 출시 검토.
- Apple App Review Guidelines https://developer.apple.com/app-store/review/guidelines/ §5.2, 특히 5.2.1/5.2.2/5.2.3 및 4.1: 제3자 콘텐츠/상표 적법한 이용권, 허위 제휴 금지, 서비스 접근·표시 허가 및 요청시 권리 입증. https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/ 권리 문서 예시. 확인일 기준 웹 정책이며 정확 개정일은 미확정. Apple 지침은 자료 취득/사용 라이선스를 부여하지 않음. 실제 앱 심사/개발자 계약/지역별 조건 NOT RUN.

## 6. 재개 및 한계
C1 PARTIAL. 공개 데이터 주요 공식 라이선스, 상용 사전 제한 및 ETS/Apple 정책 검토 완료; IPA-dict 정확 commit 및 upstream, Cambridge 약관 전문, AHD, NGSL/TSL 개별 배포본/TSL 날짜, 기관별 정확 문서 권리와 추가 역사 출처 inventory 미확인 HOLD. 신규 자료 다운로드, 유료 API, 기관 문의, 시험 본문 취득, 코드/CI 변경·실행, 어휘 검수/반영 없음. 원본 해시 재확인 불필요; Phase B 승인 기록 보존. C1 잔여부터 재개 후 C2에서 네 권한을 각각 ALLOW/RESTRICTED/DENY/UNKNOWN 분류하고 원천의 법적 허용과 프로젝트 승인 여부를 별도 기록. C3/C4 NOT RUN. 불확실하면 자료 원문 사용/재배포 차단. 신규 데이터 취득은 구체적 범위·버전·고지·비용·저장·사용 계획 명시 후 총괄 별도 승인. 본 문서만 추가.
