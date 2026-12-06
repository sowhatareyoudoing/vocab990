# WOR12D DESIGN-04 · 중앙 사령부 Hero.2

CODEX-01 배정 001의 독립 아트 후보. 원본은 PR #27의 `e328124ab61e7ede52cd98201f8f0c403c7bf639`이다. 동일 카메라에서 후면 방열 설비, 출입구의 깊이, 관제층과 옥상 통신 설비를 비교할 수 있다. 최종 아트·출시 판정은 00과 02의 독립 검토에 맡긴다. [총괄 승인](https://github.com/sowhatareyoudoing/vocab990/issues/9#issuecomment-7453582549) · [Hero.1 기록](https://github.com/sowhatareyoudoing/vocab990/pull/27#issuecomment-7452939343)

[브라우저 전면·후면·저시점 비교](evidence/browser-comparison.jpg) · [모바일 비교](evidence/mobile-comparison.jpg) · [Cycles 비교](evidence/cycles-comparison.jpg)

## 모델과 배치

- [사령부 GLB](assets/command.glb)는 1,632개 삼각형, 7개 재질 배치, 95,284바이트다. 좌우 하중 지지대 사이에 세라믹 패널을 나누고 앞쪽에는 네 단의 계단, 착지면, 깊이 들어간 양개문을 두었다. 후면의 열교환기와 정비문은 별도 구역이며 상부 덕트가 방열 설비로 이어진다. 관제창은 기둥·턱 안쪽에 있고, 지붕의 수평 안테나와 세로 통신 마스트가 서로 다른 높이를 만든다.
- 06 계약은 `command`, 2×2칸, 칸당 4m, 경계 `[-4,0,-4]…[4,9.25,4]`다. 미터 단위 우수 좌표계의 바닥 중앙이 원점이고 +Y가 위, +Z가 정면이다. 정수 최소 X/Z 앵커에서 중심까지 (4,0,4)m를 더한다. 양의 Y축 주위 0°, 90°, 180°, 270° 회전을 검증했다. [06 배치 기록](https://github.com/sowhatareyoudoing/vocab990/pull/19#issuecomment-7452903614)
- [지형 GLB](assets/terrain.glb)는 3,862개 삼각형, 3개 재질 배치, 211,868바이트다. 서쪽 분화구 일부와 북동쪽 능선을 비대칭으로 배치했다. 주변부 높이는 0.25m 단위로 낮아진다. 중앙 16×16m 전체에서 표면 높이 y=0을 유지한다. 390×844 리뷰에서는 두 모델을 같은 합법 배치 위치인 (0,0,+4)m에 둔다. 지형과 이 배치는 미술 검토용이다.
- 게임 GLB에는 조명, 카메라, 텍스처가 없다. 금속은 높은 metallic과 낮은 roughness, 세라믹은 따뜻한 회백색과 높은 roughness를 쓴다. 관제창은 불투명하고 발광은 시안·앰버 표식에 한정했다. 원본 절차형 형상과 색을 사용했다. 외부 구입 에셋은 없다.
- [Blender 리뷰 장면](evidence/cycles/command-review.blend)은 같은 Hero.2 지형 위에서 A/B 건물을 전환한다. Cycles 전용 면광원, 미세 거칠기와 모서리 셰이딩을 쓴다. Blender GLB는 이 셰이더를 입히기 전에 각각 내보냈다. [사령부 재내보내기](evidence/cycles/command-blender.glb) · [지형 재내보내기](evidence/cycles/terrain-blender.glb)

## 화면 판독

| Chromium 화면 | Hero.2 사령부 픽셀 | 점유율 | 마스크 폭 × 높이 |
| --- | ---: | ---: | ---: |
| 전면 사선 900×720 | 183,853 | 28.37% | 506×607 |
| 후면 사선 900×720 | 195,316 | 30.14% | 527×612 |
| 저시점 900×720 | 205,536 | 31.72% | 556×602 |
| 모바일 390×420 | 63,050 | 38.49% | 293×355 |
| 전체 지형 390×844 | 10,163 | 3.09% | 110×140 |

후면 비교에서 Hero.1의 연속 벽이 있던 자리에 방열핀의 사이 공간, 난간과 정비문을 읽을 수 있다. 낮은 시점에서는 문짝의 앰버 창과 캐노피 사이 거리가 보인다. 전면 사선에서는 캐노피 그림자가 문의 상부를 가린다. 390×844에서 전체 지형과 건물은 화면 안에 들어오지만, 개별 후면 설비를 판독하기에는 건물이 작다. [원본 PNG와 마스크](evidence/browser/)

전용 구도를 양 버전에 적용하면 세로 화면의 사령부는 Hero.1 10,545픽셀, Hero.2 10,163픽셀이다. 원래 Hero.1 배치·직교 카메라를 재현한 마스크는 6,181픽셀이다. 1.64배의 증가는 카메라와 배치를 포함한 결과다. 이 수치는 구도와 가시성을 측정한다. [객체별 픽셀·경계·카메라 행렬](evidence/verification.json)

전면·후면에 두 가지 대조 렌더를 더했다. Hero.2에 Hero.1 재질을 입힌 이미지는 같은 조명에서 형상 차이를 보여준다. 완성 재질의 Hero.2를 기존 조명으로 비춘 이미지는 조명 차이를 보여준다. [전면 기존 재질](evidence/browser/hero2-front-hero1-pbr.png) · [전면 기존 조명](evidence/browser/hero2-front-hero1-light.png) · [후면 기존 재질](evidence/browser/hero2-rear-hero1-pbr.png) · [후면 기존 조명](evidence/browser/hero2-rear-hero1-light.png)

## 검증

- 이전 파이프라인을 그대로 실행해 원래 Chromium 검증 66건, 9개 시점, 두 GLB의 기존 해시를 재현했다. Hero.2 소스는 각 쿼드가 네 개의 직교 변을 갖는지 확인한 뒤 원래 Solid Union 복셀별 외부 면 오라클을 사용한다. 사령부 5,778면, 지형 20,572면의 방향, 소유 재질, 중복·내부·누락을 검사한다.
- 생성 JSON을 두 번 비교하고 두 번 내보낸 GLB 바이트와 커밋된 GLB를 비교한다. GLBLoader 재로딩 후 모든 삼각형의 위치·와인딩·노멀·재질/PBR 값을 확인한다. Blender 재내보내기도 좌표를 월드 공간으로 변환해 직접 GLB와 대조한다. 네 Hero.2 GLB 모두 Khronos 오류·경고·정보·힌트 0건. [Blender 내보내기 검사](evidence/blender-exports.json) · [파일별 SHA-256](SHA256SUMS)
- 배치 앵커 (2,3)에서 네 회전 모두 중심 하향 ray 명중·외부 ray 불명중, 입구 수평 ray의 문까지 거리 6m를 확인한다. 지형의 1,024개 보드 열을 소스에서 전수 검사하고 각 열의 중앙에 GLB ray를 쏜다.
- A/B 쌍은 같은 카메라 행렬, 조명, 해상도를 쓴다. 모든 정점이 절두체 안에 들어오고, 건축물 전용 마스크의 면적·여백·중심점이 기준을 만족해야 한다. 지면·지형은 검정으로 렌더해 깊이 가림을 유지한다. 건물을 숨기면 모든 시점에서 흰 픽셀이 0이고 검사는 거부해야 한다. 실제 음영 이미지도 건물을 숨긴 결과와 대조하고, 마스크 안 픽셀의 60% 초과가 달라야 통과한다.
- Cycles CPU는 동일한 전면·후면 카메라로 두 모델을 840×720에 렌더한다. 각 건물의 정점을 투영해 프레임 여백을 확인한다. [Cycles 카메라와 경계](evidence/cycles/cycles.json)
- 검은 이음새의 원인은 미확정이다. 표면 검증만으로 그림자, 셰이더 또는 기존 Blender 장면에 의한 이음새를 판정할 수 없다. T 접합과 물리용 매니폴드는 인증 범위 밖이다. 실제 iPhone·지속 프레임률·발열 시험은 **NOT RUN**이다.

## 재현과 복구

브랜치 `feature/wor12d-design-04-hero2`를 받고 저장소 루트에서 실행한다. CI는 Node 22.16.0과 기존 잠금 의존성을 쓴다. 로컬 검증 환경은 Linux x86-64, Node 24.22.3, 잠금 Playwright 1.51.1의 Chromium 134.0.6998.35, Blender 4.3.2다.

```bash
cd wor12d/design/design04
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install playwright install --with-deps chromium
bash hero2/verify.sh
```

`out/`은 이 체크아웃의 생성물 폴더다. Blender 재현 시 새 목적지를 지정한다. 다음 명령은 위와 같은 design04 폴더에서 실행한다. 기존 폴더가 있으면 렌더 스크립트가 중단된다.

```bash
blender -b -noaudio -t 2 --python-exit-code 1 -P hero2/cycles.py -- out/hero2/cycles-replay
node hero2/check-blender.mjs out/hero2/cycles-replay
```

최초 Cycles 실행은 Linux 빌드의 OpenImageDenoise 미지원으로 실패했다. 디노이징을 끄고 CPU 샘플 수를 높였다. 중간 렌더에서 받침대가 하단에 너무 가까워 렌즈를 48mm에서 40mm로 바꾸고 여백 검사를 추가했다. 지형의 보이지 않는 밑면을 평면화해 같은 상면을 더 적은 삼각형으로 보존했다. 최종 PNG와 .blend는 별도의 새 출력 경로에서 만들었다. 사용자의 기존 로컬 마스터와 미커밋 작업은 이 체크아웃에 포함되지 않았다.

복구 시 이 문서, Draft PR의 CONTINUITY-01 댓글에 기록된 전체 SHA·CI·산출물, `SHA256SUMS` 순으로 확인한다. 작업 트리 차이는 `git diff --name-status e328124ab61e7ede52cd98201f8f0c403c7bf639 HEAD`로 얻는다. 최종 미술 판단은 전체 해상도 원본에서 한다.
