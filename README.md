# 틈에 있는 물가 (Waterside in Between)

한강 남쪽 산책로를 걷는 three.js 웹 메타버스. 강다은, 〈단열시공 2.0〉.

## 실행

```bash
npm install
npm run dev
```

터미널에 뜨는 주소(보통 http://localhost:5173)를 브라우저에서 열어요. 같은 와이파이의 폰에서는 `Network:` 주소로 열면 돼요.

배포용 빌드는 `npm run build`이고, 결과는 `dist/`에 생겨요. `main` 브랜치에 올리면 GitHub Pages에 자동으로 배포돼요.

## 폴더

| 위치 | 내용 |
|---|---|
| `index.html` | 화면 틀 (캔버스, 버튼), three.js 불러오기 |
| `src/style.css` | 화면 버튼 · 말풍선 스타일 |
| `src/game/` | 게임 코드. 파일 이름 순서대로 이어 붙여서 실행돼요 |
| `public/assets/character.glb` | 캐릭터 모델 |
| `docs/튜닝가이드.md` | 값마다 무엇을 바꾸는지 (모양 · 색 · 위치) |

## src/game 파일

| 파일 | 내용 |
|---|---|
| `00-basics.js` | 공통 함수, 맵 배치 (다리 · 나들목 위치, 길 폭, 물가선, 공원 넓이), 품질 설정 |
| `01-avatar.js` | 캐릭터 몸 · 머리 · 머리카락 · 헤드셋 · 외곽선 |
| `02-renderer.js` | 렌더러, 화면 후처리 (블룸, 비네팅, 노이즈) |
| `03-sky.js` | 해 위치, 시간대별 하늘 · 물 · 안개 색 |
| `04-materials.js` | 재질, 가로등 빛 셰이더, 묶음 그리기 |
| `05-ground-water.js` | 땅 · 둑 · 길 · 물 · 물가 |
| `06-vegetation.js` | 나무 · 덤불 · 풀 |
| `07-city-lamps.js` | 둑 위 도로, 가로등, 도시 건물, 구름 |
| `08-bridges.js` | 다리, 다리 조명, 전철, 분수 |
| `09-gangseo.js` | 강서 (편의점 공터, 평상, 운동기구, 암벽장) |
| `10-nadeul.js` | 나들목 통로 · 쉼터 · 전망데크 |
| `11-spawn.js` | 끝 나들목, 스폰 광장, 따릉이 |
| `12-parks.js` | 여의도 · 반포 한강공원, 편의점 |
| `13-avatars-npc.js` | 캐릭터 만들기 · 애니메이션, NPC 색 |
| `14-world-player.js` | 월드 조립, NPC 배치, 플레이어 이동 · 앉기 · 따릉이 |
| `15-camera.js` | 카메라 |
| `16-input.js` | 키보드 · 마우스 · 터치 |
| `17-audio.js` | 소리 |
| `18-time.js` | 시간대에 따른 빛 · 색 변화 |
| `19-loop.js` | 매 프레임 실행 |
| `20-boot.js` | 시작 (모델 불러오기 → 월드 만들기) |

파일끼리는 import 없이 변수와 함수를 그대로 같이 써요(원래 한 파일이던 코드라서). 새 파일을 만들 때는 번호로 순서를 정해요.
