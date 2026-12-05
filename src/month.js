function matrix(weeks,period=false){
  const tracks=Object.keys(TRACKS).filter(k=>weeks.some(w=>w.items.some(i=>i.t===k)));
  const dim=w=>pass(w)?"":" dim";
  let x=`<div class="rl" style="border-bottom-color:var(--fg)"></div>`;
  MONTHS.forEach(M=>{
    const n=weeks.filter(w=>w.m===M.m).length;
    if(!n)return;
    const title=period?`<button class="timeline-month" data-month-select="${M.m}"><strong>${M.y}년 ${M.m}월 ↗</strong><span>${esc(M.title)}</span></button>`:`${M.m}월`;
    x+=`<div class="mg" style="grid-column:span ${n}">${title}</div>`;
  });
  x+=`<div class="rl" style="border-bottom-color:var(--fg)">주차</div>`+weeks.map(w=>`<button class="mh${w.w===curW?" now":""}${dim(w)}" type="button" data-goweek="${w.w}" title="${esc(code(w.w)+" · "+fmt(w)+" · "+w.t)}">${w.w<0?"D"+(w.w+NPRE+1):pad(w.w)}</button>`).join("");
  x+=`<div class="rl">마감·일정</div>`+weeks.map(w=>{const ev=weekEvents(w);return `<div class="ev${dim(w)}"${ev.length?` title="${esc(ev.map(([d,e])=>`${d.getMonth()+1}/${d.getDate()} ${e[0]}`).join(", "))}"`:""}>${ev.some(e=>e[1][1])?"<b></b>":ev.length?"<s></s>":""}</div>`}).join("");
  tracks.forEach(k=>{x+=`<div class="rl">${TRACKS[k].name}</div>`+weeks.map(w=>{const a=w.items.filter(i=>i.t===k);if(!a.length)return `<div class="${dim(w).trim()}"></div>`;const n=a.filter(i=>i.d).length;
    return `<button class="mc${dim(w)}" type="button" data-goweek="${w.w}" title="${esc(`${code(w.w)} · ${TRACKS[k].name} · ${n}/${a.length} 완료\n`+a.map(i=>(i.d?"✓ ":"· ")+i.x).join("\n"))}"><i class="cell" style="--p:${n/a.length*100}%"></i></button>`}).join("")});
  if(period)x+=hMatrixRows(weeks,dim);
  x+=`<div class="rl" style="font-weight:700">전체</div>`+weeks.map(w=>{const [n,t]=prog(w);return `<button class="mc${dim(w)}" type="button" data-goweek="${w.w}" title="${code(w.w)} · ${n}/${t} 완료"><i class="cell" style="--p:${t?n/t*100:0}%"></i></button>`}).join("");
  return `<div class="mx-wrap"><div class="mx" style="grid-template-columns:110px repeat(${weeks.length},minmax(72px,1fr))">${x}</div></div>`;
}
function eventText(entries){
  return entries.map(([date,event])=>md(date)+" "+esc(event[0])).join(" · ")
}
function progressSummary(label,weeks){
  const items=weeks.flatMap(w=>w.items),done=items.filter(i=>i.d).length;
  return `<section class="plan-progress"><h3>${esc(label)}</h3><strong>${items.length?Math.round(done*100/items.length)+"%":"—"}</strong>${pbar(done,items.length)}<span>주차 완료 ${weeks.filter(w=>w.status==="완료").length}/${weeks.length}</span><span>산출물 ${weeks.reduce((n,w)=>n+w.out.filter(o=>w.done.includes(o)).length,0)}/${weeks.reduce((n,w)=>n+w.out.length,0)}</span></section>`
}
function monthWeekRow(w){
  const open=state.monthOpen.has(w.w);
  const events=eventText(Object.entries(EVENTS).filter(([d])=>d>=w.s&&d<=w.e).sort());
  return `<section class="month-week${pass(w)?"":" dim"}" data-dropweek="${w.w}"><div class="agenda"><span class="dates">${code(w.w)}<br>${fmt(w)}</span><div><button class="agenda-title" data-goweek="${w.w}">${hl(w.t)}</button><small>${Object.keys(TRACKS).map(k=>{const a=w.items.filter(i=>i.t===k);return a.length?esc(tname(k))+" "+a.filter(i=>i.d).length+"/"+a.length:""}).filter(Boolean).join(" · ")}</small>${events?`<small>${events}</small>`:""}</div>${pbar(...prog(w))}<button class="x" data-month-open="${w.w}" aria-label="${esc(w.t)} 할 일" aria-expanded="${open}">${open?"접기":"할 일 보기"}</button></div>${open?`<div class="month-detail">${checklist(w)}</div>`:""}</section>`;
}
function monthOverview(M){
  const weeks=W.filter(w=>w.m===M.m&&pass(w)),items=weeks.flatMap(w=>w.items);
  return `<button type="button" class="period-entry" data-period="${M.m}" aria-pressed="${state.cm===M.m}"><span class="period-date">${M.y}<b>${M.m}월</b></span><span class="period-text"><strong>${esc(M.title)}</strong>${pbar(items.filter(t=>t.d).length,items.length)}</span></button>`;
}
function viewChoices(key,choices,selected){
  return `<div class="segs" role="group" aria-label="보기 선택">${choices.map(([value,label])=>`<button type="button" data-${key}="${value}" aria-pressed="${value===selected}">${label}</button>`).join("")}</div>`;
}
function monthWorkspace(months){
  const month=months.find(m=>m.m===state.cm)||months[0];
  state.cm=month.m;
  const weeks=W.filter(w=>w.m===month.m&&pass(w));
  const choices=[["plan","주차 계획"],["tracks","트랙 진행"],...(HAB.length?[["habit","습관 체크"]]:[])];
  const lens=state.monthLens||"plan";
  const body=lens==="habit"?hMonthBoard(month.y,month.m):lens==="tracks"?matrix(weeks):weeks.map(monthWeekRow).join("");
  return `<div class="period-layout"><nav class="period-index" aria-label="계획 월">${months.map(monthOverview).join("")}</nav><section class="period-detail"><header class="month-brief"><small>${month.y}년 ${month.m}월</small><h2>${esc(month.title)}</h2><p>${esc(month.goal)}</p></header>${progressSummary("월 진행",weeks)}${viewChoices("month-lens",choices,lens)}<div class="lens-body">${body}</div></section></div>`;
}
function roadmap(months){
  const weeks=W.filter(w=>pass(w));
  const todayKey=iso(today);
  const events=Object.entries(EVENTS).map(([day,[name,deadline]])=>({day,name,deadline}));
  const dl=CONFIG.deadline;
  if(dl&&!events.some(e=>e.day===dl.date&&e.name===dl.label))events.push({day:dl.date,name:dl.label,deadline:true});
  const visibleEvents=events.filter(e=>weeks.some(w=>e.day>=w.s&&e.day<=w.e)).sort((a,b)=>a.day.localeCompare(b.day));
  const upcoming=visibleEvents.filter(e=>e.day>=todayKey);
  const target=upcoming.find(e=>e.deadline)||upcoming[0];
  const current=weeks.find(w=>w.s<=todayKey&&todayKey<=w.e)||weeks.find(w=>w.e>=todayKey)||weeks[weeks.length-1];
  const agenda=visibleEvents.map(e=>{const w=weeks.find(w=>w.s<=e.day&&e.day<=w.e);
    return `<li><time>${md(e.day)}</time><span>${e.deadline?"●":"○"} ${esc(e.name)}</span><button class="x" data-goweek="${w.w}">${code(w.w)} ↗</button></li>`}).join("");
  return `<header class="atlas-head"><div><small>${months[0].y}.${pad(months[0].m)} — ${months.at(-1).y}.${pad(months.at(-1).m)}</small><h2>계획 시간표</h2></div><div>${target?`<small>${target.deadline?"다음 마감":"다음 일정"}</small><b>${md(target.day)} · ${esc(target.name)}</b>`:""}</div><button class="x" data-goweek="${current.w}">${code(current.w)} 주간 계획 ↗</button></header>
    ${matrix(weeks,true)}<p class="cal-note">월 제목을 누르면 월 계획으로, 주차와 트랙 칸을 누르면 해당 주로 이동합니다. ● 마감　○ 일정</p>
    ${CONFIG.matrixNote?`<p class="cal-note">${esc(CONFIG.matrixNote)}</p>`:""}
    ${agenda?`<details class="atlas-events"><summary>마감·일정 ${visibleEvents.length}건</summary><ul>${agenda}</ul></details>`:""}`;
}
function vMonth(){
  if(!MORDER.includes(state.cm))state.cm=defaultMonth();
  const bar=viewChoices("mode",[["m:one","한 달"],["m:all","전체 월"]],"m:"+state.mMode);
  const months=MONTHS.filter(m=>W.some(w=>w.m===m.m&&pass(w)));
  let content;
  if(state.mMode==="all"){
    const lens=state.overviewLens||"road";
    const choices=[["road","계획 흐름"],...(HAB.length?[["habits","연간 기록"]]:[])];
    content=`${progressSummary("계획 전체",W)}${choices.length>1?viewChoices("overview-lens",choices,lens):""}<div class="lens-body">${lens==="habits"&&HAB.length?vHabitYear():months.length?roadmap(months):"조건에 맞는 주차가 없습니다."}</div>`;
  }else content=months.length?monthWorkspace(months):"조건에 맞는 주차가 없습니다.";
  return `<div><div class="vbar">${bar}</div>${content}</div>`;
}
