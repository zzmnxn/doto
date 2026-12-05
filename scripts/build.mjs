#!/usr/bin/env node
// 사용법: node scripts/build.mjs [config.json] [출력폴더]
// config와 템플릿을 합쳐 dist/doto.html, 노션 시드 JSON, 노션 설정 프롬프트를 만든다.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cfgPath = resolve(process.argv[2] || join(root, "config/sample.config.json"));
const outDir = resolve(process.argv[3] || join(root, "dist"));
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));

/* ---------- 검증 ---------- */
const errs = [];
const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s));
for (const k of ["title", "start", "end", "tracks", "months", "weeks"]) if (!cfg[k]) errs.push(`config.${k} 가 없습니다`);
if (!errs.length) {
  if (!isDate(cfg.start) || !isDate(cfg.end)) errs.push("start/end 는 YYYY-MM-DD 여야 합니다");
  const tracks = Object.keys(cfg.tracks);
  if (!tracks.length) errs.push("tracks 가 비어 있습니다");
  const names = new Set(), cols = new Set();
  for (const [k, t] of Object.entries(cfg.tracks)) {
    if (!t.name) errs.push(`tracks.${k}.name 이 없습니다`);
    if (names.has(t.name)) errs.push(`트랙 이름 중복: ${t.name}`);
    const c = t.column || t.name;
    if (cols.has(c)) errs.push(`트랙 열 이름 중복: ${c}`);
    names.add(t.name); cols.add(c);
  }
  const habits = cfg.habits || [];
  if (!Array.isArray(habits)) errs.push("habits 는 배열이어야 합니다");
  else {
    if (habits.length > 12) errs.push("habits 는 12개 이하여야 합니다");
    const hk = new Set(), hn = new Set();
    habits.forEach((h, i) => {
      const id = `habits[${i}]`;
      if (!h.key || !/^[A-Za-z0-9_-]+$/.test(h.key)) errs.push(`${id}.key 는 영문·숫자·_·- 만 쓸 수 있습니다`);
      if (!h.name) errs.push(`${id}.name 이 없습니다`);
      if (hk.has(h.key)) errs.push(`${id}.key 중복: ${h.key}`);
      if (hn.has(h.name)) errs.push(`${id}.name 중복: ${h.name}`);
      if (h.track && !cfg.tracks[h.track]) errs.push(`${id}.track '${h.track}' 이 tracks 에 없습니다`);
      if (h.color && !/^#[0-9a-fA-F]{6}$/.test(h.color)) errs.push(`${id}.color 는 #RRGGBB 형식이어야 합니다`);
      hk.add(h.key); hn.add(h.name);
    });
  }
  const months = new Set(cfg.months.map((m) => m.m));
  if (months.size !== cfg.months.length) errs.push("months 의 m(월)이 중복됩니다 (12개월 이내 연속 구간만 지원)");
  const seen = new Set();
  cfg.weeks.forEach((w, i) => {
    const id = `weeks[${i}]`;
    if (!Number.isInteger(w.w)) errs.push(`${id}.w 는 정수여야 합니다 (음수=준비 주간 D01…, 0·양수=W00…)`);
    if (seen.has(w.w)) errs.push(`${id}.w 중복: ${w.w}`); seen.add(w.w);
    if (!isDate(w.s) || !isDate(w.e) || w.s > w.e) errs.push(`${id} 날짜가 잘못됐습니다`);
    if (!months.has(w.m)) errs.push(`${id}.m(${w.m}) 이 months 에 없습니다`);
    if (!w.t) errs.push(`${id}.t(주제)가 없습니다`);
    for (const q of w.sec || []) if (!cfg.tracks[q[0]]) errs.push(`${id}.sec 의 트랙 '${q[0]}' 이 tracks 에 없습니다`);
    if (i && cfg.weeks[i - 1].w >= w.w) errs.push(`${id}.w 는 앞 주보다 커야 합니다 (오름차순)`);
  });
}
if (errs.length) { console.error("설정 오류:\n- " + errs.join("\n- ")); process.exit(1); }

/* ---------- 산출물 ---------- */
mkdirSync(outDir, { recursive: true });
const srcDir = join(root, "src");
const tpl = readFileSync(join(srcDir, "doto.template.html"), "utf8")
  .replace(/^<!-- include:([\w.-]+) -->\n/gm, (_, file) => readFileSync(join(srcDir, file), "utf8"));
const safe = (o) => JSON.stringify(o).replace(/</g, "\\u003c").split(String.fromCharCode(0x2028)).join("\\u2028").split(String.fromCharCode(0x2029)).join("\\u2029");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
let html = tpl.replace("/*__CONFIG__*/{}", () => safe(cfg)).replace("{{TITLE}}", () => esc(cfg.title));
writeFileSync(join(outDir, "doto.html"), html);
// 노션 없이 브라우저에서 바로 열어 볼 때 쓰는 파일(문서 선언·인코딩 포함). 아티팩트에는 doto.html 을 쓴다.
writeFileSync(join(outDir, "doto.standalone.html"), `<!doctype html>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n` + html);

// 템플릿의 문장 분리 규칙과 같다: '다. 함. 음.' 뒤 공백에서 나눈다.
const split = (t) => String(t).split(/(?<=[다함음]\.)\s+/).map((s) => s.trim()).filter(Boolean);
const tn = (k) => cfg.tracks[k].name;
const weeksSeed = cfg.weeks.map((w) => {
  const p = {
    주제: w.t, 주차: w.w, 월: `${w.m}월`, 상태: "예정", 태그: JSON.stringify(w.tags || []),
    "date:기간:start": w.s, "date:기간:end": w.e, "date:기간:is_datetime": 0,
    "남길 것": (w.out || []).join("\n"),
    링크: (w.links || []).map(([n, u]) => `${n} | ${u}`).join("\n"),
  };
  for (const [k, t] of Object.entries(cfg.tracks)) {
    const parts = (w.sec || []).filter((q) => q[0] === k).map((q) => (q.length === 2 ? [tn(k), q[1]] : [q[1], q[2]]));
    p[t.column || t.name] = parts.map(([l, x]) => `[${l}] ${x}`).join("\n\n");
  }
  return { properties: p };
});
const tasksSeed = cfg.weeks.flatMap((w) => {
  let o = 0;
  return (w.sec || []).flatMap((q) => split(q[q.length - 1]).map((x) => ({ 할일: x, 트랙: tn(q[0]), 주차: w.w, 구분: "주간", 순서: ++o })));
});
writeFileSync(join(outDir, "seed-weeks.json"), JSON.stringify(weeksSeed, null, 1));
writeFileSync(join(outDir, "seed-tasks.json"), JSON.stringify(tasksSeed, null, 1));

const habits = cfg.habits || [];
const tags = [...new Set(cfg.weeks.flatMap((w) => w.tags || []))];
const trackCols = Object.values(cfg.tracks).map((t) => `ADD COLUMN "${t.column || t.name}" RICH_TEXT`).join("; ");
const prompt = `# 노션 DB 설정 (이 설정 전용으로 생성됨: ${basename(cfgPath)})

Claude(노션 커넥터 연결 상태)에 아래를 그대로 붙여 넣으세요. DB는 **같은 부모 페이지** 아래 만들고, 이름과 속성명은 한 글자도 바꾸지 마세요.

## 1. 「주차별 계획」 DB
속성:
- 주제 TITLE, 주차 NUMBER, 월 SELECT(${[...new Set(cfg.months.map((m) => `'${m.m}월'`))].join(", ")}), 상태 SELECT('예정','진행 중','완료','보류'), 태그 MULTI_SELECT(${tags.map((t) => `'${t}'`).join(", ")}), 기간 DATE
- 남길 것·링크·메모·완료·일일 기록·회고 RICH_TEXT
- 트랙별 열: \`${trackCols}\`

## 2. 「할 일」 DB
- 할 일 TITLE, 트랙 SELECT(${Object.values(cfg.tracks).map((t) => `'${t.name}'`).join(", ")}), 주차 NUMBER, 구분 SELECT('주간','데일리'), 순서 NUMBER, 완료 CHECKBOX, 세모 CHECKBOX, 날짜 DATE
- 주차 페이지: 「주차별 계획」과 **양방향 relation** (맞은편 이름 '할 일 목록')
- 상위 할 일: 자기 자신 relation (양방향, 맞은편 '하위 할 일')
- 원본 할 일: 자기 자신 relation (단방향)

${habits.length ? `## 2-2. 「습관 기록」 DB (습관 트래커)
- 습관 TITLE, 날짜 DATE, 완료 CHECKBOX — 이 세 속성만 있으면 됩니다. 행은 앱에서 칸을 누를 때 하나씩 생기므로 **시드 데이터는 없습니다.**
- 설정된 습관 이름(제목에 정확히 이 이름으로 저장됩니다): ${habits.map((h) => `'${h.name}'`).join(", ")}
- 「할 일」 「주차별 계획」과 **같은 부모 페이지** 아래 만드세요.

` : ""}## 3. 데이터 채우기
1. \`dist/seed-weeks.json\` 의 각 항목을 「주차별 계획」 행으로 만든다 (properties 그대로).
2. 만들어진 행의 URL을 주차 번호별로 조회한다.
3. \`dist/seed-tasks.json\` 의 각 항목을 「할 일」 행으로 만든다: 할일→제목, 트랙/주차/구분/순서는 같은 이름 속성, 완료=__NO__, 주차 페이지=2번의 해당 주차 URL.

## 4. 뷰 URL 확인 → config에 기록
각 DB에 모든 행을 보여 주는 테이블 뷰가 있어야 합니다(필터 없음). 만든 DB를 fetch해 \`view://...\` 주소와 「할 일」${habits.length ? "·「습관 기록」" : ""} data source ID를 알려 달라고 한 뒤 config의 notion 항목에 넣고 다시 빌드하세요:
\`\`\`json
"notion": { "taskDataSourceId": "…", "taskViewUrl": "view://…", "weekViewUrl": "view://…"${habits.length ? ', "habitDataSourceId": "…", "habitViewUrl": "view://…"' : ""} }
\`\`\`
`;
writeFileSync(join(outDir, "notion-setup-prompt.md"), prompt);
console.log(`빌드 완료 → ${outDir}\n  doto.html (${(html.length / 1024).toFixed(0)}KB) · doto.standalone.html\n  seed-weeks.json (${weeksSeed.length}주)\n  seed-tasks.json (${tasksSeed.length}개)\n  notion-setup-prompt.md`);
