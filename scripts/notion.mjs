#!/usr/bin/env node
// 노션 DB를 Notion API로 한 번에 내려받고(export) 일괄 수정(apply)하는 도구.
// 노션 커넥터(MCP)의 쿼리 한도에 막힐 때 쓴다. 토큰은 환경변수 NOTION_TOKEN 으로만 받는다.
//
//   export NOTION_TOKEN=secret_...            (노션 내부 통합 토큰, 해당 DB 페이지에 연결해 둘 것)
//   node scripts/notion.mjs export config/my.config.json [out.json]
//   node scripts/notion.mjs apply  config/my.config.json plan.json [--ds week] [--yes]
//
// config.notion 에서 읽는 값: taskDataSourceId (할 일 DB), weekDataSourceId (주차별 계획 DB, 선택)
// plan.json: [{ "id": "페이지 ID", "set": { "속성 이름": "값", ... } }]
//   값 형식은 DB 스키마의 속성 종류에 맞춰 자동 변환한다(title·text·select·multi_select·number·checkbox·date).
//   multi_select 는 배열, date 는 "YYYY-MM-DD", checkbox 는 true/false, 비우려면 null.
// apply 는 기본이 미리보기(dry-run)이고, --yes 를 줘야 실제로 쓴다.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const API = "https://api.notion.com/v1";
const VERSION = "2025-09-03";
const token = process.env.NOTION_TOKEN;
const [cmd, cfgArg, fileArg] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const flag = (n) => process.argv.includes(`--${n}`);
const flagVal = (n) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const die = (m) => { console.error(m); process.exit(1); };

if (!cmd || !["export", "apply"].includes(cmd) || !cfgArg) die("사용법: node scripts/notion.mjs <export|apply> <config.json> [출력.json | plan.json] [--ds task|week] [--yes]");
if (!token) die("환경변수 NOTION_TOKEN 이 없습니다. 토큰은 채팅·파일에 적지 말고 터미널에서 export 하세요.");

const cfg = JSON.parse(readFileSync(resolve(cfgArg), "utf8"));
const norm = (s) => String(s || "").replace(/^collection:\/\//, "");
const dsIds = { task: norm(cfg.notion?.taskDataSourceId), week: norm(cfg.notion?.weekDataSourceId) };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function call(method, path, body) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(API + path, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Notion-Version": VERSION, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429) { await sleep((Number(res.headers.get("retry-after")) || 1) * 1000); continue; }
    const json = await res.json();
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${json.code}: ${json.message}`);
    await sleep(350); // 초당 3회 제한 여유
    return json;
  }
  throw new Error(`${method} ${path} → 재시도 초과`);
}

const plain = (arr) => (arr || []).map((t) => t.plain_text).join("");
function readProp(p) {
  switch (p.type) {
    case "title": return plain(p.title);
    case "rich_text": return plain(p.rich_text);
    case "select": return p.select?.name ?? null;
    case "multi_select": return p.multi_select.map((o) => o.name);
    case "number": return p.number;
    case "checkbox": return p.checkbox;
    case "date": return p.date ? (p.date.end ? `${p.date.start}~${p.date.end}` : p.date.start) : null;
    case "relation": return p.relation.map((r) => r.id);
    default: return undefined;
  }
}
function writeProp(type, v) {
  const text = (s) => (s == null || s === "" ? [] : [{ type: "text", text: { content: String(s).slice(0, 2000) } }]);
  switch (type) {
    case "title": return { title: text(v) };
    case "rich_text": return { rich_text: text(v) };
    case "select": return { select: v == null ? null : { name: v } };
    case "multi_select": return { multi_select: (v || []).map((name) => ({ name })) };
    case "number": return { number: v };
    case "checkbox": return { checkbox: !!v };
    case "date": return { date: v == null ? null : { start: v } };
    default: throw new Error(`지원하지 않는 속성 종류: ${type}`);
  }
}

async function queryAll(id) {
  const out = [];
  let cursor;
  do {
    const r = await call("POST", `/data_sources/${id}/query`, { page_size: 100, ...(cursor && { start_cursor: cursor }) });
    out.push(...r.results);
    cursor = r.has_more ? r.next_cursor : undefined;
  } while (cursor);
  return out;
}

if (cmd === "export") {
  const result = {};
  for (const [name, id] of Object.entries(dsIds)) {
    if (!id) continue;
    const rows = await queryAll(id);
    result[name] = rows.map((pg) => ({
      id: pg.id.replace(/-/g, ""),
      props: Object.fromEntries(Object.entries(pg.properties).map(([k, p]) => [k, readProp(p)]).filter(([, v]) => v !== undefined)),
    }));
    console.error(`${name}: ${rows.length}행`);
  }
  const out = fileArg ? resolve(fileArg) : resolve("notion-export.json");
  writeFileSync(out, JSON.stringify(result, null, 2));
  console.error(`저장: ${out}  (개인 데이터가 들어 있으니 커밋하지 마세요)`);
}

if (cmd === "apply") {
  if (!fileArg) die("plan.json 경로가 필요합니다.");
  const plan = JSON.parse(readFileSync(resolve(fileArg), "utf8"));
  const which = flagVal("ds") || "task";
  const dsId = dsIds[which];
  if (!dsId) die(`config.notion 에 ${which === "week" ? "weekDataSourceId" : "taskDataSourceId"} 가 없습니다.`);
  const schema = (await call("GET", `/data_sources/${dsId}`)).properties;
  const live = flag("yes");
  let n = 0;
  for (const item of plan) {
    const properties = {};
    for (const [k, v] of Object.entries(item.set || {})) {
      if (!schema[k]) die(`DB에 '${k}' 속성이 없습니다 (${item.id})`);
      properties[k] = writeProp(schema[k].type, v);
    }
    console.log(`${live ? "수정" : "미리보기"} ${item.id}: ${JSON.stringify(item.set)}`);
    if (live) await call("PATCH", `/pages/${item.id}`, { properties });
    n++;
  }
  console.log(live ? `${n}건 수정 완료` : `${n}건 (dry-run). 실제로 쓰려면 --yes 를 붙이세요.`);
}
