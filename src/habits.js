/* ---------- 습관 트래커 (연·월·주 잔디) ---------- */
const HPAL=["#F5B5C8","#B5D8F5","#B8E6C1","#FBE3A4","#D5C3F5","#F9CBA6","#A8E3E0","#E3C8B8","#F2B8E4","#C9DDA3","#B9C6F2","#F2D0B5"];
const HAB=(CONFIG.habits||[]).map((h,i)=>({key:String(h.key),name:h.name,color:/^#[0-9a-f]{6}$/i.test(h.color||"")?h.color:HPAL[i%HPAL.length],track:TRACKS[h.track]?h.track:""}));
const HABK=Object.fromEntries(HAB.map(h=>[h.key,h]));
const HCOLKEY="doto.habcolors",isHex=c=>/^#[0-9a-f]{6}$/i.test(c||"");
HAB.forEach(h=>h.def=h.color);
try{const o=JSON.parse(localStorage.getItem(HCOLKEY)||"{}");HAB.forEach(h=>{if(isHex(o[h.key]))h.color=o[h.key].toLowerCase()})}catch(_){}
function setHabColor(k,c){const h=HABK[k];if(!h)return;h.color=isHex(c)?c.toLowerCase():h.def;
  try{const o=JSON.parse(localStorage.getItem(HCOLKEY)||"{}");if(h.color===h.def)delete o[k];else o[k]=h.color;localStorage.setItem(HCOLKEY,JSON.stringify(o))}catch(_){toast("색을 저장하지 못했습니다")}update()}
const HNAME=Object.fromEntries(HAB.map(h=>[h.name,h.key]));
const HDS=NOTION.habitDataSourceId||"",HVIEW=NOTION.habitViewUrl||"",HLKEY="doto.habits";
let HDATA=Object.fromEntries(HAB.map(h=>[h.key,{}])),hPend=0,habitsAt=0,habitsMsg="";
const hNotion=()=>!!(mcpRef&&HDS&&HVIEW);
/* habit.track 이 있으면, 그 트랙의 데일리 할 일이 그 날 하나라도 완료(✓)된 날은 자동으로 체크된 것으로 친다 (저장하지 않고 화면에서 계산) */
const hManual=k=>Object.keys(HDATA[k]).filter(d=>HDATA[k][d].on).sort();
const hAuto=(k,d)=>{const t=HABK[k]?.track;if(!t)return false;const w=dayWeek(d);return !!w&&(w.days[d]?.items||[]).some(i=>i.t===t&&i.d)};
const hAutoDates=k=>{const t=HABK[k]?.track;if(!t)return [];return W.flatMap(w=>Object.keys(w.days).filter(d=>w.days[d].items.some(i=>i.t===t&&i.d)))};
const hDates=k=>[...new Set([...hManual(k),...hAutoDates(k)])].sort();
const hOn=(k,d)=>!!HDATA[k]?.[d]?.on||hAuto(k,d);
const mon=d=>addDays(d,-((d.getDay()+6)%7));
Object.assign(state,{hPick:null,hMode:(()=>{try{const v=localStorage.getItem("doto.hmode");return ["year","month","week"].includes(v)?v:"year"}catch(_){return "year"}})(),hy:today.getFullYear(),hm:today.getMonth()+1,hw:iso(mon(today))});
function hSaveLocal(){try{const o={};HAB.forEach(h=>o[h.key]=hManual(h.key));localStorage.setItem(HLKEY,JSON.stringify(o));return true}catch(_){return false}}
function hLoadLocal(){let o=null;try{o=JSON.parse(localStorage.getItem(HLKEY)||"null")}catch(_){}
  if(!o&&CONFIG.habitDemo){o={};HAB.forEach((h,i)=>{o[h.key]=[];for(let n=0;n<340;n++){const d=addDays(today,-n),x=Math.sin(n*12.9898+i*78.233)*43758.5453,r=x-Math.floor(x),wave=(Math.sin(n/8+i*2.1)+1)/2,we=(d.getDay()===0||d.getDay()===6)?.75:1;if(r<(.18+.62*wave)*(1-i*.06)*we)o[h.key].push(iso(d))}})}
  if(!o)return;HAB.forEach(h=>{HDATA[h.key]={};(o[h.key]||[]).forEach(d=>HDATA[h.key][d]={on:true})})}
async function loadHabits(){if(!hNotion()||hPend)return;
  try{let cur=null;const rows=[];
    for(let i=0;i<60;i++){const r=await mcpRef.callTool(SERVER,TOOL,{data:{mode:"view",view_url:HVIEW,page_size:100,...(cur?{start_cursor:cur}:{})}},{cache:false});let p=r?.payload;if(typeof p==="string")p=JSON.parse(p);rows.push(...(p?.results||[]));if(!p?.has_more||!p.next_cursor)break;cur=p.next_cursor}
    if(hPend)return;const D=Object.fromEntries(HAB.map(h=>[h.key,{}]));
    for(const r of rows){const k=HNAME[unmd(r["습관"])],d=String(r["date:날짜:start"]||"").slice(0,10);if(!k||!d)continue;const on=r["완료"]==="__YES__",c=D[k][d];if(!c||(on&&!c.on))D[k][d]={id:String(r.url||"").split("?")[0],on}}
    HDATA=D;habitsAt=Date.now();habitsMsg=`노션 「습관 기록」과 동기화 · ${stamp(habitsAt)}`;if(!busy())update();
  }catch(e){habitsAt=Date.now();habitsMsg="노션 「습관 기록」을 읽지 못했습니다"+(e?.code?` (${e.code})`:"");if(view==="habit")update()}}
async function hToggle(k,d){
  const h=HAB.find(x=>x.key===k);if(!h)return;const c=HDATA[k][d]||(HDATA[k][d]={on:false});
  if(c.saving){toast("저장 중입니다. 잠시 후 다시 눌러 주세요.");return}
  if(!c.on&&hAuto(k,d)){toast(`「${tname(h.track)}」 할 일을 완료해서 자동으로 체크된 날입니다. 할 일 체크를 풀면 사라져요.`);return}
  const next=!c.on;
  if(!hNotion()){c.on=next;if(!hSaveLocal()){c.on=!next;toast("저장하지 못했습니다")}else if(mcpRef)toast("습관 DB가 설정되지 않아 이 브라우저에만 저장했습니다");update();return}
  c.on=next;c.saving=true;hPend++;update();
  try{
    if(c.id)await upd(c.id,{"완료":next?"__YES__":"__NO__"});
    else if(next){const r=await mcpRef.callTool(SERVER,"notion-create-pages",{parent:{type:"data_source_id",data_source_id:HDS},pages:[{properties:{"습관":mdEsc(h.name),"완료":"__YES__","date:날짜:start":d,"date:날짜:is_datetime":0}}],allow_async:false});
      let p=r?.payload;if(typeof p==="string"){try{p=JSON.parse(p)}catch(_){}}const pg=p?.pages?.[0];if(!pg||!(pg.url||pg.id))throw {code:"unknown"};c.id=String(pg.url||pg.id).split("?")[0]}
  }catch(e){c.on=!next;toast(errMsg(e))}
  finally{c.saving=false;hPend--;update()}}
function hWeekDays(w){const r=[];for(let d=dt(w.s);iso(d)<=w.e&&r.length<7;d=addDays(d,1))r.push(d);return r}
function hWeekMini(w){if(!HAB.length)return "";const days=hWeekDays(w);
  return `<div class="hwm"><span class="eyebrow">습관</span>${HAB.map(h=>{const n=days.filter(d=>hOn(h.key,iso(d))).length;return `<div class="hwr" style="--hc:${h.color}"><span class="hn"><i class="hb-dot"></i>${esc(h.name)}</span><span class="hsq">${days.map(d=>hBtn(h,d,"hq",DOW[(d.getDay()+6)%7])).join("")}</span><span class="hs mono">${n}/${days.length}</span></div>`}).join("")}</div>`}
function weeklyHabitLegend(){
  if(!HAB.length)return "";
  return `<div class="week-habit-key" aria-label="습관 범례"><b>습관</b>${HAB.map(h=>`<span><i style="--hc:${h.color}"></i>${esc(h.name)}</span>`).join("")}</div>`;
}
function hPills(date){
  if(!HAB.length)return "";
  const buttons=HAB.map(h=>{
    const on=hOn(h.key,date),auto=on&&!HDATA[h.key]?.[date]?.on;
    const label=esc(h.name+" · "+date+(auto?" · 할 일 완료로 자동":""));
    return `<button type="button" class="day-habit${auto?" auto":""}" style="--hc:${h.color}" data-hab="${esc(h.key)}|${date}" aria-pressed="${on}" aria-label="${label}" title="${label}">${on?"✓":""}</button>`;
  });
  return `<div class="day-habits">${buttons.join("")}</div>`;
}
function hMonthBoard(Y,M){if(!HAB.length)return "";const days=Array.from({length:new Date(Y,M,0).getDate()},(_,i)=>new Date(Y,M-1,i+1));
  let rows=`<span></span>${days.map(d=>`<span class="day-label">${d.getDate()}</span>`).join("")}<span></span>`;
  HAB.forEach(h=>{const n=days.filter(d=>hOn(h.key,iso(d))).length;rows+=`<span class="hn" style="--hc:${h.color}"><i class="hb-dot"></i>${esc(h.name)}</span>`+days.map(d=>`<span style="--hc:${h.color}">${hBtn(h,d,"hc"+(d.getDay()===1?" week-start":""))}</span>`).join("")+`<span class="hs mono">${n}일</span>`});
  return `<section class="month-habits"><h3>이번 달의 습관</h3><div class="month-habits-scroll"><div class="month-habits-grid" style="--days:${days.length}">${rows}</div></div></section>`}
function hMatrixRows(weeks,dim){return HAB.map(h=>`<div class="rl" style="--hc:${h.color}"><i class="hb-dot" style="margin-right:6px;flex:none"></i>${esc(h.name)}</div>`+weeks.map(w=>{const days=hWeekDays(w),n=days.filter(d=>hOn(h.key,iso(d))).length;return `<button class="mc${dim(w)}" type="button" data-goweek="${w.w}" title="${esc(h.name)} · ${code(w.w)} · ${n}/${days.length}일"><span class="mx-hdays" style="--hc:${h.color}">${days.map(d=>{const s=iso(d),on=hOn(h.key,s),au=on&&!HDATA[h.key]?.[s]?.on;return `<i class="${on?"on":""}${au?" auto":""}"></i>`}).join("")}</span></button>`}).join("")).join("")}
function hStreak(k){const S=new Set(hDates(k));let cur=0,d=today;if(!S.has(iso(d)))d=addDays(d,-1);while(S.has(iso(d))){cur++;d=addDays(d,-1)}
  let best=0,run=0,prev=null;for(const x of [...S].sort()){const t=dt(x);run=prev&&Math.round((t-prev)/864e5)===1?run+1:1;prev=t;if(run>best)best=run}return [cur,best]}
const hHead=(h,sub)=>`<div class="hb-h"><button type="button" class="hb-dot" data-hcolor="${esc(h.key)}" title="색 바꾸기" aria-label="${esc(h.name)} 색 바꾸기"></button><h3>${esc(h.name)}</h3><span class="hb-sub mono">${sub}</span></div>`;
function hBtn(h,d,cls,txt){const s=iso(d),on=hOn(h.key,s),au=on&&!HDATA[h.key]?.[s]?.on;return `<button type="button" class="${cls}${on?" on":""}${au?" auto":""}${s===iso(today)?" t":""}" data-hab="${esc(h.key)}|${s}" aria-pressed="${on}" aria-label="${esc(h.name)} ${s}" title="${esc(h.name)} · ${s}${on?" ✓":""}${au?" (할 일 완료로 자동)":""}">${txt||""}</button>`}
function hYear(h,Y){
  const start=mon(new Date(Y,0,1)),end=addDays(mon(new Date(Y,11,31)),6),cols=[];for(let d=start;d<=end;d=addDays(d,7))cols.push(d);
  let ml="",cells="";
  cols.forEach((c,i)=>{for(let j=0;j<7;j++){const d=addDays(c,j);if(d.getDate()===1&&d.getFullYear()===Y)ml+=`<span style="grid-column:${i+1}/span 3">${d.getMonth()+1}월</span>`;cells+=d.getFullYear()!==Y?`<i class="hc out"></i>`:hBtn(h,d,"hc")}});
  const n=hDates(h.key).filter(x=>x.startsWith(Y+"-")).length,[cur,best]=hStreak(h.key);
  return `<section class="hb-card" style="--hc:${h.color}">${hHead(h,`${Y}년 ${n}일 · 연속 ${cur}일 · 최장 ${best}일`)}<div class="hy-scroll"><div class="hy-box"><div class="hy-wd"><span>월</span><span></span><span>수</span><span></span><span>금</span><span></span><span></span></div><div><div class="hy-m" style="--n:${cols.length}">${ml}</div><div class="hy">${cells}</div></div></div></div></section>`}
function hMonth(h,Y,M){
  const lead=(new Date(Y,M-1,1).getDay()+6)%7,days=new Date(Y,M,0).getDate();let c="",n=0;for(let i=0;i<lead;i++)c+="<i></i>";
  for(let d=1;d<=days;d++){const dd=new Date(Y,M-1,d);if(hOn(h.key,iso(dd)))n++;c+=hBtn(h,dd,"hd",d)}
  return `<section class="hb-card" style="--hc:${h.color}">${hHead(h,`${n}/${days}일`)}<div class="hm-w">${DOW.map(x=>`<span>${x}</span>`).join("")}</div><div class="hm-g">${c}</div></section>`}
function hWeek(){
  const s=dt(state.hw),days=[...Array(7)].map((_,i)=>addDays(s,i));
  let x=`<span></span>`+days.map((d,i)=>`<span class="hh"><b>${DOW[i]}</b>${d.getMonth()+1}/${d.getDate()}</span>`).join("")+`<span></span>`;
  HAB.forEach(h=>{const n=days.filter(d=>hOn(h.key,iso(d))).length;x+=`<span class="hn" style="--hc:${h.color}"><button type="button" class="hb-dot" data-hcolor="${esc(h.key)}" title="색 바꾸기" aria-label="${esc(h.name)} 색 바꾸기"></button>${esc(h.name)}</span>`+days.map(d=>`<span style="--hc:${h.color};display:contents">${hBtn(h,d,"hd","")}</span>`).join("")+`<span class="hs mono">${n}/7</span>`});
  return `<div class="hw-scroll"><div class="hw">${x}</div></div>`}
function vHabitYear(){
  if(!HAB.length && new Set(MONTHS.map(m=>m.y)).size===1)return "";
  const Y=state.hy,selected=state.hDate,visible=HAB.filter(h=>!state.hHidden.has(h.key));
  const annualWeeks=W.filter(w=>monthOf(w.m).y===Y);
  const overview=annualWeeks.length&&annualWeeks.length!==W.length?progressSummary(Y+"년 배정 계획",annualWeeks):"";
  const legend=HAB.map(h=>`<span class="habit-key" style="--hc:${h.color}"><label><input type="checkbox" data-hshow="${esc(h.key)}"${state.hHidden.has(h.key)?"":" checked"}>${esc(h.name)}</label><button type="button" data-hcolor="${esc(h.key)}" aria-label="${esc(h.name)} 색 변경">색 변경</button></span>`).join("");
  const stats=HAB.map(h=>{const [current,best]=hStreak(h.key),days=hDates(h.key).filter(d=>d.startsWith(Y+"-")).length;
    return `<li>${esc(h.name)} · ${Y}년 ${days}일 · 현재 연속 ${current}일 · 최장 ${best}일</li>`}).join("");
  const picker=state.hPick&&HABK[state.hPick],colors=picker?`<div class="hb-pick"><b>${esc(picker.name)} 색</b>${HPAL.map(c=>`<button type="button" class="hsw${c.toLowerCase()===picker.color?" cur":""}" style="--hc:${c}" data-hset="${esc(picker.key)}|${c}" aria-label="${c}"></button>`).join("")}<label class="hcu">직접 고르기<input type="color" value="${picker.color}" data-hcustom="${esc(picker.key)}"></label><button class="x" type="button" data-hset="${esc(picker.key)}|">기본색</button><button class="x" type="button" data-hset="">닫기</button></div>`:"";
  const start=mon(new Date(Y,0,1)),end=new Date(Y,11,31);
  let cells="",labels="";
  for(let week=start,col=1;week<=end;week=addDays(week,7),col++){
    for(let weekday=0;weekday<7;weekday++){
      const date=addDays(week,weekday),key=iso(date);
      if(date.getFullYear()!==Y){cells+="<span></span>";continue}
      if(date.getDate()===1)labels+=`<span style="grid-column:${col}">${date.getMonth()+1}월</span>`;
      const done=visible.filter(h=>hOn(h.key,key));
      cells+=`<button class="grass-day" type="button" data-hdate="${key}" aria-pressed="${selected===key}" title="${key} · ${esc(done.map(h=>h.name).join(", ")||"기록 없음")}">${done.map(h=>`<i style="background:${h.color}" class="${HDATA[h.key]?.[key]?.on?"":"auto"}"></i>`).join("")}</button>`;
    }
  }
  const calendar=`<div class="grass-scroll"><div class="grass-labels">${labels}</div><div class="grass-body"><div class="grass-weekdays">${DOW.map(d=>`<span>${d}</span>`).join("")}</div><div class="grass-grid">${cells}</div></div></div>`;
  const detail=selected?`<div class="year-selected"><b>${selected} 습관</b><div class="hpills" style="margin-top:8px">${HAB.map(h=>{const on=hOn(h.key,selected),au=on&&!HDATA[h.key]?.[selected]?.on;return `<button type="button" class="hpill${on?" on":""}${au?" auto":""}" style="--hc:${h.color}" data-hab="${esc(h.key)}|${selected}" aria-pressed="${on}"><i></i>${esc(h.name)}${au?" · 자동":""}</button>`}).join("")}</div></div>`:`<p class="hb-note">날짜를 선택해 습관을 체크하세요. 색 점 아래 선은 할 일 완료로 자동 기록된 습관입니다.</p>`;
  return `<div><div class="cal-nav"><button class="x" type="button" data-hyear="-1" aria-label="이전 연도">←</button><h2>${Y}년</h2><button class="x" type="button" data-hyear="1" aria-label="다음 연도">→</button><button class="x" type="button" data-hyear="0">올해</button></div>${overview}${HAB.length?`<h3>연간 습관</h3><div class="year-legend">${legend}</div>${colors}${calendar}${detail}<ul>${stats}</ul>`:""}</div>`;
}
function vHabit(){
  const m=state.hMode,Y=state.hy,M=state.hm,ws=dt(state.hw),we=addDays(ws,6);
  const label=m==="year"?`${Y}년`:m==="month"?`${Y}년 ${M}월`:`${ws.getMonth()+1}/${ws.getDate()} – ${we.getMonth()+1}/${we.getDate()}`;
  const seg=[["year","연"],["month","월"],["week","주"]].map(([k,t])=>`<button type="button" data-hmode="${k}" aria-pressed="${m===k}">${t}</button>`).join("");
  const nav=`<div class="cal-nav"><button class="x" type="button" data-hnav="-1" aria-label="이전">←</button><h2>${label}</h2><button class="x" type="button" data-hnav="1" aria-label="다음">→</button><button class="x" type="button" data-hnav="0">오늘</button></div>`;
  const ti=iso(today),chips=HAB.map(h=>`<button type="button" class="hb-chip${hOn(h.key,ti)?" on":""}" style="--hc:${h.color}" data-hab="${esc(h.key)}|${ti}" aria-pressed="${hOn(h.key,ti)}"><i></i>${esc(h.name)}</button>`).join("");
  const note0=hNotion()?(habitsMsg||"노션 「습관 기록」을 불러오는 중…"):(CONFIG.habitDemo?"샘플 기록이 채워져 있어요. 칸을 누르면 이 브라우저에 저장됩니다.":"이 브라우저에만 저장합니다. 노션에 저장하려면 config의 notion.habitDataSourceId · habitViewUrl 을 설정하세요.");
  const note=(HAB.some(h=>h.track)?"할 일 트랙과 연결된 습관은 그 트랙의 데일리 할 일을 완료한 날 자동으로 체크됩니다(칸 아래 진한 선). ":"")+note0;
  const pk=state.hPick&&HABK[state.hPick],picker=pk?`<div class="hb-pick" style="--hc:${pk.color}"><b>${esc(pk.name)} 색</b>${HPAL.map(c=>`<button type="button" class="hsw${c.toLowerCase()===pk.color?" cur":""}" style="--hc:${c}" data-hset="${esc(pk.key)}|${c}" aria-label="${c}"></button>`).join("")}<label class="hcu">직접 고르기<input type="color" value="${pk.color}" data-hcustom="${esc(pk.key)}"></label><button class="x" type="button" data-hset="${esc(pk.key)}|">기본색</button><button class="x" type="button" data-hset="">닫기</button></div>`:"";
  const body=m==="year"?HAB.map(h=>hYear(h,Y)).join(""):m==="month"?`<div class="hb-grid">${HAB.map(h=>hMonth(h,Y,M)).join("")}</div>`:hWeek();
  return `<div><div class="vbar"><div class="segs" role="group" aria-label="보기 범위">${seg}</div>${nav}</div><div class="hb-chips" aria-label="오늘 체크"><span class="eyebrow" style="align-self:center">오늘</span>${chips}</div><p class="hb-note">${esc(note)}</p>${picker}${body}</div>`}
document.addEventListener("change",e=>{const k=e.target.dataset?.hcustom;if(k)setHabColor(k,e.target.value);const show=e.target.dataset?.hshow;if(show){e.target.checked?state.hHidden.delete(show):state.hHidden.add(show);update()}});
document.addEventListener("click",e=>{
  const year=e.target.closest("[data-hyear]");if(year){const n=+year.dataset.hyear;state.hy=n?state.hy+n:today.getFullYear();state.hDate=null;update();return}
  const date=e.target.closest("[data-hdate]");if(date){state.hDate=date.dataset.hdate;update();return}
  const hcl=e.target.closest("[data-hcolor]");if(hcl){state.hPick=state.hPick===hcl.dataset.hcolor?null:hcl.dataset.hcolor;update();return}
  const hst=e.target.closest("[data-hset]");if(hst){const v=hst.dataset.hset;if(!v){state.hPick=null;update();return}const i=v.lastIndexOf("|");setHabColor(v.slice(0,i),v.slice(i+1));return}
  const hc=e.target.closest("[data-hab]");if(hc){const i=hc.dataset.hab.lastIndexOf("|");hToggle(hc.dataset.hab.slice(0,i),hc.dataset.hab.slice(i+1));return}
  const hm=e.target.closest("[data-hmode]");if(hm){state.hMode=hm.dataset.hmode;try{localStorage.setItem("doto.hmode",state.hMode)}catch(_){}update();return}
  const hn=e.target.closest("[data-hnav]");if(hn){const v=+hn.dataset.hnav,m=state.hMode;
    if(!v){state.hy=today.getFullYear();state.hm=today.getMonth()+1;state.hw=iso(mon(today))}
    else if(m==="year")state.hy+=v;
    else if(m==="month"){let y=state.hy,mm=state.hm+v;if(mm<1){mm=12;y--}if(mm>12){mm=1;y++}state.hy=y;state.hm=mm}
    else state.hw=iso(addDays(dt(state.hw),7*v));
    update()}
});
