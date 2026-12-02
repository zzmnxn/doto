# 노션 DB 설정 (이 설정 전용으로 생성됨: sample.config.json)

Claude(노션 커넥터 연결 상태)에 아래를 그대로 붙여 넣으세요. 두 DB는 **같은 부모 페이지** 아래 만들고, 이름과 속성명은 한 글자도 바꾸지 마세요.

## 1. 「주차별 계획」 DB
속성:
- 주제 TITLE, 주차 NUMBER, 월 SELECT('3월', '4월'), 상태 SELECT('예정','진행 중','완료','보류'), 태그 MULTI_SELECT('점검', '알고리즘', '프로젝트', 'STAR', '서류', '마감', '지원', '면접', '회고'), 기간 DATE
- 남길 것·링크·메모·완료·일일 기록·회고 RICH_TEXT
- 트랙별 열: `ADD COLUMN "알고리즘" RICH_TEXT; ADD COLUMN "백엔드" RICH_TEXT; ADD COLUMN "서류·지원" RICH_TEXT; ADD COLUMN "면접" RICH_TEXT`

## 2. 「할 일」 DB
- 할 일 TITLE, 트랙 SELECT('알고리즘', '백엔드·프로젝트', '서류·지원', '면접'), 주차 NUMBER, 구분 SELECT('주간','데일리'), 순서 NUMBER, 완료 CHECKBOX, 세모 CHECKBOX, 날짜 DATE
- 주차 페이지: 「주차별 계획」과 **양방향 relation** (맞은편 이름 '할 일 목록')
- 상위 할 일: 자기 자신 relation (양방향, 맞은편 '하위 할 일')
- 원본 할 일: 자기 자신 relation (단방향)

## 3. 데이터 채우기
1. `dist/seed-weeks.json` 의 각 항목을 「주차별 계획」 행으로 만든다 (properties 그대로).
2. 만들어진 행의 URL을 주차 번호별로 조회한다.
3. `dist/seed-tasks.json` 의 각 항목을 「할 일」 행으로 만든다: 할일→제목, 트랙/주차/구분/순서는 같은 이름 속성, 완료=__NO__, 주차 페이지=2번의 해당 주차 URL.

## 4. 뷰 URL 확인 → config에 기록
각 DB에 모든 행을 보여 주는 테이블 뷰가 있어야 합니다(필터 없음). 두 DB를 fetch해 `view://...` 주소와 「할 일」 data source ID를 알려 달라고 한 뒤 config의 notion 항목에 넣고 다시 빌드하세요:
```json
"notion": { "taskDataSourceId": "…", "taskViewUrl": "view://…", "weekViewUrl": "view://…" }
```
