function dayBox(w,d){
  const k=iso(d),ev=EVENTS[k],day=w.days[k]||{items:[],note:""},ed=state.logEdit===w.w+"|"+k,we=d.getDay()===0||d.getDay()===6;
  return `<div class="dbox${we?" we":""}${k===iso(today)?" t":""}" data-dropday="${w.w}|${k}"><div class="dh"><b>${d.getMonth()+1}/${d.getDate()}</b><i>${DOW[(d.getDay()+6)%7]}</i>${ev?`<span class="ev${ev[1]?" k":""}">${esc(ev[0])}</span>`:""}</div>
    ${hPills(k)}
    ${day.items.length?`<ul class="ck">${day.items.map(it=>itemLi(w,it,true)).join("")}</ul>`:`<div class="hint">할 일을 끌어 놓으면 복사됩니다</div>`}
    ${addRow(w,"@"+k)}
    ${ed?`<textarea id="logTa" aria-label="${d.getMonth()+1}/${d.getDate()} 메모">${esc(day.note)}</textarea><div class="acts"><button class="x" type="button" data-logsave="${w.w}|${k}">저장</button><button class="x" type="button" data-logcancel>취소</button></div>`
      :`<button class="note${day.note?"":" blank"}" type="button" data-log="${w.w}|${k}">${day.note?esc(day.note):"+ 메모"}</button>`}</div>`;
}
function vWeek(){
  const list=W.filter(pass);
  if(!list.length)return `<div class="empty">조건에 맞는 주차가 없습니다.</div>`;
  const w=list.find(x=>x.w===state.cw)||list.find(x=>x.w===curW)||list[0];state.cw=w.w;
  const i=list.indexOf(w),pv=i>0?list[i-1]:null,nx=i<list.length-1?list[i+1]:null,[n,t]=prog(w),s=mon(dt(w.s));
  const arrow=(x,l,a)=>`<button class="x" type="button" data-nav="${x?x.w:""}"${x?` data-dropweek="${x.w}"`:" disabled"} aria-label="${a}">${l}</button>`;
  const pick=`<select class="sel" id="weekPick" aria-label="주차 선택">${list.map(x=>`<option value="${x.w}"${x===w?" selected":""}>${code(x.w)} · ${fmt(x)} · ${esc(x.t)}</option>`).join("")}</select>`;
  return `<div><div class="cal-nav">${arrow(pv,"←","이전 주")}<h2>${code(w.w)} <span class="dates">${w.s.slice(0,4)} · ${fmt(w)}</span></h2>${arrow(nx,"→","다음 주")}${pick}</div>
  <p class="cal-note" style="margin:-4px 0 18px">위 할 일을 아래 날짜에 끌어 놓으면 복사됩니다. 데일리 항목은 다른 날짜로 이동할 수 있고, 완료·수정은 원본과 연결됩니다. ⋯ 를 누르면 수정·삭제 아이콘이 나오고, 끌면서 칸 가장자리로 가면 옆으로 스크롤됩니다.</p>
  <div class="wsplit">
    <section class="pane" aria-label="주차"><div class="ph"><span class="eyebrow">주차</span><h3>${hl(w.t)}</h3>${stPill(w)}${pbar(n,t)}<button class="x" type="button" data-editw="${w.w}">주차 정보 수정</button></div>
      <section aria-label="주간 메모"><h4 class="sub">주간 메모</h4><div class="memo">${w.memo?hl(w.memo):"등록된 메모가 없습니다."}</div></section>
      <div class="weekly-scroll" tabindex="0" aria-label="주간 계획 가로 스크롤"><div class="weekly-tasks">${checklist(w)}</div></div>
      <details><summary>남길 것 · ${w.out.filter(o=>w.done.includes(o)).length}/${w.out.length}</summary><ul class="ck">${w.out.map((o,j)=>`<li><label><input type="checkbox" data-done="${w.w}" value="${j}"${w.done.includes(o)?" checked":""}><span>${hl(o)}</span></label></li>`).join("")}</ul><div class="wfoot">${tagRow(w)}${linkRow(w.links)}</div></details>
    </section>
    <section class="pane" aria-label="데일리"><div class="ph"><span class="eyebrow">데일리</span><h3>${fmt(w)}</h3></div>
      ${weeklyHabitLegend()}
      <div class="daily-scroll"><div class="dlist">${DOW.map((name,k)=>{const d=addDays(s,k),key=iso(d);return key<w.s||key>w.e?`<div class="dbox outside"><div class="dh"><b>${d.getMonth()+1}/${d.getDate()}</b><i>${name}</i></div><span class="hint">계획 기간 밖</span></div>`:dayBox(w,d)}).join("")}</div></div>
    </section>
  </div></div>`;
}

