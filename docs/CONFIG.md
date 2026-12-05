# 설정 (config JSON)

| 키 | 설명 |
|---|---|
| `title` | 페이지 제목 (필수) |
| `eyebrow`, `subtitle` | 제목 위·아래 한 줄. `subtitle` 을 비우면 기간이 표시됩니다 |
| `start`, `end` | 계획 전체 기간 `YYYY-MM-DD` (필수) — 상단 D-day 계산에 쓰임 |
| `deadline` | `{ "label": "서류 마감 4/4", "date": "YYYY-MM-DD" }` 상단 두 번째 D-day. 생략 가능 |
| `footerLeft`, `footerRight` | 하단 문구 |
| `matrixNote` | 월별 전체 보기 아래 주석 |
| `tracks` | `{ "키": { "name": "표시 이름", "desc": "설명", "column": "「주차별 계획」 DB의 열 이름" } }` (필수, 순서 = 표시 순서) |
| `months` | `[{ "y": 2027, "m": 3, "title": "…", "goal": "…" }]` (필수, 12개월 이내) |
| `events` | `{ "YYYY-MM-DD": ["이름"] }` — 두 번째 값 `"!"` 이면 마감(검은 점) |
| `overview` | 개요 탭: `milestones` `[[날짜, 설명, 핵심여부]]`, `lists` `[{title, note, rows:[[배지,설명]], solid}]`, `rules` `[[키, 설명]]`. 생략하면 탭이 숨겨집니다 |
| `notes` | 자료 탭 카드: `{title, note, cards:[{title,text,links}], items:[], table:{head,rows,first}, text}`. 생략하면 탭이 숨겨집니다 |
| `habits` | `[{ "key": "workout", "name": "운동", "color": "#F5B5C8" }]` 습관 트래커. `key` 는 영문·숫자·`_`·`-`, `color` 는 `#RRGGBB`(생략하면 파스텔 팔레트 순서대로). `track`(선택)은 `tracks` 의 키로, 그 트랙의 데일리 할 일이 그 날 완료되면 습관이 자동 체크됩니다. 최대 12개. 생략하면 연간 습관 보기와 날짜별 습관 표시가 숨겨집니다 |
| `habitDemo` | `true` 이면 연간 습관 보기에 둘러보기용 기록을 미리 채웁니다(샘플 전용). 내 설정에서는 생략 |
| `notion` | `taskDataSourceId`, `taskViewUrl`, `weekDataSourceId`(선택, `scripts/notion.mjs` 용), `weekViewUrl`, (습관 저장 시) `habitDataSourceId`, `habitViewUrl`. 비우면 이 브라우저에만 저장 |
| `weeks` | 주차 목록 (필수) |

## weeks

```json
{ "w": 1, "m": 3, "s": "2027-03-08", "e": "2027-03-14", "t": "주제",
  "tags": ["알고리즘"],
  "sec": [["algo", "해시 5문제를 푼다. 오답은 다시 푼다."]],
  "out": ["남길 것 1"],
  "links": [["표시 이름", "https://…"]] }
```

- `w`: 음수 = 준비 주간(D01…), 0 이상 = W00…. 오름차순.
- `m`: `months` 에 있는 월.
- `sec`: `[트랙키, 본문]` 또는 `[트랙키, 라벨, 본문]`. 본문의 `…다.` `…함.` `…음.` 문장이 각각 할 일이 됩니다.
