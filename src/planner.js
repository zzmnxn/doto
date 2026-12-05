/* ---------- 설정 (build.mjs가 config JSON을 여기에 넣는다) ---------- */
const CONFIG=/*__CONFIG__*/{};
const TRACKS=CONFIG.tracks, MONTHS=CONFIG.months, EVENTS=CONFIG.events||{}, OV=CONFIG.overview||null, NOTES=CONFIG.notes||[];
const FIRSTTRACK=Object.keys(TRACKS)[0];
const W=CONFIG.weeks.map(x=>({w:x.w,m:x.m,s:x.s,e:x.e,t:x.t,memo:x.memo||"",tags:x.tags||[],out:x.out||[],links:x.links||[],
  sec:(x.sec||[]).map(q=>q.length===2?[q[0],TRACKS[q[0]].name,q[1]]:q)}));
const NPRE=W.filter(w=>w.w<0).length;

/* ---------- checklist model ---------- */
const TKEY=Object.fromEntries(Object.entries(TRACKS).map(([k,v])=>[v.name,k]));
const splitSent=t=>String(t).split(/(?<=[다함음]\.)\s+/).map(s=>s.trim()).filter(Boolean);
const deriveItems=w=>w.sec.flatMap(([k,,t])=>splitSent(t).map(x=>({t:k,x,d:false})));
const tname=k=>TRACKS[k]?.name||k;
const serItems=a=>a.map(i=>`[${i.d?"x":" "}] ${tname(i.t)} | ${String(i.x).replace(/\s*\n\s*/g," ")}`).join("\n");
function parseItems(s){const r=[];String(s||"").split("\n").forEach(l=>{const m=l.match(/^\[([ xX]?)\] (.+?) \| (.+)$/);if(m)r.push({t:TKEY[m[2].trim()]||FIRSTTRACK,x:m[3].trim(),d:/x/i.test(m[1])})});return r}
function serDays(o){const L=[];Object.keys(o).sort().forEach(k=>{const v=o[k];(v.items||[]).forEach(i=>L.push(`${k} [${i.d?"x":" "}] ${tname(i.t)} | ${String(i.x).replace(/\s*\n\s*/g," ")}`));if(v.note)L.push(`${k} 메모 | ${JSON.stringify(v.note)}`)});return L.join("\n")}
function parseDays(s){const o={},g=k=>o[k]||(o[k]={items:[],note:""});String(s||"").split("\n").forEach(l=>{let m=l.match(/^(\d{4}-\d\d-\d\d) \[([ xX]?)\] (.+?) \| (.+)$/);if(m){g(m[1]).items.push({t:TKEY[m[3].trim()]||FIRSTTRACK,x:m[4].trim(),d:/x/i.test(m[2])});return}m=l.match(/^(\d{4}-\d\d-\d\d) (?:메모 )?\| (.*)$/);if(m){let v=m[2];try{v=JSON.parse(v)}catch(_){}if(v)g(m[1]).note=String(v)}});return o}
const clone=o=>JSON.parse(JSON.stringify(o));

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const code=w=>w<0?"D"+pad(w+NPRE+1):"W"+pad(w);
const dt=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const md=s=>`${+s.slice(5,7)}/${+s.slice(8)}`;
const fmt=w=>`${md(w.s)}–${md(w.e)}`;
W.forEach(w=>{w.status="예정";w.url="";w.done=[];w.days={};w.items=deriveItems(w)});
const BASE=JSON.parse(JSON.stringify(W));
const STATUSES=["예정","진행 중","완료","보류"];
const ST_CLS={"완료":"done","진행 중":"doing","보류":"hold","예정":""};
let ALL_TAGS=[...new Set(W.flatMap(w=>w.tags))];
const state={months:new Set(),tags:new Set(),status:new Set(),q:"",track:FIRSTTRACK,cm:null,cw:null,mMode:"one",wMode:"one",open:new Set(),logEdit:null,menu:null,editItem:null,addAt:null,addTrack:FIRSTTRACK,confirmDel:null,addSub:null,fold:new Set(),picked:new Set(),monthOpen:new Set(),hHidden:new Set(),hDate:null,dayExpanded:new Set()};
try{const t=localStorage.getItem("plan.track");if(t&&TRACKS[t])state.track=t;const v=JSON.parse(localStorage.getItem("plan.modes")||"{}");if(v.m==="all"||v.m==="year")state.mMode="all";if(v.w==="all")state.wMode="all"}catch(e){}

function hl(text){
  const t=esc(text);
  if(!state.q)return t;
  const qq=esc(state.q).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return t.replace(new RegExp(qq,"gi"),m=>`<mark>${m}</mark>`);
}
function hay(w){return [w.t,w.memo,...w.tags,...w.out,...w.sec.map(s=>s[1]+" "+s[2]),...w.items.map(i=>i.x),...w.links.map(l=>l[0])].join(" ").toLowerCase()}
function pass(w){
  if(state.months.size&&!state.months.has(w.m))return false;
  if(state.status.size&&!state.status.has(w.status))return false;
  if(state.tags.size&&![...state.tags].every(t=>w.tags.includes(t)))return false;
  if(state.q&&!hay(w).includes(state.q.toLowerCase()))return false;
  return true;
}

const monthOf=m=>MONTHS.find(M=>M.m===m);

/* ---------- today ---------- */
const today=new Date();today.setHours(0,0,0,0);
function weekOf(d){for(const w of W){if(d>=dt(w.s)&&d<=dt(w.e))return w.w}return null}
const curW=weekOf(today);
(function head(){
  const C=CONFIG,start=dt(C.start),end=dt(C.end),dl=C.deadline;
  $("#pEyebrow").textContent=C.eyebrow||"";$("#pTitle").textContent=C.title;
  $("#pSub").textContent=C.subtitle||`${C.start.replace(/-/g,".")} – ${C.end.replace(/-/g,".")}`;
  $("#fL").textContent=C.footerLeft||"";$("#fR").textContent=C.footerRight||"";
  const strip=$("#strip");strip.style.setProperty("--n",W.length);strip.style.setProperty("--nm",Math.ceil(W.length/2));
  const ms=$("#mscale");ms.style.gridTemplateColumns=MONTHS.map(M=>(W.filter(w=>w.m===M.m).length||1)+"fr").join(" ");
  ms.innerHTML=MONTHS.map(M=>`<span>${M.m}월</span>`).join("");
  if(dl){$("#ddDevLbl").textContent=dl.label;const dev=Math.round((dt(dl.date)-today)/864e5);$("#ddDev").textContent=dev>0?"D-"+dev:dev===0?"D-DAY":"지남"}
  else $("#ddDev").closest("div").parentElement.hidden=true;
  const diff=Math.round((start-today)/864e5);
  if(diff>0){$("#ddLbl").textContent="시작까지";$("#ddBig").textContent="D-"+diff}
  else if(today<=end){$("#ddLbl").textContent="종료까지";$("#ddBig").textContent="D-"+Math.round((end-today)/864e5)}
  else{$("#ddLbl").textContent="일정";$("#ddBig").textContent="종료"}
  $("#ddWeek").textContent=curW!==null?code(curW):(diff>0?"시작 전":"—");
})();
function renderStrip(){
  const strip=$("#strip");strip.textContent="";
  W.forEach(w=>{const b=document.createElement("button");b.type="button";b.textContent=w.w<0?"D"+pad(w.w+NPRE+1):pad(w.w);
    b.title=`${code(w.w)} · ${fmt(w)} · ${w.t} · ${w.status}`;b.setAttribute("aria-label",b.title);
    if(ST_CLS[w.status])b.classList.add(ST_CLS[w.status]);if(w.w===curW)b.classList.add("now");
    b.onclick=()=>goWeek(w.w);b.dataset.dropweek=w.w;strip.appendChild(b)});
  $("#ddDone").textContent=`${W.filter(w=>w.status==="완료").length}/${W.length}`;
}

/* ---------- filters ---------- */
function renderFilters(){
  ALL_TAGS=[...new Set(W.flatMap(w=>w.tags))];
  const fill=(id,all,items,set,parse)=>{
    const el=$(id),cur=[...set][0];
    el.innerHTML=`<option value="">${all}</option>`+items.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join("");
    el.value=cur===undefined?"":String(cur);el.classList.toggle("on",set.size>0);
    el.onchange=()=>{set.clear();if(el.value!=="")set.add(parse(el.value));if(id==="#fMonth"&&set.size)state.cm=[...set][0];update()};
  };
  fill("#fMonth","월 전체",MONTHS.map(M=>[M.m,M.m+"월"]),state.months,Number);
  fill("#fStatus","상태 전체",STATUSES.map(s=>[s,s]),state.status,String);
  fill("#fTag","태그 전체",ALL_TAGS.map(t=>[t,t]),state.tags,String);
  const active=!!(state.months.size||state.status.size||state.tags.size||state.q);
  $("#reset").hidden=!active;
  $("#count").textContent=active?`${W.filter(pass).length} / ${W.length}주`:"";
}
$("#q").addEventListener("input",e=>{state.q=e.target.value.trim();update()});
$("#reset").onclick=()=>{state.months.clear();state.tags.clear();state.status.clear();state.q="";$("#q").value="";update()};

/* ---------- views ---------- */
function secH(title,note){return `<div class="sec-h"><h2>${title}</h2>${note?`<span class="note">${note}</span>`:""}</div>`}
function linkRow(links){return links.length?`<div class="links">${links.map(l=>`<a href="${esc(l[1])}" target="_blank" rel="noopener">${hl(l[0])}</a>`).join("")}</div>`:""}
function stPill(w){return `<span class="st ${ST_CLS[w.status]||""}">${esc(w.status)}</span>`}
function tagRow(w){return `<div class="tags">${w.tags.map(t=>`<span class="tag${t==="마감"?" solid":""}">${esc(t)}</span>`).join("")}</div>`}

function vOverview(){
  const o=OV||{};
  return `<div class="ov-grid">
    <div>${secH(o.milestonesTitle||"마일스톤","● 마감 관문")}
      <div class="milestones">${(o.milestones||[]).map(([w,p,k])=>`<div class="ms${k?" key":""}"><div class="when">${esc(w)}</div><p>${esc(p)}</p></div>`).join("")}</div></div>
    <div>${(o.lists||[]).map(l=>`${secH(l.title,l.note||"")}<div class="prio">${l.rows.map(([b,t])=>`<div class="row"><span class="badge${b===l.solid?" solid":""}">${esc(b)}</span><div><p style="margin:0;color:var(--ink2)">${esc(t)}</p></div></div>`).join("")}</div>`).join("")}</div>
  </div>
  ${(o.rules||[]).length?`<div>${secH(o.rulesTitle||"운영 원칙")}<div class="rules">${o.rules.map(([k,t])=>`<div class="rule"><div class="k mono">${esc(k)}</div><p>${esc(t)}</p></div>`).join("")}</div></div>`:""}`;
}

/* ---------- calendar ---------- */
const DOW=["월","화","수","목","금","토","일"];
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
function evCls(d){const ev=EVENTS[iso(d)],we=d.getDay()===0||d.getDay()===6;return [ev?(ev[1]?"k":"e"):"",we?"we":"",iso(d)===iso(today)?"t":""].filter(Boolean).join(" ")}
function evList(from,to){const r=[];for(let d=from;d<=to;d=addDays(d,1)){const ev=EVENTS[iso(d)];if(ev)r.push(`<li><b>${d.getMonth()+1}/${d.getDate()}</b>${esc(ev[0])}</li>`)}return r.length?`<ul class="evl">${r.join("")}</ul>`:""}
function navBar(label,prev,next,extra){
  return `<div class="cal-nav"><button class="x" type="button" data-nav="${prev??""}" aria-label="이전"${prev===null?" disabled":""}>←</button><h2>${label}</h2><button class="x" type="button" data-nav="${next??""}" aria-label="다음"${next===null?" disabled":""}>→</button>${extra||""}</div>`;
}
function modeBar(k,one,all,nav){
  const cur=state[k+"Mode"];
  return `<div class="vbar"><div class="segs" role="group" aria-label="보기 범위"><button type="button" data-mode="${k}:one" aria-pressed="${cur==="one"}">${one}</button><button type="button" data-mode="${k}:all" aria-pressed="${cur==="all"}">${all}</button></div>${cur==="one"?nav:""}</div>`;
}
const MORDER=MONTHS.map(M=>M.m);
const ymd=m=>{const M=monthOf(m);return [M.y,M.m]};
function defaultMonth(){const y=today.getFullYear(),m=today.getMonth()+1,hit=MONTHS.find(M=>M.y===y&&M.m===m);return hit?hit.m:(today<dt(CONFIG.start)?MONTHS[0].m:MONTHS[MONTHS.length-1].m)}
function weekEvents(w){const r=[];for(let d=dt(w.s);d<=dt(w.e);d=addDays(d,1)){const ev=EVENTS[iso(d)];if(ev)r.push([d,ev])}return r}
const prog=w=>[w.items.filter(i=>i.d).length,w.items.length];
const wkOf=n=>W.find(x=>x.w===n);
const pbar=(n,t)=>`<span class="pg"><span class="bar5" style="--p:${t?n/t*100:0}%"></span>${n}/${t}</span>`;
function goWeek(n){state.cw=n;if(view!=="week")location.hash="#week";else{update();$("main").scrollIntoView()}}
const cut=(s,n)=>s.length>n?s.slice(0,n-1)+"…":s;
const ICO={edit:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11 2.5l2.5 2.5L6 12.5H3.5V10z"/></svg>',del:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/></svg>',close:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'};
function itemMenu(w,it,day){const key=kOf(it),dl=day?"이 날에서 빼기":"삭제";return `<span class="imenu" role="group" aria-label="항목 작업"><button class="ic" type="button" data-itedit="${key}" title="수정" aria-label="수정">${ICO.edit}</button><button class="ic del" type="button" data-itdel="${key}" title="${dl}" aria-label="${dl}">${ICO.del}</button><button class="ic" type="button" data-itclose title="닫기" aria-label="닫기">${ICO.close}</button></span>`}
function itemLi(w,it,day,lv,kids){lv=lv||0;kids=kids||[];const key=kOf(it),dy=(day?" dy":"")+(lv?" child":""),sty=lv?` style="--lv:${lv}"`:"";
  if(state.editItem===key)return `<li class="it ed${dy}"${sty}>${day?"":`<span class="grip"></span>`}<textarea class="ie" rows="3" data-iedit="${key}" aria-label="할 일 수정">${esc(it.x)}</textarea></li>`;
  if(state.confirmDel===key)return `<li class="it cf${dy}"${sty}>${day?"":`<span class="grip"></span>`}<span class="row">‘${esc(cut(it.x,28))}’ ${day?"이 날에서 뺄까요?":desc(it).length?`하위 ${desc(it).length}개·데일리 연결 항목과 함께 삭제할까요?`:"삭제할까요? (데일리에서도 삭제)"}</span><span class="ibtn on"><button class="x" type="button" data-delyes="${key}">${day?"빼기":"삭제"}</button><button class="x" type="button" data-delno>취소</button></span></li>`;
  const fo=state.fold.has(key),kd=kids.filter(x=>x.d).length;
  return `<li class="it${dy}${!day&&state.picked.has(key)?" picked":""}"${sty}${day?` draggable="true" data-ditem="${key}"`:` draggable="true" data-item="${key}"`}>${day?"":`<span class="grip" aria-hidden="true">⠿</span>`}<span class="row">${day?"":kids.length?`<button class="fold" type="button" data-fold="${key}" aria-label="${fo?"하위 할 일 펼치기":"하위 할 일 접기"}" aria-expanded="${!fo}">${fo?"▸":"▾"}</button>`:`<span class="fold no"></span>`}<button class="ckb" type="button" role="checkbox" data-itck="${key}" aria-checked="${it.d?"true":it.h?"mixed":"false"}" aria-label="${esc(it.x)}" title="누를 때마다 완료 ✓ → 밑줄(일부 완료) → 빈칸">${it.d?"✓":""}</button><span class="itx${day&&state.dayExpanded.has(key)?" expanded":""}"${day?` data-dexpand="${key}" role="button" tabindex="0" aria-expanded="${state.dayExpanded.has(key)}" title="${esc(it.x)} · 눌러 전체 내용 보기"`:!day&&kids.length?` data-fold="${key}"`:""}>${day?`<abbr class="tr" title="${esc(tname(it.t))}">${esc(tname(it.t).slice(0,1))}</abbr>`:""}${hl(it.x)}${kids.length?`<span class="subn">${kd}/${kids.length}</span>`:""}</span></span><span class="ibtn item-tools">${state.menu===key?itemMenu(w,it,day):`<button class="im" type="button" data-itmenu="${key}" aria-label="${esc(it.x)} 작업 메뉴">⋯</button>`}</span></li>`}
function addRow(w,k){const key=w.w+"|"+k;
  if(state.addAt===key)return `<div class="addrow">${k==="*"||k[0]==="@"?`<div class="tchips" role="radiogroup" aria-label="트랙">${Object.keys(TRACKS).map(t=>`<button type="button" class="tchip" role="radio" data-addtrack="${t}" aria-checked="${t===state.addTrack}">${esc(TRACKS[t].name)}</button>`).join("")}</div>`:""}<textarea rows="3" class="ia" data-iadd="${key}" placeholder="입력 후 Enter · Esc로 닫기" aria-label="할 일 추가"></textarea></div>`;
  return `<button class="gadd" type="button" data-addat="${key}">${k==="*"?"+ 다른 트랙 할 일":"+ 추가"}</button>`}
function tree(w){const ids=new Set(w.items.map(i=>i.id).filter(Boolean)),ch={},roots=[];
  w.items.forEach(it=>{if(it.p&&ids.has(it.p)&&it.p!==it.id)(ch[it.p]||(ch[it.p]=[])).push(it);else roots.push(it)});return {roots,ch}}
function subTree(w,it,ch,lv,seen){seen=seen||new Set();if(seen.has(it))return "";seen.add(it);const kids=(it.id&&ch[it.id])||[],key=kOf(it);
  let h=itemLi(w,it,false,lv,kids);if(!state.fold.has(key))h+=kids.map(c=>subTree(w,c,ch,lv+1,seen)).join("");
  if(state.addSub===key)h+=`<li class="it ed child" style="--lv:${lv+1}"><span class="grip"></span><input class="ia" data-isub="${key}" placeholder="하위 할 일 입력 후 Enter · Esc로 닫기" aria-label="하위 할 일 추가" autocomplete="off"></li>`;return h}
function flatT(it,ch,a){a=a||[];if(a.includes(it))return a;a.push(it);((it.id&&ch[it.id])||[]).forEach(c=>flatT(c,ch,a));return a}
function checklist(w){const {roots,ch}=tree(w),g={};roots.forEach(it=>(g[it.t]||(g[it.t]=[])).push(it));
  const ks=Object.keys(TRACKS).filter(k=>g[k]).concat(Object.keys(g).filter(k=>!TRACKS[k]));
  return ks.map(k=>{const r=g[k],a=r.flatMap(it=>flatT(it,ch)),n=a.filter(x=>x.d).length;return `<div class="grp"><div class="gl" data-droproot="${w.w}|${k}" title="하위 할 일을 여기에 놓으면 상위로 올립니다">${esc(tname(k))}<span>${n}/${a.length}</span></div><ul class="ck">${r.map(it=>subTree(w,it,ch,0)).join("")}</ul>${addRow(w,k)}</div>`}).join("")+`<div class="grp addall">${addRow(w,"*")}</div>`}
