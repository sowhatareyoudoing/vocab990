# VOCAB 990 — ADR-013 Catalog 500 총괄 보고서
보고 대상: 00. 개발 총괄 및 로드맵 / 담당: 04. TOEIC 단어 데이터베이스
2026-12-02 KST. 후보 candidate500-v0.4.0. **STAGING 구축 완료 / RELEASE HOLD.**
승인 명세: CATALOG500_TASK.md (blob ebfc1cd4a97423f753a74a371a4c1935fb5f6c45). 브랜치 feature/vocab-01-02.
## 1. 산출 및 검증
- v03 원본 blob 1de084f614e638bb7d814d0c0ef9e77ebd33d75f, 기존 100 표제어/104 의미/25 제안 보존. 신규 400 표제어를 100씩 4배치, c500-bNN-NNN 임시 식별자만 사용. 총 500 고유 표제어; 중복 0. 기존 24 운영 매핑 포함 원본 수정 없음. 신규 영구 ID 0, 운영 변경 0, main 병합/배포 없음.
- 신규 400 target(품사, 뜻, 자체 작성 연어 및 예문, 한국어 해석), 그중 일반 의미와 다른 의미 후보 112, 동일 의미의 TOEIC 문맥 288. 일반 의미 112는 POS/뜻만 작성; 별도 예문/연어는 미완료. 기존 104+신규 512=616 의미 슬롯; 과거 제안25 포함 CSV 641행(표제어/승인된 카드 수 아님). 신규 400 U/review-needed, IPA null, 빈도/순위 null. TOEIC 관련성은 편집 후보이며 실제 출제 빈도 아님.
- catalog500-batch-01~04.json, catalog500-manifest.json, catalog500.json, catalog500.csv, validate-catalog500.cjs, validate-catalog500.test.cjs, benchmark-catalog500.cjs, validate-catalog500-artifacts.cjs. 배치 누적 200/300/400/500 모두 PASS; CSV 수 297/412/531/641. JSON/CSV 실제 저장본과 생성 결과 바이트 동일. JSON SHA256 c89e84573543c05b3de18cc7feacb25d3298274c34702ae35f83d50b92edd9c6; CSV cb066eb7e94b45ad432630d76ba5426d9dbe418a1916840d8c9f49139a78533a.
- validator: 정규화 중복/임시 ID ledger/원본 blob/배치 blob/누적 count/영구 ID 차단/불확실 순위/출시 gate/CSV formula 방어/정합성. 과거 제안 6개가 신규 4표제어와 중첩: 10건 경고(정확 2/동일 POS 8). 경고는 의미 중복 확정이 아님. 의미 near-duplicate는 수동 판정 필요.
## 2. 기존 100 및 25 제안 품질 검토
- catalog500-existing-review.json: 기존 104 의미의 AI 편집 검토 기록. 기존 U66 전부 WordNet 실제 gloss 대조; 사전 보완 D 제안61, U 유지5 (adhere v000016:s01, recruit v000054:s01, benefit v000060:s01, balance v000068:s01, exempt v000098:s01). 기존 등급 자체는 변경하지 않음. 61은 사전 근거 제안이지 TOEIC 맥락 검증 완료가 아님. 기존 비-U38의 모든 출처/IPA를 독립 재인증하지 않음.
- 과거 제안25 모두 WordNet 검색/Collins 본문 비교. WordNet adjective discount 미색인; Collins American adjective 17–18 / British modifier12 근거로 보완. issue refund는 사전 일반 제공 의미+공식 선택지 맥락(오답 가능성 구분); certificate와 같은 의미군 가능. 제안 U9에 D 제안9. 기존 25 제안 상태 유지. 총 70개 D 변경 제안, 5개 U 유지(기존 U75 대상); 운영 등급/원본 변경 없음.
- ETS 공식 sample PDF 지문 p16 available: 업무 수행 가능 여부로 범위 한정, p11 benefit: 자동사 단독 용법, benefit from 문형 자체를 입증하지 않음, p15 meet requirement, p14 delayed 수동태. 원래 T 등급의 범위 재검토 필요. 선택지와 지문/스크립트/정답을 구별. 이전 143개 기록의 전수 정확성/원문 재대조는 미완료.
- outstanding 뛰어난/미결제/미해결, issue 문제/간행물 호/발급·환불, meet 만남/요건·기한 충족, cover 덮기/비용/보증/범위/대행을 검토하고 추가 의미/merge/split 보류 사항 기록. 일반 의미를 삭제하거나 TOEIC 전용으로 단정하지 않음.
- 실제 gloss 재확인 91항목(기존 U66+제안25, discount는 WordNet 미색인). WordNet 3.0 및 CMU 파일 실제 CI 다운로드 및 해시 확인. 500개 중 WordNet 요청 POS 전부 일치497; 예외 goods(복수 표제어), retail(수식어 분류), despite(전치사 미색인) Collins 별도 검토. CMU 500/500 표제어, 다중 발음 후보 118(기존24/신규94). ARPAbet 후보만 저장, 품사별 IPA 전수 검수 완료 아님.
- catalog500-lexical-results.json: 500 조회 결과, 출처 버전/해시, source CI 46803820244/job143196679354. CATALOG500_THIRD_PARTY_NOTICES.md: 실제 WordNet/CMU 라이선스 고지. 사전 정의/공식 문항 원문을 학습 콘텐츠에 대량 복제하지 않음. 신규 400의 개별 의미/품사별 IPA/연어·예문·번역/독립 업무 문서 전수 검증은 남음. 신규 candidate sourceStatus/grade는 초기 상태 보존; lexical evidence는 sidecar 참조.
## 3. 공식 목록 접근
- 공식 사이트 NGSL/TSL 1.2 CC BY-SA 4.0 확인. 웹 도구 text/csv 미지원; CI 실제 HTTP200, NGSL UTF-8-sig, TSL cp1252(UTF-8 실패 후 처리). 원본 bytes 해시 고정, 행 수/헤더/순위 정수/정규화 충돌 검사 후 exact headword aggregate만 산출.
- NGSL 2809개, 279/500(기존53 신규226). TSL 1250개, 169/500(기존34 신규135). 합집합 448/500=89.6%, 신규361/400, 기존87/100, 양 목록 중복0(현재 후보 매칭 기준). 52개는 두 목록 exact match 없음; 자동 탈락/우선순위 결정하지 않음. 굴절형/의미/시험 출제율과 구분. 개별 rank/membership 미통합, 원본 목록 재배포 없음. source audit JSON에 원본 해시, 출처, 집계 보존. 개인 암호화 참고 단어장 재대조 NOT RUN(복호화 환경 부재); 비공개 파일/암호 미등록.
## 4. CI 및 성능
- 실제 Node v22.16.0, Ubuntu GitHub Actions run 46805007066 job143200688476, 검증 SHA 3806f26b55c78b405b4b5e7bd70914e7db993386, completed success. 기존13+40+15+23=91, 신규27, 총118/118 PASS. 별도 artifact check PASS, 4배치 누적 PASS, release gate 예상대로 실패(출시 차단). workflow checkout/setup-node full SHA pin, read-only, branch-only. source probe 성공 로그 확인(실패 catch가 CI를 자동 fail시키지는 않으므로 실제 로그 판정 필요).
- 3회 예열/10회 반복. 500 실제 후보 identity+기존104 evidence+CSV+projection 중앙값9.788ms 최대13.521ms, RSS 중앙82,540,544 bytes 최대82,604,032. 4000 고유 합성 identity+기존 근거 반복4160 중앙22.115ms 최대28.852ms, RSS 중앙88,735,744 최대91,938,816 bytes. 합성은 실제 4000 단어/완전한 4000 manifest 또는 신규 lexical 의미 검증이 아님; 기존 근거는 실제 원래 표제어로 검사. iPhone/PWA 및 앱 실제 메모리 미시험. 500 staging 경량 projection 173,696 bytes, 실제 앱 배포용 아님. 
- main 대비 작업 허용 경로 외 변경 0개 (보고 전 compare 71 ahead/18 behind). main 최신 기준 통합 회귀는 승인 후 별도.
## 5. 학습 계약 및 출시 기준
CATALOG500_ID_FSRS_QC_CONTRACT.md: 03 학습 단위 word/sense/card ID 분리, FSRS event schema 제안, 기존 due/bookmark/session/backup 보호 및 ambiguous legacy card 유지, 상태 복제 금지, idempotent reversible migration, 05 visual 의미 연결 및 정답 노출 방지, 출처 canonical document/hash 독립성 W2 기준, 위험 기반 별도 검수 패스·불확실 제외·humanReviewed=false·출시 기준 변경 별도 ADR. 실제 연동/합의/운영 마이그레이션 없음.
## 6. 총괄 검토 요청
500 후보 제작 및 구조 검증 결과 인정 요청. 사용자 직접 500개 검수 요구하지 않음. 독립 언어 최종 검수 0, 신규 IPA/의미 근거 보완, 5개 U 및 모든 신규400 U, T 문형/출처 범위 검토, 독립 업무 문서/권리 판정, 52 목록 불일치 후보 재평가, 학습 카드 중첩 해결 후 출시 판단 필요. 현재 전부 review-needed/HOLD. 500→1000 또는 영구 ID/운영 통합/배포는 별도 총괄 승인 전 금지.
CI https://github.com/sowhatareyoudoing/vocab990/actions/runs/46805007066
