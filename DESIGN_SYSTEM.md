# DESIGN_SYSTEM — 브랜드 및 UI

문서 기준: 2026-12-01 (KST) · 소스 V3.3.9 · 기준 커밋 [c78e5ab](https://github.com/sowhatareyoudoing/vocab990/commit/c78e5ab793cd662f53f86f695c99f23fd3e4c7fe)

## 색상
| 토큰 | 값 | 목적 |
|---|---|---|
| brand-black | #000000 | 브랜드, 온보딩, 주요 버튼 |
| brand-lime | #CCFF00 | 강조, 진행, 검은 배경 위 주요 CTA |
| learning-bg | #F5F5F7 | 학습 화면 밝은 바탕 |
| ink | #09090B | 일반 텍스트 |
| sub | #737782 | 보조 텍스트(대비 검수 필요) |
| line | #E9E9EE | 밝은 경계 |
| surface | #FFFFFF | 카드 |
| dark-panel | #08080A / #0D0D0F | 분석 카드 / 온보딩 패널 |

현재 CSS는 여러 버전의 덮어쓰기 구조. 최종 적용값을 우선 확인한다. 분석 카드는 어둡지만 페이지 전체는 밝음(전체 다크 테마는 목표). manifest #f5f6f1 및 녹색 icon.svg는 현재 브랜드와 불일치. 향후 아이콘/크롬/배경을 일관되게 정리하되 앱 동작에 영향 없는 변경으로 검증.

## UI 규격
현행: 시스템 폰트(-apple-system 등), 화면 최대 560px, 본문 여백 18px(온보딩 24px), safe-area inset, 카드 radius 24px / padding 19px, 버튼 최소 44px, 학습 CTA 53px, h1 30px, 학습 단어 clamp(28px,8vw,39px), 입력 16px. 브랜드명·버전·made by gongbuowl 유지.
목표: 여백 4/8/12/16/24/32px 체계 정리, 시각적 위계 명확화, 44×44 CSS px 터치 영역, WCAG 2.2 AA 대비(일반 텍스트 4.5:1, 큰 글자 3:1), 색상만으로 상태 표시 금지, 포커스 및 VoiceOver 검증. 작은 화면·큰 글자·가로 화면·키보드 활성 시 잘림 검사.

## 애니메이션
현행 V3.3.9: SVG 경로 빛 추적, 제한된 광원, 완성 로고 불투명도 전환(액체 채움 없음), 한글 타이핑 3초 이후, 전체 welcome 7초; 건너뛰기, elapsed-time 기반 rAF 및 generation 토큰, visibility 복귀 처리. 완료 체크 stroke 8.2, glow 12, 원/체크/제목/상세/푸터 순차 공개. reduced motion 및 예외 fallback 존재. 일부 오래된 CSS 주석/클래스는 과거 실험을 반영하며 활성 효과로 해석하지 않는다.
목표: 영화적 품질은 방향이며 검증 결과가 아님. 자연스러운 easing, 장면 겹침/잔상/클리핑 금지, 단순한 정적 fallback, 애니메이션 스킵 및 백그라운드 복귀, 학습 중 즉시 반응. Blender/영상은 별도 실험 브랜치; 저용량 인코딩/포스터/재생 실패 및 iOS autoplay 검증 후 채택, 음원·텍스처 권리 확인. 기존 SVG를 먼저 보존. 영상 구현은 아직 없음.
