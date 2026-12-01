# LEARNING_SCIENCE — 학습 설계 근거

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

근거 수준은 연구의 수렴성과 앱에 대한 직접성을 고려한 정성 분류이며 정식 GRADE 평가가 아니다. 학습법 일반의 효과와 VOCAB 990 자체의 효과를 구별한다. 앱 자체 비교 실험은 없음.

| 원리 | 근거 수준(일반) | 현재 구현 | 향후 개선 |
|---|---|---|---|
| 능동적 회상/인출 연습 | 높음 | 뜻 숨김, 공개 후 자기평가 | 선택적 타이핑, 지연 재검증, 피드백 |
| 분산 학습/간격 반복 | 높음 | 정오답 기반 간격 | 개인화 일정 및 부하 관리 |
| L2 어휘 의도적 학습 | 중간~높음 | 카드·연어·예문 | 맥락/생산적 어휘 테스트 |
| 관련 시각 자료/이중 부호화 | 중간, 조건부 | SVG 또는 개념 카드, 끄기 | 의미 적합성 및 지연 회상 평가 |
| 인지 부하/장식 억제 | 중간~높음 | 학습 카드와 오프닝 분리 | 불필요한 요소 제거, 접근성 |
| FSRS | 모델/기술 근거; 앱 효과 불확실 | 미구현 | 고정 버전·검증·비교 |

## 현행 스케줄러
skim: known은 due=null로 향후 자동 복습 제외; learn은 due=현재. 연상 학습 후 즉시 기억 확인. review의 answer(true): interval=min(60,max(1,(이전 interval 또는 0)*2)) 일, due=현재+interval×86400000; false: interval=0, due=현재+600000ms. correct/miss 카운트. due 조건은 state=learn 및 due<=현재. 1→2→4→8→16→32→60일은 연속 성공 예시. 오답은 간격 초기화. 일정은 일 단위 밀리초라 날짜 경계/여행/기기 시간 변경 검증 필요. 현재 기억확률/안정성/난이도 추정 없음. 10분/60일은 앱의 휴리스틱이지 과학적 최적값 아님.

## 근거와 한계
- Dunlosky et al. (2013), Improving Students’ Learning With Effective Learning Techniques: 연습 시험과 분산 학습의 높은 일반적 효용. [논문](https://doi.org/10.1177/1529100612453266).
- Donoghue & Hattie (2021), A Meta-Analysis of Ten Learning Techniques: 인출/분산 학습 효과의 수렴. [논문](https://doi.org/10.3389/feduc.2021.581216). 실험 과제와 평가 시점 차이 존재.
- Kim & Webb (2022), The Effects of Spaced Practice on Second Language Learning: A Meta-Analysis. L2 학습에서 분산 효과; 지연 평가에서 간격 길이가 중요할 수 있으며 균등/확장 간격의 일률적 우위는 확인되지 않음. [논문](https://doi.org/10.1111/lang.12479).
- Webb et al. (2020), How Effective Are Intentional Vocabulary-Learning Activities? A Meta-Analysis. 카드 등 단어 중심 활동의 효과는 평가 유형·지연에 따라 달라짐. [논문](https://doi.org/10.1111/modl.12671).
- Multimedia Design for Learning: An Overview of Reviews With Meta-Meta-Analysis. 의미 있는 신호/정합성, 불필요한 세부 제거의 근거. [논문](https://doi.org/10.3102/00346543211052329).
- Seductive Details, Cognitive Load, and Learning Outcomes: A Multi-level Meta-analysis and MASEM. 관련 없는 장식은 평균적으로 학습에 불리할 수 있음. [논문](https://doi.org/10.1007/s10648-025-10099-z).
- [FSRS 공식 프로젝트](https://github.com/open-spaced-repetition/fsrs4anki), [Anki 매뉴얼](https://docs.ankiweb.net/deck-options.html#fsrs). 기술 문서이며 TOEIC 점수 향상 RCT 근거와 동일하지 않음.
참고문헌은 선택적 근거 검토이며 체계적 신규 문헌고찰을 수행한 것은 아님. 학습 내용, 평가 형식, 간격, 사전 지식에 따라 효과 차이. 시각 자료가 모든 추상어에 유리하다는 근거 부족.

## FSRS 도입 제안 (미구현)
버전 고정된 오픈소스 구현/라이선스 선택; 난이도 D, 안정성 S, 인출가능성 R 및 실제 시간/평가 기록을 모델 계약에 맞게 관리. 기존 이진 자기평가를 과거 4등급 기록으로 위조하지 않는다. 신규 로그부터 평가 정의(Again/Hard/Good/Easy 후보)와 UI 인지부하 비교; 기존 due 유지 후 점진 이관, 부족한 로그는 기본 파라미터와 별도 표시. 목표 기억 유지율 90%는 초기 실험 후보이지 확정치 아님. 목표치 증가와 복습 비용 균형, 예정 시간/시간대/오프라인 테스트, 현행 기준 대비 예측 오차와 부하 평가, 롤백 가능성 확보.
평가: 7/30일 지연 무힌트 회상률(분모/표본수 표시), 신규 획득 수, 복습 시간/카드 수, 누락·중단, 모델 예측 calibration/Brier score(충분한 실제 로그). 연상 자료는 의미 회상 전 힌트 금지, 필요할 때만 제공. TOEIC 점수는 별도 평가 필요.
