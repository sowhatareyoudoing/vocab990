# ADR-033 Phase A | 원천별 이용 권한 제안

2026-12-05 KST · 00-3 결정용 · 네 원천에 한정한 정책 초안

**권고는 WordNet 3.0과 고정 CMUdict의 제한적 내부 검수만 차기 승인 대상으로 삼는 것이다.** 두 자료는 각각 의미·품사와 발음에 기여할 수 있다. 두 자료를 나란히 확보해도 동일한 언어 사실에 관한 독립 교차 근거는 생기지 않는다. OEWN과 English Wiktionary는 보완 후보로 보류한다. 현 단계의 실제 사용 승인은 0건이다.

## 이용 목적별 제안

아래 표는 고정 자료와 해당 용도의 결합을 판정한다. ALLOW는 확인한 라이선스에 그 용도의 허용 근거가 있다는 뜻이다. RESTRICTED는 명시한 조건 확인이 필요하고 UNKNOWN은 정확한 자료 또는 이용 환경의 근거가 부족하다는 뜻이다. DENY는 지정 방식의 이용을 금지한다는 뜻이다. 아래 네 원천에 일괄 법적 금지 판정을 내린 경우는 없다. 프로젝트에서는 미승인 행위를 모두 차단한다.

| 대상 | 신규 취득 | 내부 언어 검수 | 외부 AI 추론 입력 | 파생 작성 | 제3자 전달 | 앱 배포 | 상업 이용 |
|---|---|---|---|---|---|---|---|
| Princeton WordNet 3.0 고정본 | RESTRICTED | RESTRICTED | RESTRICTED | RESTRICTED | RESTRICTED | RESTRICTED | ALLOW |
| CMUdict 고정본 | RESTRICTED | ALLOW | RESTRICTED | RESTRICTED | RESTRICTED | RESTRICTED | ALLOW |
| OEWN 2025 일반판의 특정 배포 파일 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |
| English Wiktionary의 특정 판·항목·영어 의미 | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN | UNKNOWN |

C2에서 OEWN 일반판에 기록한 라이선스 수준 판정은 취득·내부·파생·앱 RESTRICTED, 상업 ALLOW다. 위 표의 UNKNOWN은 실제 파일을 지정해 적용할 때의 결론이다. Wiktionary도 적격 일반 기여 텍스트에는 상업적 재사용 경로가 있지만 개별 항목의 반입·인용 범위를 판별해야 한다. 상업 이용 ALLOW가 표시된 원천에도 복제·전달·배포 행의 조건은 함께 적용된다. [C2 권한 보고](../PHASE_C2_RIGHTS_REGISTRY_REPORT.md) · [고정 등록부](../source-rights-registry-v1.json) · [개별 항목 권리 검토](../D0_B0_FINAL_REPORT.md)

| 원천 | 프로젝트 승인 제안 | 허용을 검토할 최소 단위와 중단 지점 |
|---|---|---|
| WordNet | 현행 HOLD. 다음 결정에서 조건 충족 시 내부 열람만 승인 제안 | 승인된 기존 슬롯 × 고정 판본의 POS·synset 위치. 정확 의미를 판별할 수 없는 위치는 후보로 남긴다. 고정 사본 재취득이 필요하면 별도 취득 승인이 선행한다. |
| CMUdict | 현행 HOLD. 다음 결정에서 조건 충족 시 내부 열람만 승인 제안 | 승인된 기존 표제어 × 고정 행·변이 번호. 음소와 강세 구조에 한정한다. 품사별 변이 배정과 미국식 IPA 인증에는 별도 직접 근거가 필요하다. |
| OEWN | 특정 파일 확인 전 승인 보류 | 파일·고지·계보를 확인해도 같은 Princeton 계보는 한 번만 센다. 독립성 결손을 보충하는 용도로 승인하지 않는다. |
| English Wiktionary | 정확 항목 권리·계보 확인 전 승인 보류 | 동결 oldid의 English/어원/POS/정확 의미 단위. 페이지 내 인용, 사전 반입, 음원은 별개다. 자료별 심사가 불가능하면 제외한다. |

## 판본·공식 근거·남은 조건

**Princeton WordNet.** 3.0 (2006), NLTK 배포 리비전 `550b6625bcef1f2abff2ff770a5a0d272c9c6b2a`의 `packages/corpora/wordnet.zip`. 기록된 아카이브 SHA-256은 `cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59`, 내부 라이선스 SHA-256은 `7731175a77952e259390b496fab905e57118b8d19ad3a8383c67eee724ff443f`다. D0-B2는 37개 POS·표제어 위치를 확인했고 목표 의미 대응을 확정한 수는 0이었다. 원 라이선스는 고지·조건·면책 유지 및 Princeton 명칭의 홍보 사용 제한을 둔다. 인용 정보를 보존한다. 동일조건변경허락(SA) 요구는 C2에 기록되지 않았다. 일반 학습 의미와 전문·업무 의미의 경계, 연어·문법·번역은 이 위치 정보로 확정할 수 없다. 공식 조건은 2026-12-03 C1, 고정 배포 메타데이터와 고지는 12-04 D0-B2의 확인 기록을 인용했다. [Princeton 라이선스](https://wordnet.princeton.edu/license-and-commercial-use) · [인용 안내](https://wordnet.princeton.edu/citing-wordnet) · [D0-B2 고정 기록](../d0-b2-source-verification-v1.json)

**CMUdict.** `cmusphinx/cmudict@74790861f652b15e4ac49015a90074ad62a27690`, 기존 설치본 cmudict 1.1.3의 `cmudict.dict`, SHA-256 `81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22`. LICENSE Git blob `81a0ae8ec00962d2ccce9f93c1dcb17d3cb57abb`. 1993–2015 Carnegie Mellon University의 BSD형 2조건에 따라 소스 재배포에는 저작권·조건·면책을 유지하고 바이너리 재배포에는 동봉 문서 등에 이를 재현한다. SA 의무는 기록되지 않았다. 2026-12-04 D0-B1/B2의 고정 고지·행 대조를 인용했다. 과거 6개 표제어의 10행은 구조 확인까지였고 8슬롯의 IPA 비교는 NOT RUN이었다. ARPAbet 변환 규칙, 품사별 변이와 독립 발음 자료를 확인해야 한다. CMU 파생 IPA 표는 독립 원천 수에 더하지 않는다. [고정 LICENSE](https://github.com/cmusphinx/cmudict/blob/74790861f652b15e4ac49015a90074ad62a27690/LICENSE) · [B1 판본·행 기록](../D0_B1_FINAL_REPORT.md) · [B2 검증 범위](../D0_B2_FINAL_REPORT.md)

**Open English WordNet.** 2025-12-31의 2025 일반판(non-plus)이 기존 후보이며 2025+는 범위 밖이다. 2026-12-03 C1/C2가 확인한 프로젝트 수준 조건은 CC BY 4.0과 상위 WordNet 고지다. 재사용 시 저작자·출처, 라이선스 링크, 변경 사실, 상위 고지를 보존하고 추가 제한 금지 조건을 검토한다. BY 자체에 SA 의무는 없다. 일반판 파일명·해시·동봉 고지, 개별 추가 항목의 원계보는 UNKNOWN이다. 2026-12-05 공식 배포 목록 조회에서 응답 내용을 확보하지 못했다. 이전 기록의 판본 후보를 유지한다. [공식 배포 목록](https://en-word.net/downloads) · [프로젝트 라이선스](https://github.com/globalwordnet/english-wordnet/blob/main/LICENSE.md) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [기존 판본 조사](../PHASE_C1_SOURCE_RIGHTS_REVIEW.md)

**English Wiktionary.** 하나의 배포판 대신 기존 D0-R의 30개 pageId·oldid·시각·제공자 해시와 D0-B2의 6개 고정 리비전을 참조한다. 예컨대 meeting의 oldid는 96102164다. 6개 리비전에서 확인한 후보 절 11개, 정의 후보 행 58개는 8개 목표 슬롯의 정확 의미 연결 0건으로 남았다. 2026-12-05 확인한 Wikimedia 이용약관 §7은 통상 기여 텍스트의 CC BY-SA 4.0 및 해당되는 GFDL 선택 경로, 반입 텍스트의 예외와 추가 표시, 저자 귀속, 수정 표시, 비텍스트별 라이선스를 구분한다. CC 경로로 각색한 표현을 공유할 때는 적용되는 SA와 라이선스 고지를 지켜야 한다. GFDL 선택 가능 여부, 인용·공정이용, Webster·WordNet 등 상위 원천, 개별 저자 귀속은 항목별로 남아 있다. SA가 앱 전체에 적용된다고 가정하거나 반대로 적용 범위를 0으로 두지 않는다. 음성의 판본·권리·화자·지역은 별건이다. [Wikimedia 이용약관 §7](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en) · [D0-R 리비전 기록](../d0-r-source-metadata-v1.json) · [B2 개별 범위](../D0_B2_FINAL_REPORT.md)

## 승인 기록에 필요한 사항

각 승인은 원천·판본/파일·위치·슬롯/필드·용도·담당자·수신자·허용 범위와 종료/재검토 조건을 함께 지정한다. 내부 열람은 접근 제한 환경으로 한정한다. AI 입력 전에는 보낼 최소 내용, 수신 서비스, 보존·훈련·재전달 조건과 고지 이행을 특정해야 한다. 프로젝트 제안은 이 정보가 없는 외부 입력·전달의 차단이다. 모델 학습은 이번 추론 심사 범위 밖이다. 내부 작성물의 내보내기 전에 원문·번역에 의한 재현·가까운 바꿔쓰기, 독자 문장 안에 섞인 미확인 사실, 실제 제품에 필요한 고지를 점검한다.

한국과 실제 App Store 배포 국가, 데이터베이스 권리, EULA·DRM과 고지·SA의 양립 여부는 네 원천 모두 제품 수준 UNKNOWN이다. 기존 기록에 프로젝트 사용 만료일은 없다. 이를 무기한 승인으로 해석하지 않는다. 최초 사용 전과 판본·조건·지역·수신자·배포 형태 변경 시 재판정한다. 조건의 불이행, 개별 예외 또는 계보 불명은 해당 용도 HOLD다. 기존 163개 등록부와 과거의 일회성 진단 승인은 그대로 보존한다.
