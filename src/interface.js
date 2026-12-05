
const VIEWS={overview:vOverview,month:vMonth,week:vWeek,track:vTrack,outputs:vOutputs,habit:vHabit,routine:vRoutine};
if(!OV)document.querySelector('#tabs a[href="#overview"]').remove();
if(!NOTES.length)document.querySelector('#tabs a[href="#routine"]').remove();
if(!HAB.length)document.querySelector('#tabs a[href="#habit"]')?.remove();
const HOME=OV?"overview":"week";
const FILTERED=new Set(["month","week","track","outputs"]);
let view=OV?"overview":"week";

function update(){
  renderFilters();renderStrip();
  const grassScroll=$(".grass-scroll")?.scrollLeft||0;
  const el=$("#v-"+view),scroll=el.querySelector(".weekly-scroll")?.scrollLeft||0,dscroll=el.querySelector(".daily-scroll")?.scrollLeft||0;el.innerHTML=VIEWS[view]();
  el.querySelectorAll(".weekly-tasks>.grp:not(.addall)").forEach(g=>{const list=g.querySelector(".ck");if(!list)return;
    g.style.width=Math.max(list.offsetWidth,list.scrollWidth)+"px";
    const header=g.querySelector(".gl"),name=header.firstChild.textContent;
    header.classList.add("track-columns");
    for(let left=list.offsetWidth+16;left<list.scrollWidth;left+=list.offsetWidth+16){
      const label=document.createElement("small");label.textContent=name+" (계속)";label.style.left=left+"px";header.appendChild(label)
    }});
  const grass=el.querySelector(".grass-scroll");if(grass)grass.scrollLeft=grassScroll;
  const weekly=el.querySelector(".weekly-scroll");if(weekly)weekly.scrollLeft=scroll;
  const daily=el.querySelector(".daily-scroll");if(daily&&state.cw===lastCw)daily.scrollLeft=dscroll;lastCw=state.cw;
}
var lastCw=null;
function route(){
  let h=location.hash.replace("#","");
  if(h==="habit"&&HAB.length){h="month";state.mMode="all";state.overviewLens="habits"}
  view=(VIEWS[h]&&(h!=="overview"||OV)&&(h!=="routine"||NOTES.length)&&(h!=="habit"||HAB.length))?h:HOME;
  document.querySelectorAll("#tabs a").forEach(a=>a.setAttribute("aria-current",a.getAttribute("href")==="#"+view?"page":"false"));
  Object.keys(VIEWS).forEach(k=>$("#v-"+k).hidden=k!==view);
  $("#filters").hidden=!FILTERED.has(view);
  update();
}
window.addEventListener("hashchange",route);

document.addEventListener("change",e=>{
  const d=e.target.dataset||{};
  if(d.done){const w=wkOf(+d.done);setOutput(w,w.out[+e.target.value],e.target.checked);return}
  if(e.target.id==="weekPick"){state.cw=+e.target.value;update()}});
document.addEventListener("click",e=>{
  if(state.menu&&!e.target.closest(".imenu,[data-itmenu]")){state.menu=null;update()}
  const ck=e.target.closest("[data-itck]");if(ck){const [it]=findItem(ck.dataset.itck);if(it)setMark(it,it.d?"half":it.h?"":"done");return}
  const de=e.target.closest("[data-dexpand]");if(de){const k=de.dataset.dexpand;state.dayExpanded.has(k)?state.dayExpanded.delete(k):state.dayExpanded.add(k);update();return}
  const fb=e.target.closest("[data-fold]");if(fb&&!(e.metaKey||e.ctrlKey||e.shiftKey)){const k=fb.dataset.fold;state.fold.has(k)?state.fold.delete(k):state.fold.add(k);update();return}
  const isb=e.target.closest("[data-itsub]");if(isb){const [par]=findItem(isb.dataset.itsub);if(par&&noId(par))return;state.addSub=isb.dataset.itsub;state.fold.delete(state.addSub);state.menu=null;state.addAt=null;state.editItem=null;state.confirmDel=null;update();$("[data-isub]")?.focus();return}
  const ie=e.target.closest("[data-itedit]");if(ie){state.editItem=ie.dataset.itedit;state.menu=null;state.addAt=null;state.confirmDel=null;update();const x=$(".ie");if(x){x.focus();x.select()}return}
  const im=e.target.closest("[data-itmenu]");if(im){state.menu=im.dataset.itmenu;state.confirmDel=null;update();$(".imenu .ic")?.focus();return}
  const idl=e.target.closest("[data-itdel]");if(idl){state.menu=null;state.confirmDel=idl.dataset.itdel;update();return}
  if(e.target.closest("[data-itclose]")){state.menu=null;update();return}
  const dy=e.target.closest("[data-delyes]");if(dy){const k=dy.dataset.delyes;state.confirmDel=null;deleteItem(k);return}
  if(e.target.closest("[data-delno]")){state.confirmDel=null;update();return}
  const aa=e.target.closest("[data-addat]");if(aa){state.addAt=aa.dataset.addat;state.editItem=null;state.menu=null;update();$(".ia")?.focus();return}
  const mo=e.target.closest("[data-month-open]");if(mo){const n=+mo.dataset.monthOpen;state.monthOpen.has(n)?state.monthOpen.delete(n):state.monthOpen.add(n);update();return}
  const lensButton=e.target.closest("[data-month-lens],[data-overview-lens]");
  if(lensButton){
    if(lensButton.dataset.monthLens)state.monthLens=lensButton.dataset.monthLens;
    else state.overviewLens=lensButton.dataset.overviewLens;
    update();return;
  }
  const period=e.target.closest("[data-period]");
  if(period){
    state.cm=Number(period.dataset.period);
    update();
    const panel=$(".period-detail");
    if(panel&&window.matchMedia("(max-width:880px)").matches)panel.scrollIntoView({block:"start"});
    return;
  }
  const ms=e.target.closest("[data-month-select]");if(ms){state.cm=+ms.dataset.monthSelect;state.monthLens="plan";state.mMode="one";update();return}
  const gw=e.target.closest("[data-goweek]");if(gw){goWeek(+gw.dataset.goweek);return}
  const ew=e.target.closest("[data-editw]");if(ew){const n=+ew.dataset.editw;openWeek(n);if(mcpRef&&wkOf(n).url)editWeek(n);return}
  const lg=e.target.closest("[data-log]");if(lg){state.logEdit=lg.dataset.log;update();$("#logTa")?.focus();return}
  if(e.target.closest("[data-logcancel]")){state.logEdit=null;update();return}
  const ls=e.target.closest("[data-logsave]");if(ls){const [n,k]=ls.dataset.logsave.split("|"),w=wkOf(+n),v=$("#logTa").value.replace(/\r/g,"").trim();state.logEdit=null;setNote(w,k,v);return}
  const nav=e.target.closest("[data-nav]");
  if(nav){const v=nav.dataset.nav;if(v==="")return;if(view==="month")state.cm=+v;else state.cw=+v;update();return}
  const md_=e.target.closest("[data-mode]");if(md_){const [k,v]=md_.dataset.mode.split(":");state[k+"Mode"]=v;try{localStorage.setItem("plan.modes",JSON.stringify({m:state.mMode,w:state.wMode}))}catch(_){}update();return}
  const c=e.target.closest("[data-w]");if(c){openWeek(+c.dataset.w);return}
  const t=e.target.closest("[data-track]");if(t){state.track=t.dataset.track;try{localStorage.setItem("plan.track",state.track)}catch(_){ }update()}
});

/* ---------- dialog ---------- */
const dlg=$("#dlg");let dlgW=W[0].w;
function openWeek(n){
  dlgW=n;const i=W.findIndex(w=>w.w===n),w=W[i];
  $("#dlgCode").textContent=code(w.w);$("#dlgDates").textContent=`${w.s.slice(0,4)} · ${fmt(w)}`;
  $("#dlgBody").innerHTML=`<div><div class="eyebrow">${w.m}월 · ${esc(monthOf(w.m).title)}</div><h2 id="dlgTitle" style="font-size:20px;margin-top:4px">${esc(w.t)}</h2><div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center">${stPill(w)}${tagRow(w)}</div><div class="links" style="margin-top:8px;align-items:center">${w.url&&mcpRef?`<button class="x" type="button" id="dlgEdit">수정</button><a href="${esc(w.url)}" target="_blank" rel="noopener">노션에서 열기</a>`:`<span style="color:var(--muted)">노션이 연결된 상태에서만 수정할 수 있습니다.</span>`}</div></div>${weekBody(w)}`;
  $("#dlgPrev").disabled=i===0;$("#dlgNext").disabled=i===W.length-1;
  editing=false;
  const eb=$("#dlgEdit");if(eb)eb.onclick=()=>editWeek(n);
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
/* ---------- edit → Notion ---------- */
let editing=false,saving=false;
const mdEsc=s=>s.replace(/[\\*_~`\[\]<>]/g,"\\$&");
function formValues(w){
  const v={"주제":w.t,"상태":w.status,"메모":w.memo,"남길 것":w.out.join("\n")};
  for(const [k,c] of COLS)v[c]=w.sec.filter(s=>s[0]===k).map(s=>s[2]).join("\n\n");
  return v;
}
function toProp(w,col,val){
  if(col==="상태")return val;
  const hit=COLS.find(c=>c[1]===col);
  if(!hit)return mdEsc(val);
  if(!val)return "";
  const s=w.sec.find(x=>x[0]===hit[0]);
  return mdEsc(`[${s?s[1]:TRACKS[hit[0]].name}] ${val}`);
}
function editWeek(n){
  const w=W.find(x=>x.w===n),before=formValues(w);
  editing=true;
  const rowsFor=t=>Math.min(10,Math.max(2,Math.ceil(t.length/55)+t.split("\n").length-1));
  const area=(c,label)=>`<label>${label}<textarea name="${c}" rows="${rowsFor(before[c])}">${esc(before[c])}</textarea></label>`;
  $("#dlgBody").innerHTML=`<form class="form" id="editForm">
    <h2 id="dlgTitle" style="font-size:18px">${code(w.w)} 수정</h2>
    <label>주제<input name="주제" required value="${esc(before["주제"])}"></label>
    <label>상태<select name="상태">${STATUSES.map(s=>`<option${s===before["상태"]?" selected":""}>${s}</option>`).join("")}</select></label>
    ${area("메모","메모")}${area("남길 것","남길 것 (한 줄에 하나)")}
    <div class="actions"><button class="x" type="submit">노션에 저장</button><button class="x" type="button" id="editCancel">취소</button><span class="msg" id="editMsg" role="status"></span></div>
  </form>`;
  $("#editCancel").onclick=()=>{if(!saving)openWeek(n)};
  $("#editForm").onsubmit=async e=>{
    e.preventDefault();if(saving)return;
    const f=new FormData(e.target),props={};
    for(const c of ["주제","상태","메모","남길 것"]){const val=String(f.get(c)??"").replace(/\r/g,"").trim();if(val!==String(before[c]).trim())props[c]=toProp(w,c,val)}
    const msg=$("#editMsg");
    if(!Object.keys(props).length){openWeek(n);return}
    saving=true;msg.textContent="저장 중…";
    try{
      await mcpRef.callTool(SERVER,"notion-update-page",{page_id:w.url,command:"update_properties",properties:props});
    }catch(err){
      saving=false;
      const c=err?.code;
      msg.textContent=c==="approval_required"?"노션 쓰기를 허용해야 저장됩니다. 다시 눌러 허용해 주세요."
        :c==="needs_reauth"||c==="server_not_connected"||c==="selection_required"?"claude.ai 설정 → 커넥터에서 Notion 연결을 확인하세요. 저장되지 않았습니다."
        :c==="not_in_manifest"||c==="blocked_by_policy"?"이 화면에서는 노션 쓰기가 허용되지 않아 저장되지 않았습니다."
        :c==="tool_error"?"저장 실패: "+String(err.message||"").slice(0,160)
        :"저장 여부를 확인하지 못했습니다. 노션에서 확인한 뒤 다시 시도하세요.";
      return;
    }
    saving=false;
    if(editing&&dlgW===n){editing=false}
    await loadOnce();
    if(dlg.open&&dlgW===n)openWeek(n);
  };
}
dlg.addEventListener("cancel",e=>{if(editing){e.preventDefault();if(!saving)openWeek(dlgW)}});

$("#dlgClose").onclick=()=>{if(!saving){editing=false;dlg.close()}};
$("#dlgPrev").onclick=()=>!editing&&dlgW>W[0].w&&openWeek(dlgW-1);
$("#dlgNext").onclick=()=>!editing&&dlgW<W[W.length-1].w&&openWeek(dlgW+1);
dlg.addEventListener("click",e=>{if(e.target===dlg&&!editing)dlg.close()});
dlg.addEventListener("keydown",e=>{if(editing)return;if(e.key==="ArrowLeft")$("#dlgPrev").click();if(e.key==="ArrowRight")$("#dlgNext").click()});

