"use strict";
function createPlanner({$,btn,esc,media,link,showModal,modalTitle,dlg,toast,write,read,persistent,setFragment,navigate}){
  const M=World,A=WorldArt,T=WorldLang,W=WikiLang.word;
  const groups={terrain:[0,1,2,3],buildings:[4,5,6,7,18,19],nature:[8,9,10,11],decor:[12,13,14,15,16,17,20]};
  let b=read(),past=[],future=[],preview=null,group="buildings",tool="move",chosen=-1,stamp=null,brush=1,grid=true,zoom=1,drag=null,rate=4;
  const main=()=>$("#world-page");
  const board=()=>$("#world-map");
  const name=k=>T(M.types[k].name);
  const active=()=>chosen>=0?b.items[chosen]:stamp;
  const label=()=>b.name||T("title");
  const sample=JSON.stringify(M.starter());
  const status=()=>b.w+" × "+b.h+" · "+T(preview?"map":!persistent()?"unsaved":snapshot()===sample?"sample":"saved");
  const count=()=>b.items.length;
  const material=i=>{
    const key=M.resources[i];
    if(key==="wheat")return Locale.t("Пшеница");
    if(key==="coins")return W("coins");
    return atlas.find(x=>x.group==="materials"&&x.slug===key).names[WikiLang.index()];
  };
  const button=(act,body,cls="",id="",tip="",attr="")=>btn("world-"+act,body,cls,id,tip,attr);
  const pressed=on=>on?" active":"";
  const small=(act,ic,tip=act,on=false)=>button(act,icon(ic,18),"wm-key"+pressed(on),"",T(tip));
  const keyName=k=>name(k)+(b.rates[k]?" · "+T("changed"):"");
  const resetTool=()=>{tool="move";chosen=-1;stamp=null;drag=null};
  function persist(){
    if(!preview){
      write(b);
      if($("#world-save"))$("#world-save").textContent=status();
    }
  }
  const snapshot=()=>JSON.stringify(b);
  function commit(before){
    if(before===snapshot())return;
    past.push(before);if(past.length>60)past.shift();
    future=[];persist();
  }
  function history(from,to){
    if(!from.length)return;
    to.push(snapshot());b=JSON.parse(from.pop());resetTool();persist();render();
  }
  function render(){
    drag=null;
    $("#main").innerHTML=`<section class="world" id="world-page">
      <div class="wm-title"><div><h1 data-original>${esc(label())}</h1><small id="world-save">${status()}</small></div>
        <div class="wm-tools">${button("new",icon("plus",17)+T("new"),"secondary")}
          ${button("setup",icon("filter",17)+T("setup"),"secondary")}
          ${button("bill",icon("basket",17)+T("bill"),"secondary")}
          ${button("share",icon("link",18)+W("share"),"primary")}</div></div>
      ${preview?`<div class="share-preview"><p>${T("preview")}</p><div class="share-actions">${button("back",T("back"),"secondary")}${button("adopt",T("adopt"),"primary")}</div></div>`:""}
      <div class="wm-layout">
        <aside class="wm-catalog panel"><div id="world-palette"></div><div id="world-details"></div></aside>
        <section class="wm-work panel">
          <div class="wm-tools wm-bar" id="world-tools"></div>
          <div class="wm-window" id="world-window">
            <svg id="world-map" tabindex="0" role="application" aria-label="${T("map")}" viewBox="0 0 ${b.w} ${b.h}" style="width:${zoom*100}%;aspect-ratio:${b.w}/${b.h}"></svg>
          </div>
          <div class="wm-bottom"><span id="world-pos">${b.w} × ${b.h}</span><span id="world-hint" role="status"></span></div>
          <div id="world-summary"></div>
        </section>
      </div>
      <p class="note wm-note">${T("scale")}</p>
    </section>`;
    palette();update();
    const svg=board();
    svg.addEventListener("pointerdown",down);
    svg.addEventListener("pointermove",move);
    svg.addEventListener("pointerup",end);
    svg.addEventListener("pointercancel",()=>finish(true));
    svg.addEventListener("lostpointercapture",()=>finish(true));
    svg.addEventListener("pointerleave",()=>{if(!drag)cursor()});
  }
  function palette(){
    $("#world-palette").innerHTML=`<div class="wm-groups">${Object.keys(groups).map(k=>button("group",T(k),"chip"+pressed(k===group),k,"","aria-pressed="+(k===group))).join("")}</div>
      <div class="wm-pieces">${groups[group].map(k=>button("tool",A.thumb(k)+`<span>${name(k)}</span>`,"wm-piece"+pressed(tool===k),k,name(k),"aria-pressed="+(tool===k))).join("")}</div>`;
  }
  function toolbar(){
    $("#world-tools").innerHTML=`<div class="wm-tools">${small("move","cursor","move",tool==="move")}${small("pan","pan","pan",tool==="pan")}${small("eraser","eraser","eraser",tool==="eraser")}<i></i>
      ${small("undo","back")}${small("redo","redo")}${small("grid","grid","grid",grid)}</div>
      <div class="wm-tools">${small("zoomOut","minus")}${button("fit",Math.round(zoom*100)+"%","wm-key wm-fit")}${small("zoomIn","plus")}</div>`;
    for(const [a,off] of [["undo",!past.length],["redo",!future.length],["zoomOut",zoom<=1],["zoomIn",zoom>=4]])$(`[data-action=world-${a}]`).disabled=off;
    board().style.cursor=tool==="pan"?"grab":tool==="move"?"default":"crosshair";
  }
  function sizeFields(o,scope,min){
    return `<div class="wm-sizes">${["w","h"].map((k,i)=>`<label>${T(i?"height":"width")}<input type="number" min="${min}" max="${i?scope==="map"?48:b.h:scope==="map"?48:b.w}" data-wm="${scope+k}" value="${o[k]}"></label>`).join("")}</div>`;
  }
  function details(){
    const o=active(),k=o?.k??tool;
    const draw=Number.isInteger(tool)&&tool<4||tool==="eraser";
    const hint=draw?tool==="eraser"?"removeTip":"stroke":tool==="pan"?"dragTip":stamp?"stamp":"choose";
    $("#world-hint").textContent=T(hint);
    $("#world-details").innerHTML=`<div class="wm-detail">
      <strong>${typeof k==="number"?name(k):T(k)}</strong>
      ${o?`${sizeFields(o,"item",1)}
        ${k===11?`<select aria-label="${W("crops")}" data-wm="crop">${plants.map((p,i)=>`<option value="${i}" ${i===o.c?"selected":""}>${esc(Locale.t(p.name))}</option>`).join("")}</select>`:""}
        <div class="wm-tools">${small("rotate","rotate")}${chosen>=0?small("copy","copy")+small("erase","trash"):""}</div>`:""}
      ${draw?`<div class="wm-tools">${T("brush")} ${[1,2,3].map(n=>button("brush",n+"×"+n,"wm-key"+pressed(n===brush),n)).join("")}</div>`:""}
      ${typeof k==="number"&&k>0?button("rate",T("rates")+" "+icon("arrow",14),"text-btn",k):""}
      </div>`;
  }
  function summary(){
    const t=M.totals(b);
    $("#world-summary").innerHTML=`<div class="wm-tools"><b>${T("objects")} · ${count()}</b>
      ${t.sum.map((n,i)=>n?`<span>${material(i)} × ${n}</span>`:"").join("")}
      ${t.seeds.some(Boolean)?`<span>${T("seeds")} × ${t.seeds.reduce((a,n)=>a+n,0)}</span>`:""}
      ${button("bill",T("bill")+" "+icon("arrow",15),"text-btn")}</div>
      ${t.pending.length?`<small>${T("unset")} · ${t.pending.map(name).join(", ")}</small>`:""}`;
  }
  function redraw(){
    board().setAttribute("viewBox",`0 0 ${b.w} ${b.h}`);
    board().innerHTML=A.scene(b,grid,chosen,media,stamp);
  }
  function update(){toolbar();details();redraw();summary()}
  function useTool(k){
    resetTool();tool=k;
    if(typeof k==="number"&&k>=4)stamp=M.piece(k);
    palette();update();
  }
  function edit(props){
    const o=active();if(!o)return;
    const next={...o,...props};
    if(next.w>b.w||next.h>b.h||chosen>=0&&!M.can(b,next,chosen)){toast(T("invalid"));details();return}
    const before=snapshot();Object.assign(o,next);commit(before);update();
  }
  function cursor(o,valid=true){
    const el=$("#world-cursor");if(!el)return;
    const color=valid?"#0b746b":"#dc403b";
    if(o&&(stamp||drag?.kind==="move")){
      el.innerHTML=A.object(o,color,.68);return;
    }
    el.innerHTML=o?`<rect x="${o.x+.03}" y="${o.y+.03}" width="${o.w-.06}" height="${o.h-.06}" rx=".14" fill="${color}" fill-opacity=".26" stroke="${color}" stroke-width=".08"/>`:"";
  }
  const point=e=>{
    const rect=board().getBoundingClientRect();
    return {x:Math.floor((e.clientX-rect.left)*b.w/rect.width),y:Math.floor((e.clientY-rect.top)*b.h/rect.height)};
  };
  const inside=({x,y})=>x>=0&&x<b.w&&y>=0&&y<b.h;
  function footprint(p){
    if(drag?.kind==="move")return {...b.items[chosen],x:p.x-drag.dx,y:p.y-drag.dy};
    if(stamp)return {...stamp,...p};
    if(tool==="move"){
      const o=b.items[M.hit(b,p.x,p.y)];
      return o||null;
    }
    return {x:p.x-Math.floor(brush/2),y:p.y-Math.floor(brush/2),w:brush,h:brush};
  }
  function hover(p){
    if(tool==="pan"||!inside(p)){cursor();return}
    $("#world-pos").textContent=`${p.x+1}, ${p.y+1}`;
    const o=footprint(p);
    cursor(o,!o||tool==="move"&&!drag||(!stamp&&tool!=="move")||M.can(b,o,chosen));
  }
  function paint(p){
    const prev=drag.last||p,steps=Math.max(1,Math.abs(p.x-prev.x),Math.abs(p.y-prev.y));
    for(let s=1;s<=steps;s++){
      const x=Math.round(prev.x+(p.x-prev.x)*s/steps)-Math.floor(brush/2);
      const y=Math.round(prev.y+(p.y-prev.y)*s/steps)-Math.floor(brush/2);
      for(let j=y;j<y+brush;j++)for(let i=x;i<x+brush;i++){
        if(!inside({x:i,y:j}))continue;
        const index=j*b.w+i;
        if(drag.seen.has(index))continue;
        drag.seen.add(index);
        const n=M.hit(b,i,j);
        if(n>=0&&tool==="eraser"){b.items.splice(n,1);continue}
        if(n>=0&&tool===3&&b.items[n].k!==18){drag.blocked=true;continue}
        b.land[index]=tool==="eraser"?0:tool;
      }
    }
    drag.last=p;
    if(!drag.frame)drag.frame=requestAnimationFrame(()=>{if(drag?.kind==="paint"&&board()){drag.frame=0;redraw();hover(drag.last)}});
  }
  function down(e){
    if(e.button!==0||drag)return;
    const p=point(e);if(!inside(p))return;
    e.preventDefault();board().focus({preventScroll:true});
    if(e.isTrusted)board().setPointerCapture(e.pointerId);
    drag={id:e.pointerId,before:snapshot(),start:p};
    if(tool==="pan"){
      const win=$("#world-window");
      Object.assign(drag,{kind:"pan",x:win.scrollLeft+e.clientX,y:win.scrollTop+e.clientY});
    }else if(tool==="move"){
      chosen=M.hit(b,p.x,p.y);const o=active();
      if(o)Object.assign(drag,{kind:"move",dx:p.x-o.x,dy:p.y-o.y});
      details();redraw();
    }else if(stamp)drag.kind="place";
    else {drag.kind="paint";drag.seen=new Set();paint(p)}
    hover(p);
  }
  function move(e){
    if(drag&&drag.id!==e.pointerId)return;
    const p=point(e);
    if(drag?.kind==="pan")$("#world-window").scrollTo(drag.x-e.clientX,drag.y-e.clientY);
    else if(drag?.kind==="paint"&&inside(p))paint(p);
    hover(p);
  }
  function end(e){
    if(!drag||drag.id!==e.pointerId)return;
    const p=point(e);
    if(drag.kind==="paint"&&inside(p))paint(p);
    if(["place","move"].includes(drag.kind)){
      const o=footprint(p);
      if(!inside(p)||!M.can(b,o,chosen))drag.blocked=true;
      else if(chosen>=0)b.items[chosen]=o;
      else b.items.push(o);
    }
    finish(false);
  }
  function finish(cancel){
    if(!drag)return;
    const d=drag;drag=null;cancelAnimationFrame(d.frame);
    if(cancel)b=JSON.parse(d.before);
    else commit(d.before);
    if(!main())return;
    if(d.blocked)toast(T("invalid"));
    if(d.kind!=="pan")update();
  }
  function setup(){
    showModal(modalTitle("grid",T("setup"))+`<div class="modal-content wm-dialog">
      <label>${T("name")}<input id="wm-name" maxlength="48" placeholder="${T("title")}" value="${esc(b.name)}"></label>
      ${sizeFields(b,"map",8)}<p class="note">8–48 · ${T("scale")}</p>
      <p id="wm-error" role="alert"></p>
      <div class="wm-tools">${button("sample",T("sample"),"secondary")}</div></div>
      <div class="modal-actions">${button("apply",T("apply"),"primary")}</div>`);
  }
  function ask(act){
    showModal(modalTitle("planet",T(act))+`<div class="modal-content"><p>${T("reset")}</p></div><div class="modal-actions">${btn("close","Отмена","text-btn")}${button("confirm",T(act),"primary",act)}</div>`);
  }
  function bill(){
    const t=M.totals(b);
    const row=(s,n)=>`<div class="wm-line"><span>${esc(s)}</span><b>× ${n}</b></div>`;
    const heading=(key,content)=>content?`<h3>${T(key)}</h3>${content}`:"";
    const rows=t.counts.map((n,k)=>!n||!k?"":`<div class="wm-line">${A.thumb(k)}<span>${keyName(k)} × ${n}</span>${button("rate",T("rates")+" "+icon("arrow",14),"text-btn",k)}</div>`).join("");
    showModal(modalTitle("basket",T("bill"))+`<div class="modal-content wm-dialog">
      <p>${T("costNote")}</p>
      ${heading("need",t.sum.map((n,i)=>n?row(material(i),n):"").join(""))}
      ${heading("trees",[8,9,10].map(k=>t.counts[k]?row(name(k),t.counts[k]):"").join(""))}
      ${heading("seeds",t.seeds.map((n,i)=>n?row(Locale.t(plants[i].name),n):"").join(""))}
      ${t.pending.length?`<p class="wm-warn">${T("unset")} · ${t.pending.map(name).join(", ")}</p>`:""}
      ${heading("counts",rows||row(T("objects"),0))}
      <div class="wm-line"><span>${T("tiles")}</span><b>${t.area} / ${b.w*b.h}</b></div>
      ${link("https://petitplanet.wiki/Crafting","Petit Planet Wiki · Crafting")}
      </div>`);
  }
  function rates(k){
    rate=k;
    const cost=b.rates[k]||M.types[k].cost||[];
    showModal(modalTitle("basket",T("rates"))+`<div class="modal-content wm-dialog">
      <h3>${name(k)}</h3><p>${T(k<4?"perTile":"perItem")}</p>
      ${M.resources.map((_,i)=>`<label class="wm-line">${material(i)}<input type="number" data-rate="${i}" min="0" max="999999" value="${cost[i]||0}"></label>`).join("")}
      ${button("defaults",T("defaults"),"text-btn")}</div><div class="modal-actions">${button("bill",T("bill"),"secondary")}${button("cost",T("apply"),"primary")}</div>`);
  }
  function share(){
    const url="https://coloboks.github.io/petit/"+M.encode(b);
    showModal(modalTitle("link",W("share"))+`<div class="modal-content share-content"><p>${T("shareNote")}</p>
      <input id="world-url" aria-label="${W("share")}" value="${url}" readonly>
      ${button("clipboard",icon("copy",17)+W("copy"),"primary")}<div id="wm-status" role="status"></div></div>`);
    $("#world-url").onclick=e=>e.target.select();
  }
  async function copyLink(){
    const field=$("#world-url"),status=$("#wm-status");
    try{await navigator.clipboard.writeText(field.value);status.textContent=W("copied")}
    catch{field.focus();field.select();status.textContent=W("manual")}
  }
  function leave(adopt){
    if(!preview)return;
    const old=snapshot();past=preview.past;future=preview.future;preview=null;
    b=read();const before=snapshot();
    if(adopt){b=JSON.parse(old);commit(before)}
    resetTool();zoom=1;setFragment("#planet");navigate("planet");
  }
  function open(hash){
    const result=M.decode(hash);
    if(!result){toast(T("bad"));return false}
    preview??={past,future};past=[];future=[];b=result;resetTool();zoom=1;navigate("planet");return true;
  }
  function reset(){
    b=read();past=[];future=[];preview=null;resetTool();zoom=1;
  }
  function magnify(n){
    const win=$("#world-window"),x=(win.scrollLeft+win.clientWidth/2)/zoom,y=(win.scrollTop+win.clientHeight/2)/zoom;
    zoom=Math.max(1,Math.min(4,n));board().style.width=zoom*100+"%";
    win.scrollTo(x*zoom-win.clientWidth/2,y*zoom-win.clientHeight/2);toolbar();
  }
  function command(action,id){
    const before=snapshot();
    switch(action){
      case "group":group=id;palette();return;
      case "tool":useTool(+id);return;
      case "brush":brush=+id;details();return;
      case "pan":case "eraser":case "move":useTool(action);return;
      case "grid":grid=!grid;update();return;
      case "zoomIn":case "zoomOut":case "fit":magnify(action==="fit"?1:zoom+(action==="zoomIn"?0.5:-0.5));return;
      case "rotate":{const o=active();if(o)edit({w:o.h,h:o.w,r:(o.r+1)%4});return}
      case "copy":{const o=active();if(o){useTool(o.k);stamp={...o};details();redraw()}return}
      case "erase":if(chosen>=0){b.items.splice(chosen,1);resetTool();commit(before);update()}return;
      case "undo":history(past,future);return;
      case "redo":history(future,past);return;
      case "setup":setup();return;
      case "apply":{
        const w=$("[data-wm=mapw]"),h=$("[data-wm=maph]");
        if(!w.reportValidity()||!h.reportValidity())return;
        if(!M.resize(b,+w.value,+h.value)){$("#wm-error").textContent=T("outside");return}
        b.name=$("#wm-name").value.trim();dlg.close();commit(before);resetTool();render();return;
      }
      case "new":case "sample":case "adopt":ask(action);return;
      case "confirm":
        dlg.close();if(id==="adopt"){leave(true);return}
        b=id==="sample"?M.starter():M.fresh(b.w,b.h);commit(before);resetTool();zoom=1;render();return;
      case "bill":bill();return;
      case "rate":rates(+id);return;
      case "defaults":case "cost":{
        const inputs=[...dlg.querySelectorAll("[data-rate]")];
        if(action==="defaults")delete b.rates[rate];
        else{
          if(inputs.some(el=>!el.reportValidity()))return;
          b.rates[rate]=inputs.map(el=>+el.value||0);
        }
        commit(before);toolbar();summary();bill();return;
      }
      case "share":share();return;
      case "clipboard":copyLink();return;
      case "back":leave(false);return;
    }
  }
  document.addEventListener("click",e=>{
    const {action,id}=e.target.closest("button")?.dataset||{};
    if(main()&&action?.startsWith("world-"))command(action.slice(6),id);
  });
  document.addEventListener("change",e=>{
    const k=e.target.dataset.wm;if(!main()||!k||k.startsWith("map"))return;
    const v=+e.target.value;
    if(!Number.isInteger(v)||v<1&&k!=="crop"){details();return}
    edit({[k==="crop"?"c":k.slice(-1)]:v});
  });
  document.addEventListener("keydown",e=>{
    if(!main()||dlg.open||drag||e.target.matches("input,select,textarea"))return;
    if((e.ctrlKey||e.metaKey)&&e.code==="KeyZ"){e.preventDefault();command(e.shiftKey?"redo":"undo");return}
    if(e.key==="Escape")useTool("move");
    if(e.target!==board()||chosen<0)return;
    if(e.key==="Delete")command("erase");
    if(e.code==="KeyR")command("rotate");
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta){e.preventDefault();edit({x:active().x+delta[0],y:active().y+delta[1]})}
  });
  return {render,reset,open,previewing:()=>!!preview};
}
