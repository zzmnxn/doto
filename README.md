<p align="center">
  <img src="assets/logo-512.png" alt="doto." width="200">
</p>

<h1 align="center">doto.</h1>

<p align="center"><b>Todo를 더 깔끔하게.</b><br>
주차별 계획 · 데일리 · 체크리스트를 한 화면에서, Claude와 Notion으로 굴러가는 플래너.</p>

<p align="center">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-black">
  <img alt="runs on" src="https://img.shields.io/badge/runs%20on-Claude%20Artifact-black">
  <img alt="storage" src="https://img.shields.io/badge/storage-Notion%20(optional)-black">
  <img alt="node" src="https://img.shields.io/badge/node-%E2%89%A518-black">
</p>

[설치 없이 샘플 열기](examples/sample/doto.standalone.html) · 브라우저에서 보려면 파일을 내려받아 열어 주세요.

![주차별 화면](docs/img/week.png)

---

## 한눈에 보기

doto.는 **HTML 파일 하나**로 된 플래너입니다. 서버도, 가입도 없습니다.

1. 내 계획을 적은 설정 파일을 만들고
2. 한 줄 명령으로 HTML을 빌드하고
3. **Claude 아티팩트**로 게시하면
4. **Claude의 Notion 커넥터**를 통해 체크·추가한 내용이 내 Notion DB에 저장됩니다.

Notion 없이 브라우저에서 바로 열어 써도 됩니다(이 브라우저에만 저장).

```mermaid
flowchart LR
    A["내 계획<br/>config/my.config.json"] -->|"node scripts/build.mjs"| B["doto.html<br/>(파일 하나)"]
    B -->|"Claude 아티팩트로 게시"| C["Claude 앱<br/>doto. 페이지"]
    C <-->|"Notion 커넥터"| D[("Notion DB<br/>주차별 계획 · 할 일")]
    B -.->|"노션 없이 열기"| E["브라우저<br/>(로컬 저장)"]
```

## 주요 기능

| | 기능 | 설명 |
|---|---|---|
| 🗓 | **주차 · 월 · 트랙 · 산출물 보기** | 같은 할 일을 네 가지 관점으로 봅니다. 마일스톤 개요 화면 포함 |
| ☑️ | **체크 3단계** | 빈칸 → ✓ 완료 → 밑줄(일부만 완료) → 빈칸 |
| 🔗 | **위클리 ↔ 데일리 양방향 연결** | 데일리에서 추가하면 위클리에도 생기고, 완료·이름 수정·삭제가 서로 반영 |
| 🖱 | **드래그로 정리** | 할 일을 다른 요일로 이동, 하위 할 일로 중첩, 여러 개 선택 후 한꺼번에 이동 |
| 🌲 | **상위 할 일 접기** | 하위 항목을 접고 펼치기 |
| 🌱 | **습관 트래커** | 월별의 연간 달력에서 여러 습관을 함께 보고 날짜를 눌러 체크 |
| ☁️ | **Notion 저장** | Claude의 Notion 커넥터로 DB에 읽고 쓰기 (선택) |
| 📱 | **모바일 · 다크 모드** | 폰 화면과 다크 모드 지원 |

| 월별 | 트랙별 | 산출물 |
|---|---|---|
| ![월별](docs/img/month.png) | ![트랙별](docs/img/track.png) | ![산출물](docs/img/outputs.png) |

### 위클리와 데일리는 이렇게 이어져요

```mermaid
flowchart TB
    W["위클리 할 일<br/>'이력서 목차 정하기'"]
    D1["데일리 12/2<br/>복사본"]
    D2["데일리 12/4<br/>복사본"]
    W -->|"요일로 끌어 놓기"| D1
    W -->|"요일로 끌어 놓기"| D2
    D1 -->|"체크 · 수정 · 삭제"| W
    D2 -->|"체크 · 수정 · 삭제"| W
    N["데일리에서 새로 추가"] -->|"위클리에도 자동 생성"| W
```

---

## 습관 트래커 (잔디)

할 일과 별개로 **매일 하는 습관**을 기록합니다. 주차별 날짜 칸에서 바로 체크하거나, 월별 → **전체 월**의 연간 습관 달력에서 여러 습관을 하나의 달력으로 볼 수 있어요.

- 날짜 칸을 누르면 그날 습관을 체크할 수 있습니다. 한 날짜에 여러 습관을 했다면 색띠가 함께 보입니다.
- 범례에서 습관을 선택해 달력 표시를 조절하고, 색 네모를 눌러 파스텔 색이나 직접 고른 색으로 바꿀 수 있습니다. 색은 이 브라우저에 저장됩니다.
- 저장: Notion 습관 DB를 설정하면 Notion에, 아니면 이 브라우저에만 저장됩니다.

습관은 `config/my.config.json` 에 적습니다. 색을 빼면 파스텔 팔레트에서 순서대로 자동 배정돼요.

```json
"habits": [
  { "key": "workout", "name": "운동" },
  { "key": "algo",    "name": "알고리즘 1문제", "color": "#B5D8F5", "track": "algo" },
  { "key": "read",    "name": "독서" }
]
```

- `key`: 영문·숫자·`_`·`-` (한 번 정하면 바꾸지 마세요). `name`: 화면에 보이는 이름, `color`: `#RRGGBB` (선택).
- `track` (선택): 할 일 트랙의 키를 적으면 **그 트랙의 데일리 할 일을 하루에 하나라도 완료(✓)한 날 습관이 자동으로 체크**됩니다. 자동으로 체크된 칸은 아래에 진한 선이 있고, 따로 저장하지 않고 화면에서 계산해요(할 일 체크를 풀면 사라짐). 날짜가 없는 주간 할 일은 세지 않으니, 할 일을 요일 칸에 복사해 두세요. 칸을 직접 눌러 체크하는 것도 그대로 됩니다.
- `habits` 를 지우면 연간 습관 보기와 날짜별 습관 표시가 사라집니다. 샘플 설정에는 둘러보기용 기록이 미리 채워져 있어요(`habitDemo`) — 내 설정에서는 쓰지 마세요.
- Notion에 저장하려면 4단계에서 **「습관 기록」 DB**(습관·날짜·완료)가 하나 더 만들어지고, 그 주소를 `notion.habitDataSourceId` · `notion.habitViewUrl` 에 넣습니다. 설정 프롬프트(`dist/notion-setup-prompt.md`)에 이미 들어 있어요. 습관 이름을 바꾸면 Notion의 기록과 연결이 끊기니 주의하세요.

### 계획과 습관 보기

| 화면 | 구성 |
|---|---|
| **주차별** | 주간 메모 아래에서 트랙별 할 일을 읽고 7일 달력으로 끌어 배치합니다. 긴 목록은 옆 열로 이어집니다. 범례에서 습관 색을 확인하고 날짜별 배지를 눌러 체크합니다. |
| **월별 · 한 달** | 월을 선택한 뒤 주차 계획에서 할 일을 입력·수정하거나 트랙 진행, 습관 체크로 전환합니다. |
| **월별 · 전체 월** | 월 목표 아래 주차별 트랙·습관·전체 진행을 한 시간표에서 비교합니다. 월 제목은 월 계획을, 주차 칸은 데일리를 엽니다. 마감·일정 목록과 연간 습관 기록도 확인할 수 있습니다. |

**전체 월 → 계획 흐름**에서 마감과 트랙별 진행을 주차 단위로 비교합니다. 월 제목을 누르면 월 계획이, 주차 칸을 누르면 그 주의 데일리가 열립니다.

![전체 기간의 계획 시간표](docs/img/habit-in-matrix.png)

**전체 월 → 연간 기록**에서는 범례의 체크박스로 보고 싶은 습관을 고릅니다. 같은 날 여러 습관을 기록하면 날짜 한 칸에 여러 색띠가 보입니다.

![연간 습관 기록과 색상 범례](docs/img/habit-year.png)

### 자료 · 하루 루틴

샘플의 **자료** 탭에는 평일 저녁 두 시간 루틴이 있습니다. 오늘 계획, 코딩 테스트, 휴식, 집중 작업, 회고 순서로 시간을 배분한 예시입니다. 아래에는 알고리즘·프로젝트 학습 방식과 금요일 점검 목록이 이어집니다.

![자료 탭의 하루 루틴 시간표](docs/img/routine.png)

### 할 일과 습관 연결하기

"기술 블로그 글 쓰기" 같은 할 일을 완료하면 같은 이름의 **습관도 자동으로 체크**되게 연결할 수 있어요. 습관에 연결할 **트랙**을 하나 정해 두면 됩니다.

```json
"tracks": { "algo": { "name": "알고리즘", "column": "알고리즘" } },
"habits": [ { "key": "algo", "name": "알고리즘 1문제", "track": "algo" } ]
```

```mermaid
flowchart LR
    T["할 일<br/>트랙: 알고리즘<br/>데일리 · 3/15"] -->|"✓ 완료"| H["습관 '알고리즘 1문제'<br/>3/15 자동 체크"]
    T2["할 일 체크 해제"] -->|"취소"| H2["습관 칸도 비워짐"]
```

![할 일을 완료하면 습관이 자동으로 채워진 주차별 화면](docs/img/habit-link-week.png)

날짜 칸에서 색 테두리는 미완료, 채워진 색과 ✓는 완료를 뜻합니다. 트랙의 할 일 완료로 자동 체크된 배지에는 아래쪽에 진한 선이 생깁니다.

- **세는 기준**: 그 트랙의 **데일리** 할 일이 그 날 하나라도 완료(✓)되면 체크돼요. 밑줄(일부 완료)은 세지 않아요. 날짜가 없는 주간 할 일은 세지 않으니, 할 일을 요일 칸에 복사해서 체크하세요.
- **저장 안 함**: 자동 체크는 습관 DB에 따로 쓰지 않고 화면에서 계산해요. 할 일 체크를 풀면 습관도 같이 비워집니다.
- **직접 체크는 그대로**: 자동으로 채워진 칸 아래에는 진한 선이 있어요. 연결하지 않은 날은 칸을 눌러 직접 체크하면 돼요. 자동으로 채워진 칸은 눌러서 끌 수 없고, 할 일 체크를 풀어야 해요.
- 연결하지 않으려면 `track` 을 빼면 됩니다(습관은 직접 체크만).

## 시작하기 — Claude 앱으로 (가장 쉬운 방법)

코드를 직접 만질 필요가 없어요. **Claude 앱(Code 탭)** 에서 이 저장소 폴더를 열고, 아래 문장을 Claude에게 붙여 넣으면 됩니다.

### 1. 클론 받아서 Claude 앱에서 열기

```bash
git clone <이 저장소 주소> doto
```

Claude 앱 → **Code** 탭 → 방금 받은 `doto` 폴더를 작업 폴더로 선택합니다.

> **준비물**: Claude 앱, Node.js 18 이상(`node -v` 로 확인. 없으면 [nodejs.org](https://nodejs.org)). Notion까지 쓰려면 Claude에 **Notion 커넥터**를 연결해 두세요.

### 2. 내 계획 만들기 — Claude에게 시키기

````text
이 폴더는 doto.(주차별 플래너)야. config/sample.config.json 을 참고해서
config/my.config.json 을 만들어 줘.

내 계획:
- 제목: (예: 취업 준비 플랜)
- 기간: (예: 2027-03-01 ~ 2027-04-25)
- 분야(트랙): (예: 알고리즘, 백엔드·프로젝트, 서류·지원)
- 주차별로 할 일: (예: 1주차 — 백준 골드 5문제를 푼다. 이력서 초안을 쓴다.)

할 일 문장은 '…다.' '…함.' '…음.' 으로 끝내 줘.
다 만들면 node scripts/build.mjs config/my.config.json 으로 빌드해서 오류가 없는지 확인해 줘.
````

머릿속 계획이 정리돼 있지 않아도 괜찮아요. "대략 이런 계획인데 형식에 맞게 짜 줘"라고 해도 됩니다.

### 3. 화면 확인하기

```bash
open dist/doto.standalone.html     # macOS. 다른 OS는 파일을 더블클릭
```

여기까지만 해도 사용할 수 있어요(이 브라우저에만 저장). Notion 저장이 필요 없다면 끝입니다.

### 4. Notion 연결하기 (선택) — Claude에게 시키기

Notion 커넥터가 연결된 Claude 앱에서 이렇게 말하세요.

````text
dist/notion-setup-prompt.md 를 읽고, Notion 커넥터로 그대로 설정해 줘.
1) 「주차별 계획」「할 일」 DB(그리고 설정에 habits 가 있으면 「습관 기록」 DB)를 만들고 dist/seed-weeks.json, dist/seed-tasks.json 으로 내용을 채워 줘.
2) 끝나면 DB 주소(collection://…)와 보기 주소(view://…)를 config/my.config.json 의 notion 항목에 넣고(습관 DB는 habitDataSourceId, habitViewUrl) 다시 빌드해 줘.
3) 마지막에 만들어진 DB 개수와 할 일 개수를 알려 줘.
````

### 5. Claude 아티팩트로 게시하기

````text
dist/doto.html 을 Claude 아티팩트로 게시해 줘.
Notion 도구 4개(notion-query-data-sources, notion-update-page, notion-create-pages, notion-delete-pages)를
쓰는 mcp 권한을 켜 줘.
````

게시된 페이지 위쪽에 **"N주 · 할 일 N개"** 같은 동기화 문구가 보이면 연결된 거예요. 할 일을 하나 추가해 보고 Notion DB에 행이 생기는지 확인해 보세요.

```mermaid
sequenceDiagram
    actor U as 나
    participant C as Claude 앱
    participant F as 이 폴더 (doto)
    participant N as Notion
    U->>C: "내 계획으로 config 만들어 줘"
    C->>F: config/my.config.json 작성 · 빌드
    U->>C: "Notion 설정해 줘"
    C->>N: DB 2개 생성 + 시드 데이터 입력 (커넥터)
    C->>F: DB 주소를 config에 기록 · 재빌드
    U->>C: "아티팩트로 게시해 줘"
    C-->>U: doto. 페이지 링크
    U->>N: (페이지에서 체크·추가) 변경이 Notion에 저장
```

> **공유할 때 주의**: 아티팩트를 "링크가 있는 누구나" 공유하면 HTML 안의 계획(설정 내용)이 보입니다. Notion 데이터 자체는 노출되지 않지만, 개인 정보나 회사 비밀은 설정에 넣지 마세요.

---

## 내 입맛대로 커스텀하기

클론 받은 뒤에는 코드까지 내 것이에요. 설정 파일만 고쳐도 되고, 화면 자체를 바꿔도 됩니다. 어느 쪽이든 고친 뒤 `node scripts/build.mjs config/my.config.json` 으로 다시 빌드하면 반영돼요(Claude에게 시키면 빌드까지 해 줍니다).

```mermaid
flowchart LR
    subgraph L1["1단계 · 설정 파일만"]
        A["제목 · 트랙 · 기간<br/>D-day · 일정 · 개요 · 자료"]
    end
    subgraph L2["2단계 · 화면 틀"]
        B["src/doto.template.html<br/>색상 · 문구 · 동작"]
    end
    A -->|"더 바꾸고 싶다면"| B
```

### 1단계. 설정 파일만 고치기 (코드 몰라도 됨)

| 바꾸고 싶은 것 | `config/my.config.json` 의 항목 |
|---|---|
| 제목, 위·아래 한 줄, 하단 문구 | `title`, `eyebrow`, `subtitle`, `footerLeft`, `footerRight` |
| 분야(트랙) 추가·삭제·이름·순서 | `tracks` (순서가 곧 표시 순서) |
| 전체 기간, 상단 D-day, 마감일 | `start`, `end`, `deadline` |
| 월별 목표 | `months` |
| 일정·마감 표시(● 마감, ○ 일정) | `events` |
| 개요 탭: 마일스톤, 확정/미확정, 운영 원칙 | `overview` (지우면 탭이 사라져요) |
| 자료 탭: 학습 방식, 표, 링크 모음 | `notes` (지우면 탭이 사라져요) |
| 주차별 주제·태그·산출물·링크 | `weeks` |
| 습관 트래커의 습관과 색 | `habits` (지우면 습관 보기가 사라져요) |
| 저장 위치 (Notion / 이 브라우저) | `notion` (비우면 브라우저에만 저장) |

항목 형식은 [docs/CONFIG.md](docs/CONFIG.md) 에 있어요. 취업 준비가 아니어도 됩니다. 트랙 이름과 주차 내용만 바꾸면 자격증, 어학, 운동, 프로젝트 같은 다른 계획에도 그대로 쓸 수 있어요.

### 2단계. 화면 틀 고치기

`src/doto.template.html` 하나가 화면과 동작 전부예요. 예를 들어:

- **색상·모서리**: 파일 위쪽 `:root` 의 `--bg`, `--fg`, `--line`, `--r` 같은 값을 바꾸면 라이트·다크 테마가 바뀝니다.
- **문구·탭 이름**: 파일 안의 한국어 문구를 바꾸면 돼요.
- **동작**: 체크 단계, 드래그 규칙 같은 동작도 이 파일에 있어요.

코드를 직접 보기 어렵다면 Claude 앱에서 이렇게 시키세요.

````text
src/doto.template.html 의 색상을 파란색 계열 포인트로 바꾸고,
config/my.config.json 에 '운동' 트랙을 추가해 줘.
바꾼 뒤 빌드해서 dist/doto.standalone.html 로 확인할 수 있게 해 줘.
````

> **Notion을 쓰는 경우**: 트랙 이름이나 속성 이름을 바꾸면 Notion DB의 열 이름도 같이 맞춰야 해요(`tracks` 의 `column`). 바꾼 뒤 `dist/notion-setup-prompt.md` 를 다시 만들어 Claude에게 DB를 맞춰 달라고 하면 됩니다.

> **Notion 쿼리 한도에 막힐 때**: `scripts/notion.mjs` 로 Notion API에서 직접 내려받고 일괄 수정할 수 있어요. 토큰은 환경변수로만 넣습니다.
> ```bash
> export NOTION_TOKEN=secret_...   # 내부 통합 토큰, 두 DB 페이지에 연결해 둘 것
> node scripts/notion.mjs export config/my.config.json            # 할 일·주차 DB를 JSON으로 저장
> node scripts/notion.mjs apply config/my.config.json plan.json   # 미리보기(dry-run), --yes 를 붙여야 실제로 씀
> ```
> `plan.json` 은 `[{ "id": "페이지ID", "set": { "트랙": "프로젝트" } }]` 형식이고, 주차 DB는 `--ds week` 와 `notion.weekDataSourceId` 가 필요해요.

## 직접 하고 싶다면 (터미널)

```bash
cp config/sample.config.json config/my.config.json   # 편집기로 내 계획으로 수정
node scripts/build.mjs config/my.config.json          # dist/ 생성
open dist/doto.standalone.html
```

설정 항목은 [docs/CONFIG.md](docs/CONFIG.md) 에 있습니다. 설정에 오류가 있으면 빌드가 어디가 문제인지 알려 주고 멈춥니다.

샘플만 먼저 보고 싶다면 설치 없이 `examples/sample/doto.standalone.html` 을 더블클릭하세요.

## 용어

| 말 | 뜻 |
|---|---|
| 위클리 | 한 주 단위 계획과 그 주의 할 일 목록 |
| 데일리 | 그 주의 요일별 칸. 끌어 놓으면 복사본이 생기고 원본과 연결됨 |
| 트랙 | 할 일을 나누는 분야(알고리즘, 프로젝트 등). 직접 정함 |
| 설정 파일 | 내 계획을 적는 JSON 파일(`config/my.config.json`) |
| 빌드 | 설정과 화면 틀을 합쳐 HTML 파일을 만드는 명령 한 줄 |

## 막힐 때

| 증상 | 확인 |
|---|---|
| `node: command not found` | Node.js 18 이상 설치 |
| 빌드가 오류 목록과 함께 멈춤 | 목록의 항목을 `config/my.config.json` 에서 수정. 흔한 원인은 트랙 이름 오타, 날짜 형식 |
| 할 일이 비어 있거나 적음 | 주차 문장이 `다.` `함.` `음.` 으로 끝나는지 |
| Notion에 반영 안 됨 | 아티팩트의 `mcp` 권한, Notion 속성·트랙 이름이 설정과 **정확히** 같은지 |
| 데일리가 위클리와 따로 놂 | DB에 `원본 할 일` 관계 속성이 있는지(설정 프롬프트가 만들어 줌) |

## 폴더 구조

```
src/doto.template.html      화면·동작 (개인 데이터 없음)
config/sample.config.json   예시 설정
scripts/build.mjs           설정 검증 → HTML 생성 → Notion 시드·설정 프롬프트 생성
examples/sample/            샘플로 미리 빌드한 결과
docs/                       설정 설명, 스크린샷
assets/                     로고
```

`config/my.config.json` 과 `dist/` 는 `.gitignore` 에 있어 올라가지 않습니다.

## 이름의 뜻

**doto.** 는 **to·do**를 뒤집은 이름이에요. 해야 할 일(*to do*)을 쌓아 두는 데서 끝내지 않고 **하나씩 해 나간다(do)** 는 뜻이고, 끝의 마침표는 할 일 하나를 끝낼 때 찍는 점입니다. 로고의 체크·달력·겹친 레이어는 완료 표시, 날짜별 계획, 주간↔데일리 연결을 나타내요.

## 알아둘 점

- 속성 이름과 트랙 이름은 설정과 Notion이 **정확히 같아야** 합니다. 이름을 바꾸면 DB도 같이 바꾸세요.
- 월 구간은 12개월 이내, 주차 번호는 오름차순(음수 = 준비 주간 D01…, 0 이상 = W00…).
- 화면 문구는 한국어입니다.

## 라이선스

MIT
