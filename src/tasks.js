/* ---------- 저장 (노션 「할 일」 DB) ---------- */
const NOTION=CONFIG.notion||{},TASK_DS=NOTION.taskDataSourceId||"",TASK_VIEW=NOTION.taskViewUrl||"";
let TASKS=null,seq=0,tasksAt=0,weeksN=0,pending=0;
const kOf=it=>it.key||(it.key="k"+(++seq));
const busy=()=>!!(state.logEdit||state.menu||state.editItem||state.addAt||state.confirmDel||state.addSub);
const LKEY="plan.local2";
function localAll(){try{return JSON.parse(localStorage.getItem(LKEY)||"{}")}catch(_){return {}}}
const plain=a=>a.map(({t,x,d,h,id,p,src})=>({t,x,d,h,id,p,src}));
function saveLocal(){try{const a={};W.forEach(w=>a[w.w]={done:w.done,items:plain(w.items),days:Object.fromEntries(Object.entries(w.days).map(([k,v])=>[k,{note:v.note,items:plain(v.items)}]))});localStorage.setItem(LKEY,JSON.stringify(a));return true}catch(_){return false}}
function applyLocal(){if(mcpRef)return;const a=localAll();W.forEach(w=>{const r=a[w.w];if(!r)return;if(r.done)w.done=r.done;if(r.items)w.items=r.items;if(r.days)w.days=r.days})}
let toastT=0;
function toast(t){const el=$("#toast");el.textContent=t;el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,3200)}
function errMsg(err){const c=err?.code;return c==="approval_required"?"노션 쓰기를 허용해야 저장됩니다. 다시 시도해 허용해 주세요."
  :c==="needs_reauth"||c==="server_not_connected"||c==="selection_required"?"claude.ai 설정 → 커넥터에서 Notion 연결을 확인하세요. 저장되지 않았습니다."
  :c==="not_in_manifest"||c==="blocked_by_policy"?"이 화면에서는 노션 쓰기가 허용되지 않아 저장되지 않았습니다."
  :c==="tool_error"?"저장 실패: "+String(err.message||"").slice(0,140)
  :"저장 여부를 확인하지 못했습니다. 노션에서 확인해 주세요."}
const serNotes=o=>Object.keys(o).sort().filter(k=>o[k].note).map(k=>`${k} 메모 | ${JSON.stringify(o[k].note)}`).join("\n");
const dayWeek=k=>W.find(w=>k>=w.s&&k<=w.e);
const maxO=w=>Math.max(0,...w.items.map(i=>i.o||0));
function applyTasks(){if(!TASKS)return;W.forEach(w=>{w.items=[];for(const k in w.days)w.days[k].items=[]});
  [...TASKS].sort((a,b)=>a.w-b.w||a.o-b.o).forEach(t=>{if(t.kind==="데일리"&&t.date){const w=dayWeek(t.date);if(w)(w.days[t.date]||(w.days[t.date]={items:[],note:""})).items.push(t)}else{const w=wkOf(t.w);if(w)w.items.push(t)}})}
function findItem(k){for(const w of W){for(const it of w.items)if(it.key===k)return [it,w,null];for(const d in w.days)for(const it of w.days[d].items)if(it.key===k)return [it,w,d]}return []}
function syncText(){setSync("live",`노션 동기화 · ${weeksN}주 · 할 일 ${TASKS?TASKS.length+"개":"불러오는 중"} · ${stamp(Date.now())}`)}
async function loadTasks(){if(!mcpRef||pending)return;
  try{let cur=null;const rows=[];
    for(let i=0;i<20;i++){const r=await mcpRef.callTool(SERVER,TOOL,{data:{mode:"view",view_url:TASK_VIEW,page_size:100,...(cur?{start_cursor:cur}:{})}},{cache:false});let p=r?.payload;if(typeof p==="string")p=JSON.parse(p);rows.push(...(p?.results||[]));if(!p?.has_more||!p.next_cursor)break;cur=p.next_cursor}
    if(pending)return;const keep=new Map((TASKS||[]).map(t=>[t.id,t.key]));
    TASKS=rows.map(r=>({id:String(r.url||"").split("?")[0],key:keep.get(String(r.url||"").split("?")[0]),t:TKEY[unmd(r["트랙"])]||FIRSTTRACK,x:unmd(r["할 일"]),d:r["완료"]==="__YES__",h:r["세모"]==="__YES__"&&r["완료"]!=="__YES__",p:rel1(r["상위 할 일"]),src:rel1(r["원본 할 일"]),o:+r["순서"]||0,w:+r["주차"],kind:r["구분"]||"주간",date:String(r["date:날짜:start"]||"").slice(0,10)})).filter(t=>t.x&&(Number.isFinite(t.w)||t.date));
    tasksAt=Date.now();applyTasks();syncText();if(!busy())update();
  }catch(e){tasksAt=Date.now();if(!TASKS)setSync("warn","노션 「할 일」 DB를 읽지 못했습니다"+(e?.code?` (${e.code})`:"")+". 체크리스트 변경은 저장되지 않습니다.",{label:"다시 시도",fn:loadTasks})}}
const rel1=v=>{try{const a=typeof v==="string"?JSON.parse(v):v;return Array.isArray(a)&&a[0]?String(a[0]).split("?")[0]:""}catch(_){return ""}};
const desc=it=>{const r=[],q=[it];const all=TASKS||W.flatMap(w=>w.items);while(q.length){const x=q.shift();if(!x.id)continue;all.forEach(c=>{if(c.p===x.id&&c.kind!=="데일리"&&!r.includes(c)&&c!==it){r.push(c);q.push(c)}})}return r};
const upd=(id,props)=>mcpRef.callTool(SERVER,"notion-update-page",{page_id:id,command:"update_properties",properties:props});
const taskProps=t=>{const w=wkOf(t.w),p={"할 일":mdEsc(t.x),"완료":t.d?"__YES__":"__NO__","트랙":tname(t.t),"주차":t.w,"구분":t.kind,"순서":t.o};if(w?.url)p["주차 페이지"]=[w.url];if(t.p&&mcpRef)p["상위 할 일"]=[t.p];if(t.src&&mcpRef)p["원본 할 일"]=[t.src];if(t.date){p["date:날짜:start"]=t.date;p["date:날짜:is_datetime"]=0}return p};
async function createTask(t){const r=await mcpRef.callTool(SERVER,"notion-create-pages",{parent:{type:"data_source_id",data_source_id:TASK_DS},pages:[{properties:taskProps(t)}],allow_async:false});
  let p=r?.payload;if(typeof p==="string"){try{p=JSON.parse(p)}catch(_){}}const pg=p?.pages?.[0];if(!pg||!(pg.url||pg.id))throw {code:"unknown"};t.id=String(pg.url||pg.id).split("?")[0]}
async function run(apply,call,needTasks){
  if(mcpRef&&needTasks&&!TASKS){toast("노션 「할 일」 DB를 아직 불러오지 못했습니다. 잠시 후 다시 시도하세요.");return}
  const revert=apply();if(!revert)return;applyTasks();update();
  if(!mcpRef){toast(saveLocal()?"노션 미연결 — 이 브라우저에만 저장했습니다":"저장하지 못했습니다");return}
  pending++;try{await call();toast("노션에 저장했습니다")}catch(e){revert();applyTasks();toast(errMsg(e))}finally{pending--;update()}}
const noId=it=>{if(!mcpRef){if(!it.id&&it.x)lid(it);return false}if(!it.id){toast("방금 추가한 항목을 저장하는 중입니다. 잠시 후 다시 시도하세요.");return true}return false};
const lid=t=>{if(!mcpRef)t.id="l"+Date.now().toString(36)+(++seq)};
function addChild(par,x){if(noId(par))return;const w=wkOf(par.w)||W.find(v=>v.items.includes(par));if(!w)return;const t={t:par.t,x,d:false,o:maxO(w)+1,w:w.w,kind:"주간",date:"",p:par.id},arr=TASKS||w.items;lid(t);state.fold.delete(kOf(par));
  run(()=>{arr.push(t);return()=>{const i=arr.indexOf(t);if(i>=0)arr.splice(i,1)}},()=>createTask(t),true)}
function addItem(w,tr,x){const t={t:tr,x,d:false,o:maxO(w)+1,w:w.w,kind:"주간",date:""},arr=TASKS||w.items;lid(t);
  run(()=>{arr.push(t);return()=>{const i=arr.indexOf(t);if(i>=0)arr.splice(i,1)}},()=>createTask(t),true)}
/* 위클리 ↔ 데일리 연결: 「원본 할 일」 관계, 없으면 같은 주의 같은 이름 */
const dayItems=w=>Object.values(w.days).flatMap(d=>d.items);
function copiesOf(wi){const allIds=new Set(W.flatMap(x=>x.items).map(x=>x.id));const home=W.find(w=>w.items.includes(wi));return W.flatMap(w=>dayItems(w).filter(c=>(c.src&&allIds.has(c.src))?c.src===wi.id:w===home&&c.x===wi.x))}
function weeklyOf(c,w){return (c.src&&W.flatMap(x=>x.items).find(x=>x.id===c.src))||w.items.find(x=>x.x===c.x)||null}
function linked(it){const [,w,dk]=findItem(kOf(it)),wi=dk?weeklyOf(it,w):it;return [...new Set([it,...(wi?[wi,...copiesOf(wi)]:[])])].filter(x=>!mcpRef||x.id)}
function addDayItem(w,date,tr,x){const wt={t:tr,x,d:false,o:maxO(w)+1,w:w.w,kind:"주간",date:""},dc={t:tr,x,d:false,o:0,w:w.w,kind:"데일리",date};lid(wt);lid(dc);dc.src=wt.id||"";
  run(()=>{const day=TASKS?null:(w.days[date]||(w.days[date]={items:[],note:""}));const a=TASKS||w.items,b=TASKS||day.items;a.push(wt);b.push(dc);return()=>{a.splice(a.indexOf(wt),1);b.splice(b.indexOf(dc),1)}},
    async()=>{await createTask(wt);dc.src=wt.id;await createTask(dc)},true)}
function setMark(it,m){if(noId(it))return;const d=m==="done",h=m==="half",g=linked(it),old=g.map(x=>[x.d,x.h]),yn=b=>b?"__YES__":"__NO__";
  run(()=>{g.forEach(x=>{x.d=d;x.h=h});return()=>g.forEach((x,i)=>[x.d,x.h]=old[i])},()=>Promise.all(g.map(x=>upd(x.id,{"완료":yn(d),"세모":yn(h)}))),true)}
function setText(it,x){if(noId(it))return;const g=linked(it),old=g.map(c=>c.x);
  run(()=>{g.forEach(c=>c.x=x);return()=>g.forEach((c,i)=>c.x=old[i])},()=>Promise.all(g.map(c=>upd(c.id,{"할 일":mdEsc(x)}))),true)}
function moveItem(k,m){const [it,src]=findItem(k),dst=wkOf(m);if(!it||!dst||src===dst||noId(it))return;
  const grp=[it,...desc(it)],par=it.p&&src.items.some(x=>x.id===it.p)?it.p:"";if(grp.some(x=>mcpRef&&!x.id)){noId({});return}
  run(()=>{const oldP=it.p;if(par)it.p="";if(TASKS){const old=grp.map(x=>[x.w,x.o]);let o=maxO(dst);grp.forEach(x=>{x.w=m;x.o=++o});return()=>{grp.forEach((x,i)=>[x.w,x.o]=old[i]);it.p=oldP}}
      const pos=grp.map(x=>src.items.indexOf(x));grp.forEach(x=>src.items.splice(src.items.indexOf(x),1));dst.items.push(...grp);return()=>{grp.forEach(x=>dst.items.splice(dst.items.indexOf(x),1));grp.forEach((x,i)=>src.items.splice(pos[i],0,x));it.p=oldP}},
    ()=>Promise.all(grp.map(x=>upd(x.id,{"주차":m,"순서":x.o,...(dst.url?{"주차 페이지":[dst.url]}:{}),...(x===it&&par?{"상위 할 일":[]}:{})}))),true);toast(`${code(m)}로 옮기는 중…${grp.length>1?` (하위 ${grp.length-1}개 포함)`:""}`)}
function nestItem(k,pk,root){const [it,src,dk]=findItem(k);if(!it||dk)return;
  let par=null,dst,tr;if(root){const [w,t]=root.split("|");dst=wkOf(+w);tr=t}else{const f=findItem(pk);par=f[0];dst=f[1];if(!par||f[2])return;tr=par.t}
  if(!dst||(root&&!it.p&&src===dst&&it.t===tr))return;const grp=[it,...desc(it)];
  if(par&&(grp.includes(par)||(par.id&&it.p===par.id)))return;
  if(noId(it)||(par&&noId(par)))return;if(grp.some(x=>mcpRef&&!x.id)){noId({});return}
  const newP=par?par.id||(par.id="l"+Date.now().toString(36)+(++seq)):"",moved=src!==dst;
  run(()=>{const old=grp.map(x=>[x.w,x.o,x.t,x.p]);let o=maxO(dst);grp.forEach(x=>{x.w=dst.w;x.o=++o;x.t=tr});it.p=newP;if(par)state.fold.delete(kOf(par));
      const pos=grp.map(x=>src.items.indexOf(x));if(!TASKS&&moved){grp.forEach(x=>src.items.splice(src.items.indexOf(x),1));dst.items.push(...grp)}
      return()=>{if(!TASKS&&moved){grp.forEach(x=>dst.items.splice(dst.items.indexOf(x),1));grp.forEach((x,i)=>src.items.splice(pos[i],0,x))}grp.forEach((x,i)=>[x.w,x.o,x.t,x.p]=old[i])}},
    ()=>Promise.all(grp.map(x=>upd(x.id,{"주차":x.w,"순서":x.o,"트랙":tname(x.t),...(moved&&dst.url?{"주차 페이지":[dst.url]}:{}),...(x===it?{"상위 할 일":newP?[newP]:[]}:{})}))),true)}
function copyToDay(k,date){const [it]=findItem(k),dw=dayWeek(date);if(!it||!dw)return;if(!it.id&&!mcpRef)lid(it);const t={t:it.t,x:it.x,d:false,o:0,w:dw.w,kind:"데일리",date,src:it.id||""};
  run(()=>{if(TASKS){TASKS.push(t);return()=>{TASKS.splice(TASKS.indexOf(t),1)}}const day=dw.days[date]||(dw.days[date]={items:[],note:""});day.items.push(t);return()=>day.items.splice(day.items.indexOf(t),1)},()=>createTask(t),true)}
function moveDay(k,date){const [it,src,dk]=findItem(k),dst=dayWeek(date);if(!it||!dk||!dst||dk===date||noId(it))return;
  const old={date:it.date,w:it.w,o:it.o},o=Math.max(0,...(dst.days[date]?.items||[]).map(i=>i.o||0))+1;
  run(()=>{Object.assign(it,{date,w:dst.w,o});if(!TASKS){const a=src.days[dk].items,i=a.indexOf(it),b=(dst.days[date]||(dst.days[date]={items:[],note:""})).items;a.splice(i,1);b.push(it);return()=>{b.splice(b.indexOf(it),1);a.splice(i,0,it);Object.assign(it,old)}}return()=>{Object.assign(it,old)}},
    ()=>upd(it.id,{"date:날짜:start":date,"date:날짜:is_datetime":0,"주차":dst.w,"순서":o,...(dst.url?{"주차 페이지":[dst.url]}:{})}),true)}
const pageId=u=>(String(u||"").replace(/-/g,"").match(/[0-9a-f]{32}(?![0-9a-f])/i)||[u])[0];
function deleteItem(k){const [it,,dk]=findItem(k);if(!it||noId(it))return;const base=dk?[it]:[it,...desc(it)],grp=dk?base:[...new Set([...base,...base.flatMap(copiesOf)])];
  run(()=>{const lists=TASKS?[TASKS]:W.flatMap(w=>[w.items,...Object.values(w.days).map(d=>d.items)]),snap=lists.map(a=>[...a]);lists.forEach(a=>grp.forEach(x=>{const i=a.indexOf(x);if(i>=0)a.splice(i,1)}));return()=>lists.forEach((a,n)=>{a.length=0;a.push(...snap[n])})},async()=>{const ids=grp.map(x=>pageId(x.id)).filter(Boolean);for(let i=0;i<ids.length;i+=20)await mcpRef.callTool(SERVER,"notion-delete-pages",{page_ids:ids.slice(i,i+20),user_confirmed:true})},true)}
function setOutput(w,o,v){const old=[...w.done];run(()=>{w.done=v?[...new Set([...w.done,o])]:w.done.filter(x=>x!==o);return()=>{w.done=old}},()=>{if(!w.url)throw {code:"tool_error",message:"주차 페이지를 찾지 못했습니다"};return upd(w.url,{"완료":mdEsc(w.done.join("\n"))})},false)}
function setNote(w,k,v){const day=w.days[k]||(w.days[k]={items:[],note:""}),old=day.note;run(()=>{day.note=v;return()=>{day.note=old}},()=>{if(!w.url)throw {code:"tool_error",message:"주차 페이지를 찾지 못했습니다"};return upd(w.url,{"일일 기록":mdEsc(serNotes(w.days))})},false)}
let drag=null;
document.addEventListener("dragstart",e=>{const it=e.target.closest?.("[data-item],[data-ditem]");if(!it)return;drag=it.dataset.item||it.dataset.ditem;if(!state.picked.has(drag)&&state.picked.size){state.picked.clear();document.querySelectorAll(".picked").forEach(x=>x.classList.remove("picked"))}e.dataTransfer.effectAllowed="copyMove";e.dataTransfer.setData("text/plain",drag);document.body.classList.add("dragging")});
document.addEventListener("dragend",()=>{drag=null;document.body.classList.remove("dragging");document.querySelectorAll(".over").forEach(x=>x.classList.remove("over"))});
const DROPSEL="[data-item],[data-droproot],[data-dropweek],[data-dropday]";
document.addEventListener("dragover",e=>{if(!drag)return;
  for(const sc of document.querySelectorAll(".daily-scroll,.weekly-scroll")){const r=sc.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom)continue;const edge=Math.min(90,r.width/5);
    if(e.clientX>r.right-edge)sc.scrollLeft+=Math.ceil(18*(1-(r.right-e.clientX)/edge))+4;else if(e.clientX<r.left+edge)sc.scrollLeft-=Math.ceil(18*(1-(e.clientX-r.left)/edge))+4}const t=e.target.closest?.(findItem(drag)[2]?"[data-dropday]":DROPSEL);document.querySelectorAll(".over").forEach(x=>x!==t&&x.classList.remove("over"));if(!t||t.dataset.item===drag||state.picked.has(t.dataset.item))return;e.preventDefault();e.dataTransfer.dropEffect=t.dataset.dropday?"copy":"move";t.classList.add("over")});
document.addEventListener("drop",e=>{if(!drag)return;const daily=findItem(drag)[2],t=e.target.closest?.(daily?"[data-dropday]":DROPSEL);if(!t)return;e.preventDefault();const k=drag;drag=null;document.body.classList.remove("dragging");t.classList.remove("over");
  if(daily){state.picked.clear();moveDay(k,t.dataset.dropday.split("|")[1]);update();return}
  if(state.picked.has(t.dataset.item))return;
  let keys=state.picked.has(k)?[...state.picked].filter(x=>findItem(x)[0]):[k];const under=new Set(keys.flatMap(x=>desc(findItem(x)[0])));keys=keys.filter(x=>!under.has(findItem(x)[0]));state.picked.clear();
  keys.forEach(k=>{if(t.dataset.item){if(t.dataset.item!==k)nestItem(k,t.dataset.item)}else if(t.dataset.droproot)nestItem(k,null,t.dataset.droproot);else if(t.dataset.dropday)copyToDay(k,t.dataset.dropday.split("|")[1]);else if(t.dataset.dropweek!=="")moveItem(k,+t.dataset.dropweek)});update()});
/* ⌘·Ctrl·Shift 클릭으로 여러 개 선택 */
document.addEventListener("click",e=>{const li=e.target.closest("li[data-item]");
  if(li&&(e.metaKey||e.ctrlKey||e.shiftKey)&&!e.target.closest("button,input,select")){e.preventDefault();const k=li.dataset.item;state.picked.delete(k)||state.picked.add(k);li.classList.toggle("picked");return}
  if(!li&&state.picked.size){state.picked.clear();document.querySelectorAll(".picked").forEach(x=>x.classList.remove("picked"))}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&state.menu){state.menu=null;update();return}if(e.key==="Escape"&&state.picked.size){state.picked.clear();update()}});
document.addEventListener("mousedown",e=>{if(e.target.closest?.(".tchip"))e.preventDefault()});
document.addEventListener("click",e=>{const c=e.target.closest?.("[data-addtrack]");if(!c)return;state.addTrack=c.dataset.addtrack;document.querySelectorAll(".tchip").forEach(b=>b.setAttribute("aria-checked",b===c));$(".ia")?.focus()});
document.addEventListener("mousedown",e=>{if(e.shiftKey&&e.target.closest?.("li[data-item]"))e.preventDefault()});
function commitEdit(t){if(t.dataset.x)return;t.dataset.x=1;const [it]=findItem(t.dataset.iedit),v=t.value.replace(/\s+/g," ").trim();state.editItem=null;
  if(!it||!v||v===it.x){update();return}setText(it,v)}
function commitAdd(t,keep){if(t.dataset.x)return;t.dataset.x=1;const key=t.dataset.iadd,p=key.lastIndexOf("|"),w=wkOf(+key.slice(0,p)),k=key.slice(p+1),v=t.value.replace(/\s+/g," ").trim();
  const day=k[0]==="@"?k.slice(1):"",tr=k==="*"||day?state.addTrack:k;if(!keep)state.addAt=null;
  if(v&&w)day?addDayItem(w,day,tr,v):addItem(w,tr,v);else update();
  if(keep)setTimeout(()=>$(".ia")?.focus(),0)}
function commitSub(t,keep){if(t.dataset.x)return;t.dataset.x=1;const [par]=findItem(t.dataset.isub),v=t.value.replace(/\s+/g," ").trim();if(!keep)state.addSub=null;
  if(v&&par)addChild(par,v);else update();if(keep)setTimeout(()=>$("[data-isub]")?.focus(),0)}
document.addEventListener("keydown",e=>{const t=e.target;if(e.isComposing||e.keyCode===229)return;
  if(t.dataset?.dexpand&&(e.key==="Enter"||e.key===" ")){e.preventDefault();t.click();return}
  if(t.dataset?.isub){if(e.key==="Enter"){e.preventDefault();commitSub(t,true)}else if(e.key==="Escape"){e.preventDefault();t.dataset.x=1;state.addSub=null;update()}return}
  if(t.matches?.(".ie")){if(e.key==="Enter"){e.preventDefault();commitEdit(t)}else if(e.key==="Escape"){e.preventDefault();t.dataset.x=1;state.editItem=null;update()}}
  else if(t.matches?.(".ia")){if(e.key==="Enter"){e.preventDefault();commitAdd(t,true)}else if(e.key==="Escape"){e.preventDefault();t.dataset.x=1;state.addAt=null;update()}}});
document.addEventListener("focusout",e=>{const t=e.target;
  if(t.dataset?.isub)commitSub(t,false);
  else if(t.matches?.(".ie"))commitEdit(t);
  else if(t.matches?.(".ia")&&!e.relatedTarget?.closest?.(".tchips"))commitAdd(t,false)});

function weekBody(w){
  return `${w.memo?`<div class="memo"><span class="eyebrow">메모 · 노션</span>\n${hl(w.memo)}</div>`:""}${w.sec.map(([k,l,t])=>`<div class="blk"><div class="lbl">${esc(l)}${l===TRACKS[k].name?"":`<small>${TRACKS[k].name}</small>`}</div><p>${hl(t)}</p></div>`).join("")}
   <div class="out"><span class="eyebrow">남길 것</span><ul>${w.out.map(o=>`<li>${hl(o)}</li>`).join("")}</ul></div>
   ${linkRow(w.links)}`;
}
function vTrack(){
  const keys=Object.keys(TRACKS);
  const list=W.filter(pass);
  const pick=`<div class="track-pick" role="group" aria-label="트랙 선택">${keys.map(k=>`<button class="seg" type="button" data-track="${k}" aria-pressed="${state.track===k}">${TRACKS[k].name}</button>`).join("")}</div>`;
  const T=TRACKS[state.track];
  const rows=list.map(w=>{const ss=w.sec.filter(s=>s[0]===state.track);
    return `<div class="li"><div><span class="wcode">${code(w.w)}</span><div class="dates" style="margin-top:4px">${fmt(w)}</div></div><div class="lt">${hl(w.t)}<small>${ss.map(s=>esc(s[1])).join(" · ")||"—"}</small></div>${ss.length?`<p>${ss.map(s=>hl(s[2])).join("<br><br>")}</p>`:`<p class="gap">이 주에는 해당 트랙 블록이 없습니다.</p>`}</div>`}).join("");
  return `<div>${secH(T.name,T.desc)}${pick}<div class="lane">${rows||`<div class="empty">조건에 맞는 주차가 없습니다.</div>`}</div></div>`;
}

function vOutputs(){
  const list=W.filter(pass);
  return `<div>
    ${secH("주차별 산출물","‘남길 것’ 모음")}
    <div class="tscroll"><table class="otable"><thead><tr><th>주차</th><th>상태</th><th>주제</th><th>남길 것</th><th>태그</th></tr></thead><tbody>
    ${list.map(w=>`<tr${w.w===curW?' style="outline:2px solid var(--fg)"':""}><td class="t"><button class="x" type="button" data-w="${w.w}">${code(w.w)}</button><div class="dates" style="margin-top:4px">${fmt(w)}</div></td><td>${stPill(w)}</td><td>${hl(w.t)}</td><td><ul>${w.out.map(o=>`<li>${hl(o)}</li>`).join("")}</ul></td><td>${tagRow(w)}</td></tr>`).join("")||`<tr><td colspan="5" class="empty">조건에 맞는 주차가 없습니다.</td></tr>`}
    </tbody></table></div>
  </div>`;
}

function table(head,rows,first){return `<div class="tscroll"><table class="otable"><thead><tr>${head.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td>${first&&!i?`<b style="font-weight:500">${hl(c)}</b>`:hl(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
function resCard(h3,p,links){return `<div class="rule"><h3>${h3}</h3><p>${p}</p>${links?`<div class="links" style="margin-top:8px">${links.map(l=>`<a href="${l[1]}" target="_blank" rel="noopener">${l[0]}</a>`).join("")}</div>`:""}</div>`}
function vRoutine(){
  return NOTES.map(n=>`<div>${secH(esc(n.title),esc(n.note||""))}
    ${n.table?table(n.table.head,n.table.rows,!!n.table.first):""}
    ${(n.cards||[]).length?`<div class="res">${n.cards.map(c=>resCard(esc(c.title),esc(c.text),(c.links||[]).map(l=>[esc(l[0]),esc(l[1])]))).join("")}</div>`:""}
    ${(n.items||[]).length?`<ul class="check">${n.items.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}
    ${n.text?`<p class="lead" style="margin-top:12px;font-size:13px">${esc(n.text)}</p>`:""}</div>`).join("")||`<div class="empty">config의 notes에 메모·자료를 추가하면 여기에 표시됩니다.</div>`;
}
