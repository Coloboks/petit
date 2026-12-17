"use strict";
function createWiki({$,W,btn,esc,clean,img,link,search,modalTitle,showModal,seedSource,grow}){
  const root="https://gameta.gg/petit-planet/ru/";
  const links={map:"starsea-map",market:"greenmarket",codes:"codes",events:"events",breeding:"flowers/breeding",furniture:"furniture",clothes:"clothes",guides:"guides"};
  const groups=["crops","recipes","flowers","neighbors","luca-arbor","fish","bugs","shore-creatures","trees","materials"];
  const wildlife=groups.slice(5,8);
  const rows=[...plants.map((p,kind)=>({group:"crops",kind,p,art:p.art[1]})),
    ...catalog.recipes.map(r=>({group:"recipes",r,art:r.pic})),...atlas].map((r,id)=>({...r,id}));
  const sections=new Map(groups.map(k=>[k,rows.filter(x=>x.group===k)]));
  const flowers=sections.get("flowers"),byArt=new Map(flowers.map(x=>[x.art,x]));
  const times=[...new Map(sections.get("fish").map(x=>[x.info[0],x.info])).values()];
  const lang=WikiLang.index;
  const title=x=>x.p?Locale.t(x.p.name):x.r?Locale.t(x.r.name):x.names[lang()];
  const level=x=>W("level")+" "+x.slug;
  const days=p=>p.days+[" дн."," d"," 天"," d","日"][lang()];
  const seasons=x=>x.seasons==="1111"?W("year"):W("seasons").split(",").filter((_,i)=>x.seasons[i]==="1").join(" · ");
  const info=x=>x.p?days(x.p)+" · "+Locale.t(seedSource(x.kind)):x.r?Locale.t(x.r.tool)+" · "+Locale.t(x.r.kind):
    x.info[lang()].replaceAll("Lucasprout",W("sprout")).replaceAll("Sea Whistle",W("whistle"));
  const illustration=x=>x.art?img(x.art,"",true):icon("heart",31);
  const empty=()=>({group:"",q:"",season:"",time:"",pairs:false,price:false,limit:40});
  let f=empty(),index=[];
  function keywords(x){
    const terms=[title(x),W(x.group),info(x),x.no,x.slug,...(x.names||[]),...(x.gifts?.flat()||[])];
    if(x.p)terms.push(...x.p.forms);
    if(x.r)terms.push(x.r.name,x.r.effect,...x.r.ingredients.map(i=>i.name));
    if(x.cost!=null)terms.push(level(x));
    return clean(terms.filter(Boolean).flatMap(t=>[t,Locale.t(t)]).join(" "));
  }
  function render(){
    index=rows.map(keywords);
    $("#main").innerHTML=`<section class="wiki">
      <div class="wiki-head"><div><div class="kicker">${icon("planet",20)} PETIT PLANET</div><h1>Wiki Petit</h1><p>${W("navigation")}</p></div>
      ${search("wiki-query",W("search"),f.q)}</div>
      <div id="wiki-body"></div>
      <section class="wiki-links panel"><h3>${W("links")} · Gameta</h3><div>${Object.entries(links).map(([k,path])=>link(root+path+"/",W(k))).join("")}</div></section>
    </section>`;
    results();
  }
  function categories(){
    return `<div class="section-title"><h2>${W("all")}</h2><span>${W("list")} · ${rows.length}</span></div>
      <div class="wiki-categories">${groups.map((k,i)=>{
        const group=sections.get(k),art=group[[10,39,2,0,0,4,2,0,2,1][i]];
        return btn("wiki-group",`<span>${illustration(art)}</span><strong>${W(k)}</strong><small>${group.length}</small>`,"wiki-category",k);
      }).join("")}</div>`;
  }
  const select=(key,choices)=>`<select aria-label="${W(key)}" data-wiki="${key}"><option value="">${W(key)}</option>${choices.map((s,i)=>`<option value="${i}" ${f[key]===String(i)?"selected":""}>${esc(s)}</option>`).join("")}</select>`;
  const toggle=(key,label)=>btn("wiki-toggle",W(label),"chip"+(f[key]?" active":""),key,"","aria-pressed="+f[key]);
  function card(x){
    const hint=x.cost!=null?level(x):W(x.group);
    return btn(x.r?"detail":"wiki-entry",`<span class="wiki-icon">${illustration(x)}</span><span class="wiki-label"><small>${hint}${x.no?" · №"+x.no:""}</small>
      <strong>${esc(title(x))}</strong><span>${esc(info(x))}</span>${x.seasons?`<span>${seasons(x)}</span>`:""}${x.price!=null?`<b class="wiki-price">${icon("star",13,true)} ${x.price}</b>`:""}</span>`,"wiki-card",x.r?x.r.id:x.id);
  }
  function results(){
    const terms=clean(f.q).split(/\s+/).filter(Boolean);
    if(!terms.length&&!f.group){$("#wiki-body").innerHTML=categories();return;}
    const list=(sections.get(f.group)||rows).filter(x=>terms.every(t=>index[x.id].includes(t))&&
      (f.season===""||x.seasons?.[f.season]==="1")&&
      (f.time===""||x.info?.[0]==="Круглосуточно"||x.info?.[0]===times[f.time][0])&&(!f.pairs||x.pairs));
    if(f.price)list.sort((a,b)=>b.price-a.price);
    $("#wiki-body").innerHTML=`<div class="wiki-bar">
      ${btn("wiki-reset",icon("back",16)+W("all"),"secondary")}
      <select aria-label="${W("all")}" data-wiki="group">${["",...groups].map(k=>`<option value="${k}" ${f.group===k?"selected":""}>${W(k||"all")}</option>`).join("")}</select>
      ${wildlife.includes(f.group)?select("season",W("seasons").split(","))+select("time",times.map(t=>t[lang()])):""}
      ${f.group==="flowers"?toggle("pairs","pairsOnly"):""}
      ${sections.get(f.group)?.[0].price!=null?toggle("price","expensive"):""}
      <b aria-live="polite">${W("list")} · ${list.length}</b></div>
      ${wildlife.includes(f.group)?`<p class="note">${W("habitatNote")}</p>`:""}
      ${f.group==="flowers"?`<p class="note">${W("flowerTip")}</p>`:""}
      ${list.length?`<div class="wiki-cards">${list.slice(0,f.limit).map(card).join("")}</div>`:`<div class="wiki-empty"><p>${W("missing")}</p>${btn("wiki-reset",W("reset"),"secondary")}</div>`}
      ${list.length>f.limit?btn("wiki-more",W("more")+" · "+(list.length-f.limit),"secondary wiki-more"):""}`;
  }
  const stat=(key,value)=>value!==""?`<div class="wiki-stat"><span>${W(key)}</span><b>${esc(value)}</b></div>`:"";
  const section=(key,html)=>html?`<h3>${W(key)}</h3><div class="wiki-items">${html}</div>`:"";
  const recipe=r=>btn("detail",img(r.pic,"",true)+esc(Locale.t(r.name)),"wiki-item",r.id);
  const bloom=x=>btn("wiki-entry",illustration(x)+esc(title(x)),"wiki-item",x.id);
  function flowerDetails(x){
    const parents=(x.pairs||[]).map(([a,b])=>`<div class="wiki-pair">${bloom(byArt.get(a))} + ${bloom(byArt.get(b))}</div>`).join("");
    const children=flowers.flatMap(y=>(y.pairs||[]).filter(pair=>pair.includes(x.art)).map(([a,b])=>
      `<div class="wiki-pair">+ ${bloom(byArt.get(a===x.art?b:a))} → ${bloom(y)}</div>`)).join("");
    return section("pairs",parents)+section("children",children)+`<p>${W("flowerTip")}</p>`;
  }
  function cropDetails(x){
    const related=catalog.recipes.filter(r=>r.ingredients.some(i=>i.name!==Kitchen.any&&Kitchen.matches(i.name,x.p.name)));
    const forms=x.p.forms.map((s,i)=>btn("wiki-grow",img(x.p.art[i])+esc(Locale.t(s)),"wiki-item",x.kind*5+i)).join("");
    return stat("days",days(x.p))+stat("how",Locale.t(seedSource(x.kind)))+section("grow",forms)+section("related",related.map(recipe).join(""));
  }
  function neighborDetails(x){
    const gifts=x.gifts[lang()].map((s,i)=>{
      const dish=catalog.recipes.find(r=>clean(r.name)===clean(x.gifts[0][i]));
      return dish?recipe(dish):`<span class="wiki-item">${esc(s)}</span>`;
    }).join("");
    return stat("birthday",info(x))+`<p>${W(x.town?"fixed":"invite")}</p>`+section("gifts",gifts);
  }
  function open(x){
    const k=x.group;
    let html=x.price!=null?stat("sell",x.price):"";
    if(x.seasons)html+=stat("active",info(x))+stat("season",seasons(x))+`<p>${W("habitatNote")}</p>`;
    else if(k==="flowers")html+=flowerDetails(x);
    else if(k==="crops")html+=cropDetails(x);
    else if(k==="neighbors")html+=neighborDetails(x);
    else if(k==="luca-arbor"){
      const total=sections.get(k).slice(0,+x.slug).reduce((s,y)=>s+y.cost,0);
      html+=stat("cost",x.cost)+stat("cumulative",total)+stat("reward",info(x));
    }else html+=stat(k==="materials"?"how":"full",info(x));
    const path=k==="luca-arbor"?"":k==="materials"?"#"+x.slug:x.slug+"/";
    if(!x.p)html+=`<div class="wiki-source">${link(root+k+"/"+path,W(x.seasons?"details":"source"))}</div>`;
    showModal(modalTitle("planet",W(k))+`<div class="modal-content wiki-detail">
      <div class="wiki-portrait">${illustration(x)}<div><small>${x.cost!=null?level(x):x.no?"№"+x.no:"Petit Planet"}</small><h2>${esc(title(x))}</h2></div></div>${html}</div>`);
  }
  document.addEventListener("input",e=>{
    if(e.target.id!=="wiki-query")return;
    f.q=e.target.value;f.limit=40;results();
  });
  document.addEventListener("change",e=>{
    const k=e.target.dataset.wiki;
    if(!k)return;
    if(k==="group")f={...empty(),q:f.q};
    f[k]=e.target.value;f.limit=40;results();
  });
  document.addEventListener("click",e=>{
    const {action,id}=e.target.closest("button")?.dataset||{};
    switch(action){
      case "wiki-group":f={...empty(),group:id};break;
      case "wiki-reset":f=empty();$("#wiki-query").value="";break;
      case "wiki-more":f.limit+=40;break;
      case "wiki-toggle":f[id]=!f[id];f.limit=40;break;
      case "wiki-entry":open(rows[id]);return;
      case "wiki-grow":grow(Math.floor(id/5),id%5);return;
      default:return;
    }
    results();
    if(action==="wiki-group"||action==="wiki-reset")$(".wiki-head").scrollIntoView({block:"nearest"});
  });
  return {render};
}
