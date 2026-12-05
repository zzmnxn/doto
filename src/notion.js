/* ---------- Notion sync ---------- */
const SERVER="Notion",TOOL="notion-query-data-sources";
const QUERY={data:{mode:"view",view_url:NOTION.weekViewUrl||""}};
const COLS=Object.entries(TRACKS).map(([k,t])=>[k,t.column||t.name]),FIRSTCOL=COLS[0][1];
const isHttps=u=>/^https:\/\//i.test(u||"");
function unmd(s){
  return String(s??"").replace(/<br\s*\/?>/gi,"\n")
    .replace(/\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g,(m,l,u)=>u==="http://"+l?l:u)
    .replace(/\\([\\`*_{}\[\]()#+\-.!|~<>])/g,"$1").trim();
}
function applyRows(rows){
  let n=0;
  for(const r of rows){
    if(r["주차"]==null||r["주차"]==="")continue;const w=W.find(x=>x.w===+r["주차"]);if(!w||!(FIRSTCOL in r))continue;n++;
    const t=unmd(r["주제"]);if(t)w.t=t;
    try{const tg=JSON.parse(r["태그"]||"[]");if(Array.isArray(tg))w.tags=tg.map(String)}catch(_){}
    w.status=STATUSES.includes(r["상태"])?r["상태"]:"예정";
    w.memo=unmd(r["메모"]);

    w.url=isHttps(r.url)?r.url:"";
    const sec=[];
    for(const [k,c] of COLS){const v=unmd(r[c]);if(!v)continue;
      v.split(/\n\n(?=\[)/).forEach(part=>{const m=part.match(/^\[([^\]]+)\]\s*([\s\S]*)$/);sec.push(m?[k,m[1],m[2]]:[k,TRACKS[k].name,part])})}
    if(sec.length)w.sec=sec;
    w.items=deriveItems(w);
    w.done=unmd(r["완료"]).split("\n").map(x=>x.trim()).filter(Boolean);
    w.days=parseDays(unmd(r["일일 기록"]));
    const out=unmd(r["남길 것"]).split("\n").map(x=>x.trim()).filter(Boolean);if(out.length)w.out=out;
    w.links=unmd(r["링크"]).split("\n").map(l=>{const i=l.lastIndexOf(" | ");return i<0?null:[l.slice(0,i).trim(),l.slice(i+3).trim()]}).filter(l=>l&&isHttps(l[1]));
  }
  return n;
}
function restoreBase(){BASE.forEach((b,i)=>Object.assign(W[i],JSON.parse(JSON.stringify(b))));applyLocal()}
function setSync(kind,text,btn){
  const el=$("#sync");el.className="sync "+kind;$("#syncTxt").textContent=text;
  el.querySelector("button")?.remove();
  if(btn){const b=document.createElement("button");b.type="button";b.textContent=btn.label;b.onclick=btn.fn;el.appendChild(b)}
}
const stamp=ms=>{const d=new Date(ms);return `${d.getMonth()+1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
function onData(result){
  if(pending)return;
  let p=result?.payload;if(typeof p==="string"){try{p=JSON.parse(p)}catch(_){}}
  const rows=Array.isArray(p?.results)?p.results:null;
  if(rows&&!rows.some(r=>FIRSTCOL in r)){setSync("warn","노션 DB가 아직 이전 계획이라 내장 계획을 표시합니다.");return}
  if(!rows){setSync("warn","노션 응답 형식을 읽지 못해 내장 계획을 표시합니다.");return}
  restoreBase();weeksN=applyRows(rows);applyTasks();syncText();
  if(Date.now()-tasksAt>60000)loadTasks();
  if(Date.now()-habitsAt>60000)loadHabits();
  if(dlg.open&&!editing)openWeek(dlgW);if(!busy())update();
}
let mcpRef=null;
function onError(e){
  const c=e?.code;
  const deny=["needs_reauth","server_not_connected","blocked_by_policy","approval_required","not_in_manifest","selection_required"];
  if(deny.includes(c)){restoreBase();update()}
  if(c==="needs_reauth")setSync("warn","노션 연결이 만료됐습니다. claude.ai 설정 → 커넥터에서 Notion을 다시 연결하세요. 지금은 내장 계획을 표시합니다.");
  else if(c==="server_not_connected"||c==="selection_required")setSync("warn","claude.ai 설정 → 커넥터에서 Notion을 연결하면 진행 상태가 보입니다. 지금은 내장 계획을 표시합니다.");
  else if(c==="approval_required")setSync("warn","노션 데이터를 읽으려면 허용이 필요합니다.",{label:"노션 불러오기",fn:loadOnce});
  else if(c==="not_in_manifest")setSync("warn","이 페이지의 Notion 접근이 꺼져 있습니다. 내장 계획을 표시합니다.");
  else if(c==="blocked_by_policy")setSync("warn","조직 정책으로 Notion 조회가 막혀 있습니다. 내장 계획을 표시합니다.");
  else if(c==="server_unavailable"||c==="rate_limited")setSync("warn","노션이 잠시 응답하지 않습니다. 마지막 데이터를 유지하고 자동으로 다시 확인합니다.");
  else if(c==="not_granted"||c==="capability_disabled"||c==="capability_removed")setSync("","이 화면에서는 노션 연동을 쓸 수 없어 내장 계획을 표시합니다.");
  else setSync("warn","노션 조회 실패"+(e?.message?`: ${String(e.message).slice(0,120)}`:"")+" · 내장 계획을 표시합니다.",{label:"다시 시도",fn:loadOnce});
}
async function loadOnce(){
  if(!mcpRef)return;setSync("","노션에서 불러오는 중…");
  try{onData(await mcpRef.callTool(SERVER,TOOL,QUERY,{cache:{staleTime:0,gcTime:604800000,refresh:true}}))}catch(e){onError(e)}
}
(async()=>{
  const c=window.claude;
  if(!NOTION.weekViewUrl||!NOTION.taskViewUrl){setSync("","노션 DB가 설정되지 않아 이 브라우저에만 저장합니다. (config의 notion 항목 참고)");return}
  if(!c||typeof c.use!=="function"){setSync("","노션 연동 없이 내장 계획을 표시합니다.");return}
  let mcp=null;try{mcp=await c.use("mcp")}catch(_){}
  if(!mcp){setSync("","노션 연동 없이 내장 계획을 표시합니다.");return}
  mcpRef=mcp;loadHabits();
  if(dlg.open&&!editing)openWeek(dlgW);
  mcp.watchTool(SERVER,TOOL,QUERY,ev=>{if(ev.type==="data")onData(ev.result);else onError(ev.error)},{cache:{staleTime:60000,gcTime:604800000},refetchInterval:120000});
})();

applyLocal();
hLoadLocal();
route();
