"use strict";
(() => {
const K = Kitchen, {recipes, pics} = catalog;
const prices=makePrices(K,plants,atlas,specimens);
const $ = s => document.querySelector(s);
const dlg = $("#modal");
const byId = new Map(recipes.map(r => [r.id, r]));
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean = s => s.toLowerCase().replaceAll("ё","е").trim();
const plural = (n, one, few, many) => n + " " + (n%100>=11 && n%100<=14 ? many : n%10===1 ? one : n%10>=2 && n%10<=4 ? few : many);
const servings = n => plural(n,"порция","порции","порций");
const clamp = (n,max=999) => Math.min(max,Math.max(0,Math.floor(+n || 0)));
const sum = obj => Object.values(obj).reduce((a,b) => a+b, 0);
const storageKey = "petit-kitchen.v1";
const initial = () => ({stock:{}, plan:{}, pricing:{}, fav:[], cooked:[], caught:[], dark:false, list:false,garden:Garden.create(),materials:{},limited:false});
function normalize(data) {
  if (!data || !data.stock || !data.plan || !Array.isArray(data.fav)) throw Error("Неверный формат");
  const valid = initial();
  valid.profile=Profile.normalize(data.profile);
  if(Array.isArray(data.caught))valid.caught=Object.keys(habitats).filter(k=>data.caught.includes(k));
  valid.garden=Garden.normalize(data.garden);
  // Keep legacy maps in local saves and JSON backups without interpreting them.
  if(data.planet && typeof data.planet==="object")valid.planet=data.planet;
  valid.materials=Nursery.normalize(data.materials);
  valid.limited=data.limited===true;
  for (const name of K.products) for (let q=-1; q<3; q++) {
    const id = K.key(name,q);
    if (clamp(data.stock[id])) valid.stock[id] = clamp(data.stock[id]);
  }
  for (const r of recipes) {
    if (K.isPlannable(r) && clamp(data.plan[r.id],99)) valid.plan[r.id] = clamp(data.plan[r.id],99);
    if(data.pricing?.[r.id])valid.pricing[r.id]=prices.settings(data.pricing[r.id]);
    for(const k of ["fav","cooked"]) if (Array.isArray(data[k]) && data[k].includes(r.id)) valid[k].push(r.id);
  }
  valid.dark = data.dark === true;
  valid.list = data.list === true;
  return valid;
}
let state = initial(), persistent = true, shared=null;
const W=WikiLang.word;
const personal=()=>shared?{...state,garden:shared.original}:state;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) state = normalize(JSON.parse(saved));
} catch { persistent = false; }
const blankFilters = () => ({query:"",kind:"",tool:"",base:"",level:"",rank:"",type:"",progress:"",sort:"",ready:false});
let f = blankFilters(), page = "book", timer, undo, supply, results, current, amount, currentStockTab, stockQuery;
const featured = [39,59,0,94,44,68,33,55,26,109,66,79,4,91,61,64];
const order = [...new Set([...featured.map(i=>recipes[i]),...recipes])];
const toolIcon = tool => ({"Кастрюля":"pot","Духовая печь":"oven","Блендер":"blender"}[tool] || "hat");
const media = id => window.templates?.[id] || window.illustrations?.[id] || "assets/items/"+id+".webp";
const img = (id,cls="",lazy=false) => `<img class="${cls}" src="${media(id)}" alt="" draggable="false" ${lazy?'loading="lazy"':""}>`;
const symbols = new Set([...Object.keys(K.groups),"Краб","Моллюск","Креветка","Гриб","Морской ёж","Речная рыба","Морская рыба","Цветок","Лобстер"]);
const mini = n => img(pics[n], "mini"+(symbols.has(n)?" symbol":""));
const quality = q => q ? `<small class="grade q${q}">${icon("star",12,true)}${K.quality[q]}</small>` : "";
const btn = (act, body, cls="",id="",label="",extra="") => `<button type="button" class="${cls}" data-action="${act}" ${id!==""?'data-id="'+esc(id)+'"':""} ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':""} ${extra}>${body}</button>`;
const round = (act,ic,label,id="",cls="") => btn(act,icon(ic),"round "+cls,id,label);
const link = (url, name) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${name}${icon("link",14)}</a>`;
const save = () => {
  try { localStorage.setItem(storageKey,JSON.stringify(personal())); persistent = true; }
  catch { persistent = false; }
};
const saveGarden=()=>{if(!shared)save()};
window.addEventListener("storage",e=>{
  if(e.key!==storageKey||!e.newValue)return;
  try{
    const stored=normalize(JSON.parse(e.newValue));
    if(stored.profile&&stored.profile.synced!==state.profile?.synced){
      state.profile=stored.profile;
      if(page==="profile")renderProfile();
    }
    if(stored.planet)state.planet=stored.planet;
    if(shared&&JSON.stringify(stored.garden)!==JSON.stringify(shared.original)){
      shared.original=stored.garden;shared.historyGrid=[];shared.draft=null;
    }
  }catch{}
});
function toast(message, action="", label="") {
  clearTimeout(timer);
  const el = $("#toast");
  el.innerHTML = message + (action ? btn(action,label,"text-btn") : "");
  el.classList.add("show");
  timer = setTimeout(()=>el.classList.remove("show"),action?6000:2600);
}
function showModal(html, cls="") {
  dlg.className = cls;
  dlg.innerHTML = html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  document.documentElement.classList.add("dialog-open");
}
const modalTitle = (ic,name) => `<div class="modal-head"><h2 id="modalName">${icon(ic,24)}${name}</h2>${round("close","x","Закрыть")}</div>`;
function calculate() {
  supply = K.stockItems(state.stock);
  results = new Map(recipes.map(r=>[r.id,K.allocate(K.needs([[r,1]]),supply)]));
}
const readyCount = () => [...results.values()].filter(x=>x.ready).length;
const planned = () => Object.entries(state.plan).map(([id,n])=>[byId.get(id),n]);
const menu = () => K.allocate(K.needs(planned()),supply);
const sale=(r,a=results.get(r.id))=>prices.estimate(r,a,state.pricing[r.id]);
const saleText=p=>(p.reference?W("baseValue")+" · ":"≈ ")+(Locale.lang==="ru"?(p.min===p.max?"":p.min+"–")+plural(p.max,"монета","монеты","монет"):prices.format(p)+" "+W("coins"));
const saleTag=p=>`<span class="sale-tag" title="${p.reference?W("specialValue"):W(p.recipe?"recipeValue":"saleEstimate")+" · "+W("perPortion")+" · "+p.stars+"★ +"+p.bonus+"%"}"><i aria-hidden="true"></i>${saleText(p)}</span>`;
function saleDetails(r,a,n){
  const p=sale(r,a);
  if(p.reference)return `<section class="sale-box">${saleTag(p)}<small>${W("specialValue")}</small></section>`;
  const pick=(k,label,options,unit)=>`<label>${W(label)}<select data-pricing="${k}">${options.map(v=>`<option value="${v}" ${p[k]===v?"selected":""}>${k==="bonus"?"+":""}${v}${unit}</option>`).join("")}</select></label>`;
  return `<section class="sale-box">
    <div class="sale-line"><div><strong>${W(p.recipe?"recipeValue":"saleEstimate")}</strong><small>${W(n>1?"totalSale":"perPortion")}</small></div>
      <b class="sale-tag" aria-live="polite"><i aria-hidden="true"></i>${saleText(p)}</b></div>
    <div class="sale-picks">${pick("bonus","bonus",prices.mastery,"%")}${pick("stars","dishStars",[1,2,3]," ★")}</div>
    <small>${W(p.recipe?"missingValue":"pricing")} ${p.max!==p.min?W("spread"):""}</small></section>`;
}
const tabs = [["book","book","Рецепты"],["stock","basket","Мои запасы"],["plan","plan","План готовки"],["garden","sprout","Огород"],["fav","heart","Избранное"],["wiki","book","Wiki Petit"]];
const selected = b => b ? " active":"";
function renderHeader() {
  document.documentElement.classList.toggle("dark",state.dark);
  $("#header").innerHTML = btn("home",'<img src="assets/chef.svg" width="50" height="50" alt=""> <span>Petit <b>Kitchen</b></span>',"brand")+
    `<nav>${[...tabs,["profile","heart",Profile.t("title")]].map(([id,ic,title])=>btn(id,icon(ic,20)+`<span>${title}</span>`+(id==="plan"&&sum(state.plan)?`<b class="badge">${sum(state.plan)}</b>`:""),"tab"+selected(page===id),"","","aria-pressed="+(page===id))).join("")}</nav>
    <div class="right">${Locale.picker()}${round("theme",state.dark?"sun":"moon",state.dark?"Светлая тема":"Тёмная тема")}${round("help","help","Справка и сохранения")}</div>`;
  $("#footer").innerHTML = `<span>Petit Kitchen · Неофициальный помощник Petit Planet</span><div>${link("https://gameta.gg/petit-planet/ru/recipes/","Рецепты на Gameta")}${btn("help","О проекте","text-btn")}</div>`;
  if(location.protocol==="https:")$("#footer").insertAdjacentHTML("afterbegin",'<a href="./Petit-Kitchen.html" download="Petit-Kitchen.html">Скачать офлайн-версию</a>');
  if (!persistent) $("#footer").insertAdjacentHTML("afterbegin",'<b>Хранилище недоступно. Скачайте данные перед выходом.</b>');
}
function hero() {
  const n = readyCount();
  return `<section class="hero"><div class="hero-copy"><div class="kicker">${icon("planet",22)} PETIT PLANET</div>
    <h1>Что приготовить?</h1>
    <p>${!supply.length ? "Добавь продукты из рюкзака и узнай, какие блюда можно приготовить прямо сейчас." :
      n ? "Из твоих запасов можно приготовить <strong>"+plural(n,"блюдо","блюда","блюд")+"</strong>. Выбери рецепты и собери план готовки." : "Пока продуктов не хватает. В карточке каждого блюда видно, что осталось собрать."}</p>
    ${n ? btn("available",icon("utensils",19)+"Показать блюда","primary")+btn("stock",icon("basket",20),"secondary","","Изменить запасы") :
       btn("stock",icon("basket",21)+(supply.length?"Изменить запасы":"Добавить продукты"),"primary")}
    ${btn("scan",icon("camera",20)+"Скриншот","secondary scan-cta")}</div></section>`;
}
const unique = key => [...new Set(recipes.map(r=>r[key]).filter(Boolean))];
const options = {
  kind: unique("kind"), tool:unique("tool"), base:[...unique("base"),"Без эффекта"],
  type:unique("type"), rank:["1","2","3"], level:unique("level").sort((a,b)=>a-b).map(String),
  progress:["Не готовил","Уже готовил","Не хватает 1 продукта"],
  sort:["По названию","Больше силы","Меньше не хватает","Меньше ингредиентов","По уровню готовки","sale"]
};
const filterTitle=v=>v==="sale"?W("sortSale"):v;
function select(k, label, ic, value=f[k]) {
  value=filterTitle(value);
  const option = (v,text) => `<option value="${esc(v)}" ${filterTitle(v)===value?"selected":""}>${esc(filterTitle(text))}</option>`;
  return `<label class="select${value?' picked':''}" title="${esc(value||label)}">${icon(ic,19)}<span>${esc(value || label)}</span>${icon("down",16)}
    <select aria-label="${label}" data-filter="${k}">${option("",label)}${options[k].map(o=>option(o,o)).join("")}</select></label>`;
}
function search(id, label, value) {
  return `<label class="search">${icon("search",21)}<input id="${id}" type="search" autocomplete="off" placeholder="${label}" aria-label="${label}" value="${esc(value)}">${id==="query"?'<kbd>/</kbd>':""}</label>`;
}
const extraKeys = ["type","rank","level","progress","sort"];
const mode = (ic,label,list) => btn("view",icon(ic,18),"view"+selected(state.list===list),ic,label,"aria-pressed="+(state.list===list));
function catalogPage() {
  const more = extraKeys.filter(k=>f[k]).length;
  return (page==="book"?hero():"")+`<section class="library">
    <div class="section-title"><h2>${page==="fav"?"Избранное":"Книга рецептов"} <span class="count" id="count"></span></h2>
      <div class="display">${btn("ready",'<i></i>Можно приготовить',"toggle"+selected(f.ready),"","","role=switch aria-checked="+f.ready)}
        <div class="modes">${mode("grid","Плитка",false)}${mode("list","Список",true)}</div></div></div>
    <div class="controls">
    ${search("query","Найти блюдо или ингредиент",f.query)}
    ${select("kind","Категория","utensils") + select("tool","Посуда","pot") + select("base","Эффект","spark")}
    ${btn("filters",icon("filter",19)+"Фильтры"+(more?" · "+more:""),"filters"+selected(more))}</div>
    <div id="chips"></div><div id="cards"></div>
  </section>`;
}
const searchable=s=>clean(s+" "+Locale.t(s));
function searchIndex(){
  return new Map(recipes.map(r=>[r.id,searchable([r.name,r.effect,r.type,...r.ingredients.flatMap(i=>[i.name,...(i.name===K.any?[]:K.groups[i.name]||[])])].join(" "))]));
}
let corpus=searchIndex();
document.addEventListener("change",e=>{
  if(e.target.id!=="language")return;
  Locale.set(e.target.value);
  assistant.reset();
  corpus=searchIndex();
  $("#toast").replaceChildren();$("#toast").classList.remove("show");
  render();$("#language").focus({preventScroll:true});
});
function visible() {
  const words = clean(f.query).split(/\s+/);
  const list = order.filter(r=>{
    const a=results.get(r.id);
    return (page!=="fav" || state.fav.includes(r.id)) &&
      words.every(w=>corpus.get(r.id).includes(w)) &&
      (!f.ready || a.ready) && (!f.kind || r.kind===f.kind) && (!f.type || r.type===f.type) &&
      (!f.tool || r.tool===f.tool) && (!f.rank || +f.rank===r.rank) &&
      (!f.level || (r.level && r.level<=+f.level)) &&
      (!f.base || (r.base||"Без эффекта")===f.base) &&
      (!f.progress || [!state.cooked.includes(r.id),state.cooked.includes(r.id),a.missing===1][options.progress.indexOf(f.progress)]);
  });
  const sortBy = [
    (a,b)=>Locale.t(a.name).localeCompare(Locale.t(b.name),Locale.lang), (a,b)=>b.energy-a.energy,
    (a,b)=>(results.get(a.id).total?results.get(a.id).missing:Infinity)-(results.get(b.id).total?results.get(b.id).missing:Infinity),
    (a,b)=>(results.get(a.id).total||Infinity)-(results.get(b.id).total||Infinity),
    (a,b)=>(a.level||99)-(b.level||99),
    (a,b)=>(sale(b)?.min||0)-(sale(a)?.min||0)
  ][options.sort.indexOf(f.sort)];
  return sortBy ? list.sort(sortBy) : list;
}
function favorite(r) {
  const on = state.fav.includes(r.id);
  return btn("favorite",icon("heart",20,on),"round favorite"+selected(on),r.id,(on?"Убрать из избранного":"В избранное")+" · "+r.name,"aria-pressed="+on);
}
const colors = ["apricot","rose","mint","sky","honey","lilac"];
const palette = new Map(order.map((r,i)=>[r.id,colors[[0,1,2,3,4,5,3,1,2,0,4,5][i%12]]]));
const ranks = r => r.rank ? `<div class="stars" aria-label="Ранг ${r.rank}" title="Ранг ${r.rank}">${icon("star",16,true).repeat(r.rank)}</div>` : "";
function card(r,i) {
  const a=results.get(r.id), inPlan=state.plan[r.id], available=K.isPlannable(r);
  const status = !available ? (r.special?"Чудесный пир":"Особый случай") : !supply.length ? "" : a.ready ? "Хватает" : "Нужно ещё "+a.missing;
  return `<article class="card">
    <div class="picture ${palette.get(r.id)}">${ranks(r)}${img(r.pic,"dish",i>11)}${favorite(r)}</div>
    <div class="body">
      <h3>${btn("detail",esc(r.name),"open",r.id)}</h3>
      <div class="meta">${icon(toolIcon(r.tool),16)}${r.tool||r.type}${r.energy?`<span class="divider"></span><span class="energy">${icon("bolt",15,true)}+${r.energy}</span>`:""}${state.cooked.includes(r.id)?'<span class="done" title="Уже готовил">'+icon("check",16)+'</span>':""}</div>
      <div class="card-foot"><div class="ingredients">${r.ingredients.map(x=>`<span class="token q${x.q}" title="${K.title(x.name)} ×${x.n}${x.q?", "+K.quality[x.q]:""}">${mini(x.name)}${x.n>1?"<b>×"+x.n+"</b>":""}</span>`).join("")}</div>
      ${available?btn("add",inPlan?icon("check",16)+inPlan:icon("plus"),"quick"+selected(inPlan),r.id,(inPlan?"В плане, открыть план":"Добавить в план")+" · "+r.name):""}</div>
      <div class="recipe-bottom">${status?`<span class="status${a.ready?" good":""}">${status}</span>`:""}${saleTag(sale(r))}</div>
    </div></article>`;
}
function empty(ic,title,text,action,label) {
  return `<div class="empty">${icon(ic,42)}<h3>${title}</h3><p>${text}</p>${btn(action,label,"secondary")}</div>`;
}
function renderCards() {
  const rows = visible();
  $("#count").textContent = rows.length;
  const chips = extraKeys.filter(k=>f[k]).map(k=>btn("remove-filter",(k==="level"?"До ур. ":k==="rank"?"Ранг ":"")+filterTitle(f[k])+icon("x",14),"chip",k)).join("");
  $("#chips").innerHTML = chips + (Object.values(f).some(Boolean)?btn("reset","Сбросить всё","text-btn"):"");
  const grid=$("#cards");
  grid.className = "cards"+(state.list?" rows":"");
  grid.innerHTML = rows.map(card).join("") ||
    (page==="fav"&&!state.fav.length ? empty("heart","Здесь будут любимые блюда","Нажми на сердечко в карточке рецепта.","home","К рецептам") :
      f.ready&&!readyCount() ? empty("basket","Недостаточно продуктов","Добавь ингредиенты в запасы, чтобы подобрать блюда.","stock","Мои запасы") :
      empty("search","Блюда не найдены","Измени запрос или сбрось фильтры.","reset","Сбросить фильтры"));
}
function render() {
  renderHeader();
  if(page==="profile"){renderProfile();return;}
  if(page==="garden"){renderGarden();return;}
  if(page==="wiki"){wiki.render();return;}
  $("#main").innerHTML = page==="plan" ? planPage() : catalogPage();
  if (page!=="plan") renderCards();
}
function navigate(id,ready=false) {
  dlg.close();
  if(!shared)setFragment(id==="wiki"||id==="profile"?"#"+id:"");
  page=id;
  f=blankFilters();
  f.ready=ready;
  render();
  window.scrollTo(0,0);
}
function filters() {
  showModal(modalTitle("filter","Фильтры")+`<div class="modal-content filterset">
    ${[["sort","Сортировка","sort","По умолчанию"],["type","Тип блюда","utensils","Все типы"],["rank","Ранг рецепта","star","Любой ранг"],["level","Уровень готовки до","hat","Любой уровень"],["progress","Статус","check","Все рецепты"]].map(([key,title,ic,label])=>`<div>${title}${select(key,label,ic)}</div>`).join("")}
    <p class="note">При выборе уровня скрываются блюда без указанного уровня готовки.</p></div>
    <div class="modal-actions">${btn("clear-extra","Сбросить","text-btn")}${btn("apply","Применить","primary")}</div>`);
}


function stepper(scope, id, n, label, max=99, min=0) {
  const change = (sign, ic, disabled) => btn(scope+"-"+sign,icon(ic,16),"step",id,(sign==="inc"?"Увеличить":"Уменьшить")+" · "+label,disabled?"disabled":"");
  return `<div class="stepper${n?" nonzero":""}">
    ${change("dec","minus",n<=min)}
    <input type="number" min="${min}" max="${max}" inputmode="numeric" value="${n}" data-qty="${scope}" data-id="${esc(id)}" aria-label="${esc(label)}">
    ${change("inc","plus",n>=max)}</div>`;
}
function stockEditor() {
  stockQuery=""; currentStockTab="Все";
  showModal(modalTitle("basket","Мои запасы")+`<div class="stock-top">
    ${btn("scan",icon("camera",20)+"Распознать скриншот","secondary scan-stock")}
    ${search("stock-query","Найти продукт","")}
    <div id="stock-tabs"></div>
    <p class="note" id="stock-tip"></p>
    <div class="quality-row"><span>Продукт</span><span>Обычное</span><span class="q1">${icon("star",12,true)} Превосходное</span><span class="q2">${icon("star",12,true)} Высшее</span></div></div>
    <div id="stock-items" class="modal-content"></div>
    <div class="modal-actions"><div id="stock-info"></div><div class="choices" id="stock-buttons"></div></div>`,"pantry");
  renderStock();
}
function renderStock(){
  $("#stock-tabs").innerHTML=["Все","В наличии",...Object.keys(K.sections),"Невзрачные"].map(k=>btn("stock-tab",k,"chip"+selected(k===currentStockTab),k)).join("");
  const low=currentStockTab==="Невзрачные";
  $(".quality-row").hidden=low;
  const names = (low?plants.map(p=>p.name):K.sections[currentStockTab] || K.products).filter(n=>
    (currentStockTab!=="В наличии" || supply.some(s=>s.name===n)) && searchable(n).includes(clean(stockQuery)));
  $("#stock-tip").textContent = currentStockTab==="Группы"
    ? "Здесь можно указать цвет или группу вместо точного названия. Не добавляй тот же продукт дважды."
    : "Укажи количество по качеству. Для необычного цвета используй вкладку «Группы».";
  const lowRow=n=>`<div class="stock-row low-row"><span>${mini(n)}${n} · невзр.</span>${stepper("stock",K.key(n,-1),state.stock[K.key(n,-1)]||0,n+" · невзрачное",999)}</div>`;
  $("#stock-items").innerHTML=names.map(n=>low?lowRow(n):`<div class="stock-row">
    <span>${mini(n)}${n}</span>${K.quality.map((q,i)=>{
      const key=K.key(n,i);
      return stepper("stock",key,state.stock[key]||0,n+" · "+q,999);
    }).join("")}</div>${state.stock[K.key(n,-1)]?lowRow(n):""}`).join("") || '<p class="note no-items">Здесь пока нет продуктов.</p>';
  $("#stock-items").scrollTop=0;
  stockInfo();
}
function stockInfo() {
  const n=readyCount();
  $("#stock-info").innerHTML=`<b>В запасах &nbsp;${sum(state.stock)} шт.</b>${supply.length?btn("clear-stock","Очистить","text-btn"):""}`;
  $("#stock-buttons").innerHTML=(page==="plan" || !n ? btn("close",page==="plan"?"К плану":"Готово","primary") :
    btn("available","Показать "+plural(n,"блюдо","блюда","блюд"),"primary"));
}
function changeStock(id,n) {
  if (n) state.stock[id]=n; else delete state.stock[id];
  save(); calculate();
  stockInfo();
  const el=Array.from(dlg.querySelectorAll("input[data-qty]")).find(el=>el.dataset.id===id);
  if (el) {
    el.value=n;
    el.parentElement.classList.toggle("nonzero",!!n);
    el.previousElementSibling.disabled=n<=0;
    el.nextElementSibling.disabled=n>=999;
  }
}
function itemRow(x) {
  const items=x.used.map(s=>s.name+(s.q?" ("+K.quality[s.q].toLowerCase()+")":"")+" ×"+s.n).join(", ");
  const choices = K.groups[x.name]?.filter(n=>!K.sections["Группы"].includes(n));
  const alternatives = choices && x.name!==K.any && x.missing && !items ? "Подойдёт "+choices.join(", ").toLowerCase() : "";
  return `<div class="need">${mini(x.name)}<div><b>${K.title(x.name)} ×${x.n}</b> ${quality(x.q)}
   ${items||alternatives?`<small>${items?"Из запасов · "+items:alternatives}</small>`:""}</div>
   <span class="${x.missing?"lacking":"enough"}">${x.missing?"Нужно ещё "+x.missing:icon("check",18)+" Есть"}</span></div>`;
}
function detail(r, n=1) {
  current=r; amount=n;
  const possible=K.isPlannable(r), cooked=state.cooked.includes(r.id);
  const a=K.allocate(K.needs([[r,n]]),supply);
  const stat=(ic,v)=>`<span>${icon(ic,16)}${v}</span>`;
  const note = r.kind==="Чудесные пиры" ? "С 4-го уровня готовки это блюдо может случайно получиться при приготовлении блюд из категории «"+esc(r.special)+"». Точный расход продуктов неизвестен." :
    "У этого блюда нет фиксированного набора ингредиентов.";
  const hint = r.ingredients.some(x=>x.name===K.any) ? '<p class="note">Ассорти и коктейли из любых продуктов могут дать другое блюдо, если сочетание совпадёт с более точным рецептом.</p>' : "";
  showModal(`<div class="modal-content">
    <div class="picture ${palette.get(r.id)}">${ranks(r)}${img(r.pic,"dish")}${favorite(r)}${round("close","x","Закрыть")}</div>
    <div class="recipe-info">
      <small>${r.kind} · ${r.type}</small>
      <h2 id="modalName">${esc(r.name)}</h2>
      <div class="stats">${[r.tool&&stat(toolIcon(r.tool),r.tool),r.level&&stat("hat","Ур. "+r.level),r.energy&&stat("bolt","+"+r.energy+" силы"),r.seconds&&stat("time",r.seconds+" с")].filter(Boolean).join("")}</div>
      ${r.effect?`<p class="effect">${icon("spark",18)}${r.effect}${r.chance?" · "+r.chance+"%":""}</p>`:""}
      <div id="dish-sale">${saleDetails(r,a,n)}</div>
      ${possible?`<div class="section-title"><h3>Ингредиенты</h3></div><div id="portions-list">${a.rows.map(itemRow).join("")}</div>${hint}`:`<p class="note">${note}</p>`}
      <div class="more">${btn("cooked",icon("check",16)+(cooked?"Уже готовил":"Отметить готовым"),"chip"+selected(cooked),r.id,"","aria-pressed="+cooked)}
      ${link("https://gameta.gg/petit-planet/ru/recipes/"+r.id+"/","Как получить")}</div>
    </div></div>
    ${possible?`<div class="modal-actions"><div class="qty-line"><b>Порции</b>${stepper("dish",r.id,n,"Порции",99,1)}</div>
    ${btn("put",icon("plan",18)+(state.plan[r.id]?"Обновить план":"В план готовки"),"primary",r.id)}</div>`:""}`,"detail");
}
function planPage() {
  const count=sum(state.plan);
  const list=planned();
  const top=`<div class="section-title"><h1>План готовки</h1>${btn("home",icon("plus",18)+"Добавить блюдо","secondary")}</div>`;
  if (!count) return `<section class="plan-page">${top}${empty("plan","Выбери блюда на сегодня","Нажми «+» на карточке рецепта, чтобы рассчитать продукты для всего меню.","home","К рецептам")}</section>`;
  const row=([r,n])=>`<div class="menu-row">
   ${btn("detail",img(r.pic,"thumb")+`<span>${r.name}<small>${r.tool || r.type}${r.energy?" · +"+r.energy*n+" силы":""}</small></span>`,"dish-link",r.id)}
   ${stepper("menu",r.id,n,"Порции · "+r.name,99,1)}
   ${round("remove","trash","Убрать из плана · "+r.name,r.id)}</div>`;
  return `<section class="plan-page">${top}<div class="plan-grid">
    <section class="panel"><div class="section-title"><h3 id="portions-total">${servings(count)}</h3>${btn("clear-plan","Очистить план","text-btn")}</div>
    ${list.map(row).join("")}
    <p class="note">Всего силы &nbsp; <b id="total-energy">+${totalEnergy()}</b></p></section>
    <section class="panel" id="shopping">${shopping()}</section>
  </div></section>`;
}
const totalEnergy = () => planned().reduce((v,[r,n])=>v+n*(r.energy||0),0);
function shopping() {
  const a=menu();
  const revenue=prices.menu(a,planned(),state.pricing);
  const missing=a.rows.filter(r=>r.missing), enough=a.rows.filter(r=>!r.missing);
  return `<div class="section-title"><h3>${a.ready?"Всё в наличии":"Осталось собрать · "+a.missing+" шт."}</h3>
      ${a.ready?"":round("copy","copy","Скопировать недостающие продукты")}</div>
      ${revenue?`<div class="sale-line sale-box"><strong>${W("menuSale")}</strong><b class="sale-tag"><i aria-hidden="true"></i>${saleText(revenue)}</b></div>`:""}
      ${missing.map(itemRow).join("")}
      ${enough.length?`<div class="covered">${enough.map(itemRow).join("")}</div>`:""}
      <p class="note">${a.ready?"Отметь готовку, чтобы вычесть продукты из запасов и очистить план.":"Изменяй запасы по мере сбора. Расчёт обновится для всех блюд сразу."}</p>
      ${a.ready?btn("finish",icon("check",18)+"Всё приготовлено","primary wide"):btn("stock",icon("basket",20)+"Обновить запасы","primary wide")}`;
}
function confirmAction(title,text,label,action) {
  showModal(modalTitle("help",title)+`<div class="modal-content"><p>${text}</p></div><div class="modal-actions">${btn("close","Отмена","text-btn")}${btn(action,label,"primary")}</div>`);
}
function help() {
  showModal(modalTitle("help","О Petit Kitchen")+`<div class="modal-content guide">
    <h3>Как подобрать блюдо</h3>
    <p>Перетащи снимок рюкзака на страницу или открой «Мои запасы» и укажи количество вручную. Для невзрачного урожая есть отдельная вкладка. В расчёте он подходит для рецептов без требований к качеству.</p>
    <p>«Можно приготовить» проверяет ингредиенты отдельно для каждого блюда. Уровень готовки и изученные в игре рецепты проверяй отдельно. Звёзды на карточке обозначают ранг рецепта.</p>
    <p>Для цвета учитывается обычный сорт. Другие варианты запиши по цвету на вкладке «Группы» вместо названия продукта. Каждую единицу учитывай один раз.</p>
    <p>Кнопка «+» добавляет одну порцию в план. В плане продукты распределяются между блюдами, сначала используются менее редкие. Расчёт не предсказывает случайный результат готовки.</p>
    <h3>Твои данные</h3>
    <p>${persistent?"Запасы, план, избранное и отмеченные блюда сохраняются в этом браузере.":"Хранилище недоступно. Перед закрытием скачай копию."} Для переноса на другое устройство скачай копию.</p>
    <div class="choices">${btn("export",icon("download",18)+"Скачать","secondary")}${btn("import",icon("upload",18)+"Загрузить","secondary")}<input type="file" id="restore" accept="application/json,.json" hidden></div>
    <h3>Источники</h3>
    <p>Неофициальный фанатский проект. Рецепты и игровые значки — ${link("https://gameta.gg/petit-planet/ru/recipes/","Gameta")}. Группы и цвета — ${link("https://mumu-petitplanet.com/en/cooking/ingredients/","Mumu")} и ${link("https://gamenavi.net/petit-planet/guides/cooking-recipes/","GameNavi")}. Данные от 17.12.2026. Права на игру и игровые изображения принадлежат их владельцам.</p>
  </div>`);
}


let imported;
function download() {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(personal(),null,2)],{type:"application/json"}));
  a.download="Petit-Kitchen.json";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
async function copyList() {
  const lines=menu().rows.filter(x=>x.missing).map(x=>K.title(x.name)+(x.q?" ("+K.quality[x.q]+")":"")+" ×"+x.missing);
  const text=Locale.t(["Petit Planet · Осталось собрать", ...lines].join("\n"));
  try { await navigator.clipboard.writeText(text); toast("Список скопирован"); }
  catch {
    showModal(modalTitle("copy","Список для копирования")+`<div class="modal-content guide"><textarea readonly rows="8">${esc(text)}</textarea></div>`);
    dlg.querySelector("textarea").select();
  }
}
function setQty(el,n) {
  const {qty:scope,id}=el.dataset;
  if(scope==="stock") return changeStock(id,n);
  el.value=n;
  el.previousElementSibling.disabled=n<=+el.min;
  el.nextElementSibling.disabled=n>=+el.max;
  if(scope==="menu") {
    const r=byId.get(id);
    state.plan[id]=n; save();
    el.closest(".menu-row").querySelector("small").textContent=(r.tool||r.type)+(r.energy?" · +"+r.energy*n+" силы":"");
    $("#portions-total").textContent=servings(sum(state.plan));
    $("#total-energy").textContent="+"+totalEnergy();
    $("#shopping").innerHTML=shopping();
    renderHeader();
  }
  if(scope==="dish") {
    amount=n;
    const a=K.allocate(K.needs([[current,n]]),supply);
    $("#dish-sale").innerHTML=saleDetails(current,a,n);
    $("#portions-list").innerHTML=a.rows.map(itemRow).join("");
  }
}
function toggle(k,id) {
  state[k]=state[k].includes(id)?state[k].filter(x=>x!==id):[...state[k],id];
  save();
}
function resetAfter(message) {
  dlg.close();
  save(); calculate(); render(); toast(message);
}
document.addEventListener("click", e=>{
  const b=e.target.closest("[data-action]");
  if (!b) return;
  const {action,id}=b.dataset;
  if (action.endsWith("-inc") || action.endsWith("-dec")) {
    const input=b.parentElement.querySelector("input");
    const n=+input.value+(action.endsWith("-inc")?1:-1);
    setQty(input,Math.max(+input.min,clamp(n,+input.max)));
    return;
  }
  switch(action) {
    case "home": case "book": navigate("book"); break;
    case "plan": case "fav": case "garden": case "wiki": case "profile": navigate(action); break;
    case "profile-wiki": navigate("wiki");break;
    case "profile-import": $("#profile-file").click();break;
    case "profile-browser": browserProfileImport();break;
    case "profile-apply": {
      const p=Profile.fromResponses($("#profile-basic").value,$("#profile-stats-response").value);
      if(!p){$("#profile-error").textContent=Profile.t("responseError");break;}
      state.profile=p;save();dlg.close();renderProfile();toast(Profile.t("imported"));break;
    }
    case "scan": openScanner(); break;
    case "available": navigate("book",true); break;
    case "stock": stockEditor(); break;
    case "help": help(); break;
    case "theme": state.dark=!state.dark;save();renderHeader();break;
    case "view": state.list=id==="list";save();render();break;
    case "ready": f.ready=!f.ready;render();break;
    case "reset":f=blankFilters();render();break;
    case "remove-filter":f[id]="";render();break;
    case "filters": filters();break;
    case "apply":
      for (const select of dlg.querySelectorAll("select")) f[select.dataset.filter]=select.value;
      dlg.close();render();break;
    case "clear-extra":for(const key of extraKeys)f[key]="";dlg.close();render();break;
    case "close":dlg.close();break;
    case "favorite":
      toggle("fav",id);
      if(dlg.open) b.outerHTML=favorite(byId.get(id));
      if(page==="book"||page==="fav")renderCards();
      break;
    case "cooked":
      toggle("cooked",id); detail(current,amount);
      if(page==="book"||page==="fav")renderCards();
      break;
    case "detail": detail(byId.get(id),state.plan[id]||1); break;
    case "add":
      if (state.plan[id]) {navigate("plan"); break;}
      state.plan[id]=1;save();renderHeader();renderCards();
      toast("Блюдо добавлено","plan","Открыть план");break;
    case "put":
      state.plan[id]=amount;dlg.close();save();render();
      toast("План обновлён",page==="plan"?"":"plan","Открыть план");break;
    case "stock-tab": currentStockTab=id;stockQuery="";$("#stock-query").value="";renderStock();break;
    case "clear-stock": confirmAction("Очистить запасы?","Все количества станут равны нулю. План и избранное сохранятся.","Очистить","zero-stock");break;
    case "zero-stock":state.stock={};resetAfter("Запасы очищены");break;
    case "remove":delete state.plan[id];save();render();break;
    case "clear-plan":confirmAction("Очистить план?","Блюда будут удалены из плана. Запасы останутся без изменений.","Очистить","zero-plan");break;
    case "zero-plan":state.plan={};resetAfter("План очищен");break;
    case "copy":copyList();break;
    case "finish":confirmAction("Всё приготовлено?","Вычесть продукты из запасов, отметить блюда как приготовленные и очистить план?","Подтвердить","consume");break;
    case "consume": {
      const a=menu();
      if (!a.ready) return;
      undo={stock:{...state.stock},plan:{...state.plan},cooked:[...state.cooked]};
      for (const [k,v] of Object.entries(a.used)) {
        state.stock[k]-=v;
        if(!state.stock[k])delete state.stock[k];
      }
      state.cooked=[...new Set([...state.cooked,...Object.keys(state.plan)])];
      state.plan={};save();calculate();navigate("book");
      toast("Продукты списаны","undo","Отменить");break;
    }
    case "undo":
      if(undo){Object.assign(state,undo);undo=null;save();calculate();navigate("plan");toast("План восстановлен");}
      break;
    case "export":download();break;
    case "import":$("#restore").click();break;
    case "restore":
      if(imported){shared=null;setFragment("");state=imported;imported=null;historyGrid=[];draft=null;previousStock=null;save();calculate();navigate("book");toast("Данные загружены");}
      break;
  }
  if(!["add","put","consume","copy","undo","restore","zero-stock","zero-plan"].includes(action)) $("#toast").classList.remove("show");
});
document.addEventListener("input",e=>{
  const el=e.target;
  if(el.id==="query"){f.query=el.value;renderCards();}
  if(el.id==="stock-query"){stockQuery=el.value;renderStock();}
  if(el.dataset.qty && el.value!=="")setQty(el,Math.max(+el.min,clamp(el.value,+el.max)));
});
document.addEventListener("change",async e=>{
  const el=e.target;
  if(el.dataset.pricing){
    const key=el.dataset.pricing;
    state.pricing[current.id]=prices.settings({...state.pricing[current.id],[key]:+el.value});
    save();
    const a=K.allocate(K.needs([[current,amount]]),supply);
    $("#dish-sale").innerHTML=saleDetails(current,a,amount);
    $(`[data-pricing="${key}"]`).focus({preventScroll:true});
    if(page==="book"||page==="fav")renderCards();
    if(page==="plan"&&$("#shopping"))$("#shopping").innerHTML=shopping();
    if(page==="wiki")wiki.refresh();
    return;
  }
  if(el.dataset.filter) {
    if(!dlg.open){f[el.dataset.filter]=el.value;render();}
    else {
      el.previousElementSibling.previousElementSibling.textContent=el.selectedOptions[0].textContent;
      el.parentElement.classList.toggle("picked",!!el.value);
    }
  }
  if(el.dataset.qty) {
    const n=Math.max(+el.min,clamp(el.value,+el.max));
    if(el.value==="")setQty(el,n);
  }
  if(el.id==="restore" && el.files.length) {
    try {
      if(el.files[0].size>1000000) throw Error();
      imported=normalize(JSON.parse(await el.files[0].text()));
      if(!imported.planet && state.planet)imported.planet=state.planet;
      confirmAction("Загрузить копию?","Текущие запасы, семена, кусты, огород, план и отметки будут заменены данными из файла.","Загрузить","restore");
    } catch {el.value="";dlg.close();toast("Не удалось прочитать файл Petit Kitchen");}
  }
});
document.addEventListener("keydown",e=>{
  if(e.key==="/"&&!dlg.open&&$("#query")&&!e.target.matches("input,select,textarea")) {
    e.preventDefault();$("#query").focus();
  }
  if(e.key==="Enter"&&e.target.matches("input[data-qty]"))e.target.blur();
});
dlg.addEventListener("click", e=>{
  if (e.target!==dlg) return;
  const rect=dlg.getBoundingClientRect();
  if (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dlg.close();
});
dlg.addEventListener("close",()=>{
  if (!dlg.open) {
    document.documentElement.classList.remove("dialog-open");
    if (dlg.matches(".pantry, .scan-dialog")) render();
    dlg.innerHTML="";
  }
});
let scanRows=[], scannedFiles=new Set(), scanRun=0, models, tables={},previousStock;
const scanButton=()=>`<input type="file" id="photos" hidden multiple accept="image/png,image/jpeg,image/webp"><label for="photos" class="secondary" tabindex="0">${icon("upload",18)}Выбрать файлы</label>`;
function openScanner(){
  scanRun++;scanRows=[];scannedFiles.clear();
  showModal(modalTitle("camera","Рюкзак по скриншоту")+`<div class="modal-content scan-body">
    <div class="dropbox">${icon("camera",38)}<h3>Перетащи сюда скриншоты</h3>
    <p>Или вставь из буфера через Ctrl + V</p>${scanButton()}</div>
    <p class="note">Захвати круглые ячейки целиком вместе с цифрами. Подойдут и несколько разных частей рюкзака. Не дублируй ряды на соседних снимках.</p>
    <p class="note">Обработка на этом устройстве. Проверь результаты перед добавлением.</p>
  </div>`,"scan-dialog");
}
function pixels(image,w,h){
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(image,0,0,w,h);
  return {im:ctx.getImageData(0,0,w,h),canvas};
}
async function loadModels(){
  const items=BagVision.library(specimens,plants,catalog);
  for(let i=0;i<items.length;i+=40)await Promise.all(items.slice(i,i+40).map(async item=>{
    const a=new Image();a.src=media(item.id);await a.decode();
    item.im=pixels(a,a.naturalWidth,a.naturalHeight).im;
  }));
  return items;
}
async function scanFiles(files){
  files=Array.from(files).filter(f=>/^image\/(png|jpeg|webp)$/.test(f.type));
  if(!dlg.open || !dlg.classList.contains("scan-dialog"))openScanner();
  const run=++scanRun;
  showModal(modalTitle("camera","Распознавание")+`<div class="modal-content"><p id="reading">Сравниваю значки и читаю числа…</p></div>`,"scan-dialog");
  let notes=[];
  if(!files.length)notes.push("Выбери PNG, JPEG или WebP.");
  try {
    const refs=await (models??=loadModels());
    for(const file of files){
      if(run!==scanRun || !dlg.open)return;
      $("#reading").textContent="Обрабатываю "+file.name;
      try{
        const bmp=await createImageBitmap(file);
        const scale=Math.min(1,3600/bmp.width,3400/bmp.height);
        const {im,canvas}=pixels(bmp,Math.round(bmp.width*scale),Math.round(bmp.height*scale));bmp.close();
        const slots=BagVision.slots(im);
        if(!slots.length||slots.length>180){notes.push("Не удалось выделить ячейки. Обрежь снимок до области рюкзака.");continue}
        // Include quantity digits so a changed stack at the same position is a new image.
        let hash=2166136261;
        for(let i=0;i<im.data.length;i++)hash=Math.imul(hash^im.data[i],16777619);
        const signature=[im.width,im.height,hash].join("/");
        if(scannedFiles.has(signature)){notes.push("Повторный снимок пропущен.");continue}
        scannedFiles.add(signature);
        for(let i=0;i<slots.length;i++){
          if(i%10===0)await new Promise(resolve=>requestAnimationFrame(resolve));
          if(run!==scanRun || !dlg.open)return;
          const c=slots[i],refsForColor=tables[c.tag]??=BagVision.prepare(refs,c.tag);
          const rec=BagVision.analyze(im,c,refsForColor);
          if(c.tag===0 && plants.some(p=>p.name===rec.name))rec.q=-1;
          const sample=document.createElement("canvas");
          sample.width=sample.height=96;
          sample.getContext("2d").drawImage(canvas,c.x-c.d*.55,c.y-c.d*.55,c.d*1.1,c.d*1.1,0,0,96,96);
          scanRows.push({...rec,sample,include:!!rec.name,number:scannedFiles.size});
        }
      }catch{notes.push("Снимок не прочитан. Попробуй файл PNG с исходным разрешением.")}
    }
  }catch{models=null;notes.push("Не удалось загрузить образцы. Открой автономный файл Petit-Kitchen.html.")}
  if(run===scanRun && dlg.open)reviewScan(notes.join(" "));
}
function reviewScan(note){
  const row=(s,index)=>`<div class="scan-row" data-index="${index}">
    <input type="checkbox" aria-label="Учесть ячейку ${index+1}" ${s.include?"checked":""}>
    <span class="sample"></span>
    <div><select aria-label="Продукт ${index+1}" data-field="name"><option value="">Пропустить</option>${K.products.map(n=>`<option value="${esc(n)}" ${s.name===n?"selected":""}>${n}</option>`).join("")}</select>
    <small>${esc(s.label)}${s.unsure&&s.name?" · проверь":""} · снимок ${s.number}</small></div>
    <input type="number" min="1" max="999" data-field="n" value="${s.n}" aria-label="Количество ${index+1}">
    <select aria-label="Качество ${index+1}" data-field="q">${[-1,0,1,2].map(q=>`<option value="${q}" ${q===s.q?"selected":""}>${K.quality[q]}</option>`).join("")}</select></div>`;
  const entries=scanRows.map(row);
  const chosen=entries.filter((_,i)=>scanRows[i].name),others=entries.filter((_,i)=>!scanRows[i].name);
  showModal(modalTitle("camera","Проверь распознавание")+`<div class="modal-content scan-body">
    <div class="more"><b>Найдено продуктов · ${chosen.length} из ${entries.length} ячеек</b>${scanButton()}</div>
    <p class="note">${esc(note)} Без цифры принято 1 шт. Рыбы и цветы объединяются по кулинарной группе. Неизвестные предметы пропускаются.</p>
    ${chosen.join("")}
    ${others.length?`<details><summary>Пропущенные ячейки · ${others.length}</summary>${others.join("")}</details>`:""}
    </div><div class="modal-actions"><select aria-label="Способ добавления" id="merge"><option value="set">Обновить найденные</option><option value="add">Прибавить к запасам</option></select>
    ${btn("accept-scan","В запасы","primary")}</div>`,"scan-dialog");
  for(const row of dlg.querySelectorAll(".scan-row"))row.querySelector(".sample").append(scanRows[row.dataset.index].sample);
  for(const row of dlg.querySelectorAll(".scan-row"))row.querySelector('[data-field=q] option').disabled=!plants.some(p=>p.name===scanRows[row.dataset.index].name);
  updateScan();
}
function updateScan(){
  const total=scanRows.reduce((n,r)=>n+(r.include&&r.name?r.n:0),0);
  const b=dlg.querySelector('[data-action="accept-scan"]');
  b.disabled=!total;
  b.textContent="В запасы · "+total+" шт.";
}
function acceptScan(){
  const totals={};
  for(const row of scanRows)if(row.include&&row.name){
    const id=K.key(row.name,row.q);
    totals[id]=(totals[id]||0)+row.n;
  }
  const next={...state.stock};
  for(const [id,n] of Object.entries(totals))next[id]=n+($("#merge").value==="add"?(next[id]||0):0);
  if(Object.values(next).some(n=>n>999)){
    const info=dlg.querySelector(".note");
    info.textContent="Больше 999 единиц в одной группе. Уменьши количество или выбери обновление.";
    info.scrollIntoView({block:"center"});return;
  }
  previousStock=state.stock;state.stock=next;
  save();calculate();dlg.close();render();toast("Запасы обновлены","undo-scan","Отменить");
}
document.addEventListener("change",e=>{
  if(e.target.id==="photos")scanFiles(e.target.files);
  const row=e.target.closest(".scan-row");
  if(!row)return;
  const r=scanRows[row.dataset.index],el=e.target,k=el.dataset.field;
  if(k==="name"){
    r.name=el.value;r.include=!!r.name;
    const grade=row.querySelector('[data-field=q]');
    grade.options[0].disabled=!plants.some(p=>p.name===r.name);
    if(r.q===-1&&grade.options[0].disabled){r.q=0;grade.value=0}
  }else if(k==="q")r.q=+el.value;
  else if(k==="n"){el.value=Math.max(1,clamp(el.value));r.n=+el.value}
  else r.include=el.checked&&!!r.name;
  row.querySelector('input[type="checkbox"]').checked=r.include;
  updateScan();
});
document.addEventListener("click",e=>{
  const act=e.target.closest("button")?.dataset.action;
  if(act==="accept-scan")acceptScan();
  if(act==="undo-scan"&&previousStock){state.stock=previousStock;previousStock=null;resetAfter("Запасы восстановлены")}
});
document.addEventListener("paste",e=>{
  if(e.clipboardData?.files.length){e.preventDefault();scanFiles(e.clipboardData.files)}
});
document.addEventListener("dragover",e=>{if(e.dataTransfer.types.includes("Files"))e.preventDefault()});
document.addEventListener("drop",e=>{
  if(e.dataTransfer.files.length){e.preventDefault();scanFiles(e.dataTransfer.files)}
});
document.addEventListener("keydown",e=>{if(e.target.htmlFor==="photos"&&["Enter"," "].includes(e.key))$("#photos").click()});
dlg.addEventListener("close",()=>{if(!dlg.open){scanRun++;scanRows=[];scannedFiles.clear()}});
let focusCell=26,brush=0,paint=0,historyGrid=[],dragging=false;
const G=Garden;
let draft=null;
function companion(kind){
  return plants.findIndex((p,i)=>i!==kind&&p.days===plants[kind].days);
}
function seedSource(kind){
  const name=plants[kind].name;
  const level={"Пшеница":3,"Помидор":3,"Дыня":5,"Рис":2,"Картофель":4,"Ананас":4,"Капуста":6,"Острый перчик":2,"Кукуруза":5,"Клубника":7,"Огурец":7,"Морковь":4,"Баклажан":6}[name];
  if(level)return "Магазин Гленна, фермерство ур. "+level;
  return name==="Маракуйя"?"События соседей":"Исследование островков";
}
const materialName=v=>v%5===1?"Семена · "+cropTitle(v):cropTitle(v);
const materialField=(v,label)=>`<label>${cropImage(v)}<span>${label}</span>
  <input type="number" min="0" max="999" inputmode="numeric" placeholder="0" data-material="${v}" value="${state.materials[v]||""}" aria-label="${materialName(v)}"></label>`;
function materialRow(kind){
  return [1,3,2].map((form,i)=>materialField(5*kind+form,["Семена","Наливные","Удивительные"][i])).join("");
}
function openMaterials(){
  const kinds=plants.map((_,i)=>i).sort((a,b)=>Number(b===draft.kind)-Number(a===draft.kind)||plants[a].name.localeCompare(plants[b].name,"ru"));
  showModal(modalTitle("sprout","Семена и кусты")+`<div class="modal-content">
    <p class="note">Укажи свободные семена и взрослые кусты с плодами. Пустое поле означает ноль. Сохраняю изменения сразу.</p>
    <div class="supply-head"><span>Культура</span><span>Семена</span><span>Наливные</span><span>Удивительные</span></div>
    ${kinds.map(i=>`<div class="supply-row"><b>${plants[i].name}</b>${materialRow(i)}</div>`).join("")}
    </div><div class="modal-actions"><span class="note">Запасы кухни хранятся отдельно.</span>${btn("close","Готово","primary")}</div>`,"supplies");
}
function supplies(d){
  return `<div class="supply-box">
    <div class="supply-title"><label><input id="limit-plants" type="checkbox" ${state.limited?"checked":""}>Учитывать мои запасы</label>
    ${btn("all-plants",icon("basket",17)+"Все культуры","text-btn")}</div>
    <div class="supply-inline"><b>${plants[d.kind].name}</b>${materialRow(d.kind)}</div>
    ${d.form===2?`<div class="supply-inline"><b>${plants[d.partner].name}</b>${materialRow(d.partner)}</div>
    <p class="note">Сначала использую выбранную культуру рядом, затем другие доступные виды.</p>`:""}
    <p class="note">Введи количество и нажми «Расставить». Пустое поле означает 0. Запасы не списываются.</p>
    <div id="supply-result" aria-live="polite"></div></div>`;
}
function missingList(missing){
  return Object.entries(missing).map(([v,n])=>{
    const form=v%5,kind=G.crop(v),source=seedSource(kind);
    const tip=form===1?source+(source.startsWith("Магазин")?" · за "+n+" шт. — "+n*2+" ⭐":"")+
      (draft.form===2&&kind!==draft.kind?". Для соседства подойдёт и другой вид.":""):
      (form===3?"Посей эту культуру плотной группой.":"Окружи росток растениями другого вида.")+" Поливай ежедневно. Перенеси взрослый куст лопатой, сохрани плоды. Семена — "+source+".";
    return `<div class="supply-missing">${cropImage(v)}<div><b>${materialName(v)} × ${n}</b><p>${tip}</p>
      ${form===1?"":btn("grow-parent","Подобрать схему для куста","text-btn",v)}</div></div>`;
  }).join("");
}
const calculatePlanting=()=>Nursery.plan(state.garden,draft,plants[draft.kind].days,state.materials);
let supplyTimer;
function showSupplyPreview(result){
  clearTimeout(supplyTimer);
  const view=$("#supply-result");
  if(!view)return;
  if(!state.limited){view.innerHTML="";return}
  const {report,capacity,missing,first,over,used}=result||calculatePlanting();
  if(over){
    view.innerHTML=`<div class="goal-warning">Для сохранения прежней схемы не хватает материалов. Сними «Только свободные клетки», чтобы перестроить грядку.${missingList(over)}</div>`;return;
  }
  const n=report.good.length;
  if(!capacity){view.innerHTML='<div class="goal-warning">Нет места для этой схемы. Освободи клетки или разреши перестроить грядку.</div>';return}
  const costs=Object.entries(used).map(([v,num])=>`<span>${cropImage(v)}${materialName(v)} · ${num} из ${state.materials[v]}</span>`).join("");
  const short=Object.keys(missing).length>0;
  view.innerHTML=`<div class="supply-summary">
    <strong>${n?"Можно разместить · "+plural(n,"подходящий росток","подходящих ростка","подходящих ростков"):"Для первой посадки не хватает"}</strong>
    ${n?`<div class="supply-cost">${costs||"Уже растут на грядке"}</div>`:missingList(first&&Object.keys(first).length?first:missing)}
    ${short?`<details><summary>Чего не хватает для полной схемы · ${plural(capacity,"росток","ростка","ростков")}</summary>
    <p class="note">Расчёт для всей схемы с учётом запасов. Количества для первой попытки уже включены.${draft.form===2?" Соседнюю культуру можно заменить другим видом.":""}</p>
    ${missingList(missing)}</details>`:'<p class="note">Для полной схемы всего хватает.</p>'}
    ${draft.keep?'<p class="note">Уже занятые вручную клетки не требуют новых материалов. Прошлая авторасстановка по запасам учитывается в расходе.</p>':""}
  </div>`;
}
document.addEventListener("input",e=>{
  const v=e.target.dataset.material;
  if(!v)return;
  const n=clamp(e.target.value);
  if(n)state.materials[v]=n;else delete state.materials[v];
  if(e.target.value!==""&&String(n)!==e.target.value)e.target.value=n;
  for(const field of document.querySelectorAll(`[data-material="${v}"]`))if(field!==e.target)field.value=n||"";
  state.limited=true;$("#limit-plants").checked=true;
  save();$("#goal-error").hidden=true;
  clearTimeout(supplyTimer);supplyTimer=setTimeout(showSupplyPreview,140);
});
document.addEventListener("focusin",e=>{if(e.target.dataset.material)e.target.select()});
function goalControls(g){
  const d=draft??={...(g.goal||{kind:brush,form:4,partner:companion(brush),keep:false})};
  const p=plants[d.kind];
  const options=(ids,selected,label)=>ids.map(i=>`<option value="${i}" ${i===selected?"selected":""}>${label(i)}</option>`).join("");
  const kinds=plants.map((_,i)=>i);
  const choose=(key,title,values)=>`<label>${title}<select data-goal="${key}">${values}</select></label>`;
  return `<section class="panel goal-box">
    <div class="goal-controls">
      <div class="goal-heading">${img(p.art[d.form])}<h3>Хочу вырастить</h3></div>
      ${choose("kind","Культура",options(kinds,d.kind,i=>plants[i].name))}
      ${choose("form","Качество урожая",options([1,3,2,4,0],d.form,i=>i===1?"Обычный урожай":p.forms[i]))}
      ${d.form===2?choose("partner","Культура рядом",options(kinds.filter(i=>i!==d.kind),d.partner,i=>plants[i].name)):""}
      ${btn("auto-grow",icon("spark")+"Расставить","primary")}
    </div>
    <div class="goal-caption">
      <label><input type="checkbox" data-goal="keep" ${d.keep?"checked":""}>Только свободные клетки</label>
      <span>${d.keep?"Сохраню занятые клетки":"Заменю посадки на поле "+g.w+"×"+g.h} и настрою уход за всей грядкой.</span>
      ${btn("rollback",icon("back",15)+"Отменить","text-btn","","Отменить изменение грядки",historyGrid.length?"":"disabled")}
    </div>
    ${supplies(d)}
  </section>`;
}
function autoGrow(){
  const goal={...draft},p=plants[goal.kind];
  const result=state.limited?calculatePlanting():G.arrange(state.garden,goal,p.days);
  const {garden,report}=result;
  const alert=$("#goal-error");
  if(!report?.good.length){
    if(state.limited){
      showSupplyPreview(result);
      $("#supply-result").scrollIntoView({block:"nearest"});
      toast("Грядка сохранена без изменений");
      return;
    }
    alert.hidden=false;
    alert.textContent=goal.form===4?"Нет места для пары взрослых кустов и ростков. Освободи квадрат 2×2 или сними ограничение.":"Среди свободных клеток нет подходящего места. Освободи участок или сними ограничение.";
    return;
  }
  checkpoint();
  state.garden=garden;brush=goal.kind;paint=0;focusCell=report.pick;
  saveGarden();renderGarden();
  if(window.innerWidth<=795)$("#goal-result").scrollIntoView({block:"start"});
}
function drawGoal(){
  const g=state.garden,view=$("#goal-result");
  if(!g.goal){view.hidden=true;return}
  const {kind,form}=g.goal,p=plants[kind],seed=kind*5+1;
  const a=G.inspect(g,p.days),n=a.good.length,rare=form===2||form===3;
  const items=Array.from(a.counts).sort(([x],[y])=>Number(y===seed)-Number(x===seed)||x-y);
  const name=v=>v%5===1?"Семена · "+cropTitle(v)+"<small>"+seedSource(G.crop(v))+"</small>":(v%5===2?"У":"Н")+" · "+cropTitle(v)+"<small>Взрослый куст с плодами</small>";
  const needs=items.map(([v,count])=>`<div>${cropImage(v)}<span>${name(v)}</span><b>× ${count}</b></div>`).join("");
  const advice=[
    "Для низкого качества оставь посадки без полива и удобрений.",
    "Поливай каждый день самостоятельно. Обойдись без удобрения и помощи друга, чтобы повысить шанс обычного урожая.",
    "Окружи каждый целевой росток другими культурами. Соседи того же вида повышают вес наливной формы. Оставь соседей до созревания.",
    "Сажай плотно, одним видом. Три и более одинаковых соседа дают дополнительный бонус. Чаще проверяй грядку на вредителей.",
    "Поставь взрослые кусты Н и У одного вида рядом. Переноси их лопатой, не срывая плоды. На свободных местах в квадрате 2×2 посей ту же культуру."
  ];
  const warning=!n?"На поле нет подходящих ростков. Проверь схему или нажми «Расставить».":
    form===4&&!g.unlocked?"Сначала открой сказочный урожай в GreenNote. Затем отметь открытие в настройках ухода.":
    a.rate<a.max?"Уход изменился. Верни рекомендуемые настройки, чтобы повысить шанс.":"";
  const chance=rare?"Шанс двух редких форм вместе":"Шанс на подходящий росток";
  const care=form>=2?` Поливай каждый день, убирай вредителей. Внеси «Суперкачество» один раз на каждый целевой росток.${n?" Таких клеток — "+n+".":""}`:"";
  const countText=form===4?"С парой кустов":form===2?"Только с другими видами":form===3?"Без других видов":"Целевые ростки";
  const different=Object.keys(g.goal).some(k=>g.goal[k]!==draft[k]);
  view.hidden=false;
  view.innerHTML=`<div class="focus-title">${img(p.art[form])}<div><small>На грядке · до первого сбора ${p.days===1?"1 день":"2 дня"}</small>
    <h3>${form===1?"Обычный урожай · "+p.name:p.forms[form]}</h3></div></div>
    ${different?'<p class="goal-warning">Выбрана новая цель. Нажми «Расставить», чтобы применить её.</p>':""}
    <div class="goal-stats"><div><b>${n} из ${a.targets.length}</b>${countText}</div>
    <div><b>${n?a.rate+"%":"—"} <small>макс. ${a.max}%</small></b>${chance}</div></div>
    ${rare?'<p class="note">Точная доля выбранной формы неизвестна. Схема подбирает соседей в её пользу.</p>':""}
    ${warning?`<div class="goal-warning">${warning} ${n&&form===4&&!g.unlocked?btn("mark-unlocked","Уже открыто в игре","text-btn"):n?btn("reset-care","Настроить уход","text-btn"):""}</div>`:""}
    <h3 class="needs-title">Что нужно для всей грядки</h3>
    <div class="goal-needs">${needs||"Грядка пуста"}</div>
    <p class="advice">${advice[form]}${care}</p>
    ${form===4?`<details><summary>Как получить взрослые кусты</summary><p class="note">Сначала выбери «${p.forms[3]}» и нажми «Расставить». Сохрани созревшие кусты с плодами. Повтори для цели «${p.forms[2]}», затем вернись к сказочной форме.</p></details>`:""}
    <p class="note">Зелёная точка отмечает подходящий росток. Прогноз по ${link("https://gamesdb.gg/petit-planet/ru/crops","GamesDB")}.</p>
    ${btn("view-grid",icon("grid",16)+"Показать грядку","text-btn grid-jump")}`;
  for(const i of a.good)$(`[data-action=cell][data-id="${i}"]`).classList.add("target-plant");
}
const cropImage=(v,css="")=>img(plants[G.crop(v)].art[v%5],css);
const cropTitle=v=>v?plants[G.crop(v)].forms[v%5]:"Пусто";
const coord=i=>String.fromCharCode(65+i%12)+(Math.floor(i/12)+1);
function checkpoint(){
  historyGrid.push(JSON.stringify(state.garden));
  if(historyGrid.length>35)historyGrid.shift();
}
function renderGarden(){
  const g=state.garden;
  if(!G.visible(g,focusCell%12,Math.floor(focusCell/12)))focusCell=0;
  const dim=(k,title)=>`<label>${title}<select data-garden="${k}">${Array.from({length:11},(_,i)=>`<option ${g[k]===i+2?"selected":""}>${i+2}</option>`).join("")}</select></label>`;
  $("#main").innerHTML=`<section class="garden">
  <div class="section-title garden-header"><h1>${shared?W("received"):"Мой огород"}</h1><div class="share-actions">${btn("guide",icon("book")+"Как скрещивать","secondary")}${btn("share-garden",icon("link")+W("share"),"primary")}</div></div>
  ${shared?`<section class="share-preview"><p>${W("preview")}</p><div class="share-actions">${btn("my-garden",W("back"),"secondary")}${btn("replace-garden",W("replace"),"primary")}</div></section>`:""}
  ${goalControls(g)}
  <div id="goal-error" class="goal-warning" role="alert" hidden></div>
  <div class="garden-layout">
    <section class="panel plot">
      <div class="section-title"><h3>Схема посадок</h3><div class="dimensions">${dim("w","Ширина")}${dim("h","Высота")}</div></div>
      <div class="seeds">${plants.map((p,j)=>btn("seed",img(p.art[1]),"seed"+selected(brush===j),j,p.name,"aria-pressed="+(brush===j))).join("")}</div>
      <div class="tools">${btn("paint",icon("search",16)+"Осмотр","chip"+selected(!paint),0)}
       ${[1,3,2].map((form,j)=>btn("paint",cropImage(brush*5+form)+["Семена","Наливной","Удивительный"][j],"chip"+selected(paint===form),form)).join("")}
       ${btn("paint",icon("x",17)+"Ластик","chip"+selected(paint===-1),-1)}</div>
      <p class="note">${paint===0?"Выбери клетку для прогноза. Чтобы посадить, выбери культуру выше.":paint===-1?"Проведи по клеткам, которые хочешь очистить.":cropTitle(brush*5+paint)+" · "+(paint===1?"Нажми или проведи по клеткам для посадки.":"Отметь взрослый куст на грядке.")}</p>
      <div class="ground"><div class="field" style="--cols:${g.w}" aria-label="Грядка"></div></div>
      <div class="section-title plot-foot"><span id="seed-total"></span><div class="choices">${btn("rollback",icon("back",16)+"Отменить","text-btn")}${btn("empty-plot","Очистить","text-btn")}</div></div>
      <h3>Быстрые схемы</h3><p class="note">Размести образец для культуры «${plants[brush].name}» около выбранной клетки. Остальная грядка сохранится.</p>
      <div class="tools">${["Наливной","Удивительный","Сказочный"].map((n,j)=>btn("pattern",cropImage(brush*5+[3,2,4][j])+n,"chip",j)).join("")}</div>
    </section>
    <div class="garden-info"><div class="panel" id="goal-result" hidden></div><div class="panel" id="forecast"></div>
    <details class="panel care" open><summary>Уход за грядкой</summary>
      <label>Полив<select data-garden="water">${["Не поливал","Один день","Каждый день"].map((n,j)=>`<option value="${j}" ${g.water===j?"selected":""}>${n}</option>`).join("")}</select></label>
      ${[["friend","Друг помогает с поливом"],["fertilizer","Удобрение «Суперкачество»"],["pests","Вредители весь период"],["unlocked","Сказочный урожай открыт"]].map(([k,n])=>`<label><input type="checkbox" data-garden="${k}" ${g[k]?"checked":""}>${n}</label>`).join("")}
      <p class="note">Уход применяется ко всей схеме. Прогноз — на первый урожай.</p>
    </details></div>
  </div></section>`;
  drawCells();
}
function drawCells(){
  const g=state.garden,field=$(".field");
  let html="",count=0;
  for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++){
    const i=G.id(x,y),v=g.cells[i],form=v%5;
    if(v)count++;
    html+=btn("cell",v?cropImage(v)+(form>1?`<b>${form===2?"У":"Н"}</b>`:""):icon("plus",14),"cell"+selected(i===focusCell),i,coord(i)+" · "+cropTitle(v));
  }
  field.innerHTML=html;
  $("#seed-total").textContent="Занято "+count+" из "+g.w*g.h;
  for(const b of document.querySelectorAll('[data-action="rollback"]'))b.disabled=!historyGrid.length;
  $("#goal-error").hidden=true;
  clearTimeout(supplyTimer);
  if(dragging)supplyTimer=setTimeout(showSupplyPreview,180);else showSupplyPreview();
  drawGoal();
  drawForecast();
}
function drawForecast(){
  const g=state.garden,val=g.cells[focusCell],i=val?G.crop(val):brush,p=plants[i],a=G.forecast(g,focusCell,p.days);
  const title=`<div class="focus-title">${cropImage(val||brush*5+1)}<div><small>Клетка ${coord(focusCell)} · ${val?(val%5===1?"Росток":"Взрослый куст"):"Пусто"}</small><h3>${val?cropTitle(val):"Посадить "+p.name.toLowerCase()+"?"}</h3></div></div>`;
  const view=$("#forecast");
  if(!val){view.innerHTML=title+btn("place","Посадить","primary wide");return}
  const goal=g.goal?.kind===i?g.goal.form:null;
  const tipForGoal=goal===0?"Для невзрачного урожая оставь эту клетку без полива.":goal===1?"Поливай сам каждый день без удобрения.":goal===2?(a.same?"Замени соседей того же вида другой культурой.":"Оставь вокруг ростка другие виды до сбора."):goal===3?(a.different?"Замени соседей других видов этой же культурой.":"Держи рядом хотя бы три куста того же вида."):null;
  if(val%5===1&&a.pair){
    const parents=new Set(a.squares.flat().filter(j=>g.cells[j]%5>1&&G.crop(g.cells[j])===i));
    for(const j of parents)$(`[data-action=cell][data-id="${j}"]`).classList.add("parent-plant");
  }
  const rareLabel=a.same&&!a.different?"Группа одного вида помогает получить наливной плод.":a.different&&!a.same?"Смешанная посадка помогает получить удивительный плод.":a.near.length?"Соседи поддерживают обе редкие формы. Для наливного плода собери один вид, для удивительного добавь другие.":"Для наливного плода посади рядом тот же вид, для удивительного попробуй другие культуры.";
  const tip=!a.pair?"Для сказочного плода размести в одном квадрате 2×2 взрослые наливной и удивительный кусты этой культуры вместе с ростками.":!g.unlocked?"Пара есть. Проверь открытие сказочного урожая в GreenNote и отметь его в уходе.":!a.potential?"Пара есть, но не хватает очков качества. Проверь полив и вредителей.":"Есть пара в квадрате 2×2. Не собирай взрослые плоды до созревания соседних ростков.";
  const item=(indices,label,rate)=>`<div class="chance"><span>${indices.map(j=>img(p.art[j])).join("")}</span><div>${label}<div class="bar"><i style="width:${rate}%"></i></div></div><b>${rate}%</b></div>`;
  const parents=`<div class="pair">${[3,2,4].map((j,k)=>(k===0?"":k===1?"<b>+</b>":icon("arrow"))+'<span>'+cropImage(5*i+j)+p.forms[j]+'</span>').join("")}</div>`;
  const neighbors=`<div class="neighbors">${a.near.map(v=>`<span title="${cropTitle(v)}">${cropImage(v)}</span>`).join("")}</div>`;
  view.innerHTML=title+`<p class="note">Рядом своего вида — ${a.same}, других — ${a.different}</p>${neighbors}
    ${val%5===1?`<div class="score">${p.days===1?"1 день":"2 дня"} до сбора · ${a.score} очков качества</div>
    ${a.low?item([0],"Невзрачный",a.low):""}
    ${item([1],"Обычный",a.normal)}${item([3,2],"Наливной или удивительный",a.rare)}
    ${item([4],"Сказочный",a.gold)}
    <p class="note">Оценка по таблице ${link("https://gamesdb.gg/petit-planet/ru/crops","GamesDB")}. Шанс двух редких форм общий.${a.potential&&!a.gold?" Ещё "+a.potential+"% таблицы относятся к недоступной сказочной форме. Перераспределение неизвестно.":""}</p>
    ${goal===4?"":`<p class="advice">${tipForGoal||((a.score<p.days*1000?"Поливай каждый день и убери вредителей. ":a.potential<8&&!g.fertilizer?"Попробуй «Суперкачество» для повышения шанса. ":"")+rareLabel)}</p>`}`:
    '<p class="advice">Это уже зрелый куст. Оставь его на грядке и выбери соседний росток, чтобы увидеть его шансы.</p>'}
    ${goal===null||goal===4?parents+'<p class="note">'+tip+'</p>':""}`;
}
function paintCell(i){
  focusCell=i;
  if(paint)state.garden.cells[i]=paint<0?0:brush*5+paint;
  drawCells();if(paint)saveGarden();
}
function pattern(which){
  const g=state.garden;
  checkpoint();
  let w=which===2?2:Math.min(g.w,3),h=which===2?2:Math.min(g.h,3);
  const x=Math.max(0,Math.min(g.w-w,focusCell%12-1)),y=Math.max(0,Math.min(g.h-h,Math.floor(focusCell/12)-1));
  for(let j=0;j<h;j++)for(let k=0;k<w;k++){
    const other=brush===0?1:0;
    g.cells[G.id(x+k,y+j)]=which===2?brush*5+(j?1:k?2:3):(which===1&&k!==1?other:brush)*5+1;
  }
  focusCell=G.id(x+1,y+1);paint=0;saveGarden();renderGarden();
}
function guide(){
  const p=plants[brush];
  const entry=(id,title,body)=>`<div class="grow-step">${img(p.art[id])}<div><h3>${title}</h3><p>${body}</p></div></div>`;
  showModal(modalTitle("sprout","Как вырастить редкий урожай")+`<div class="modal-content guide">
    <p>Пример для культуры «${p.name}». На поле выбери значок растения и нажми на клетки. В режиме «Осмотр» можно проверить любой росток, ничего не меняя.</p>
    ${entry(3,p.forms[3],"Сажай один вид плотной группой. Постарайся дать ростку хотя бы три одинаковых соседа. Следи за вредителями.")}
    ${entry(2,p.forms[2],"Чередуй полосы разных культур. Вид ростка не меняется, но рядом с другими видами он может вырасти необычной формы.")}
    ${entry(4,p.forms[4],"Проверь открытие в GreenNote. Лопатой перенеси два взрослых куста одного вида, наливной (Н) и удивительный (У), в один квадрат 2×2. На две свободные грядки посей ту же культуру и поливай каждый день.")}
    <h3>Как читать проценты</h3>
    <p>Считаем восемь соседей, включая диагонали. Для сказочного плода проверяем общую группу 2×2 с выбранным ростком. Это модель по гайдам, точные формулы сервера неизвестны.</p>
    <p>Каждый день полива даёт 1 000 очков, сухой день — 50. Полив другом добавляет 20 за политый день, удобрение — 100 за цикл, вредители отнимают 50 в день. Участки одинаковы по уходу. Редкие формы делят одну вероятность.</p>
    <p>На максимальном навыке сказочный урожай может стать сияющим. Его цвет зависит от окружения. В расчёт эта стадия не входит.</p>
    <p>${link("https://askpetitplanet.com/ru/wiki/crops/variants","Схемы посадок")} · ${link("https://gamesdb.gg/petit-planet/ru/crops","Таблицы шансов")} · ${link("https://gameta.gg/petit-planet/ru/crops/","Формы урожая")}</p></div>`);
}
document.addEventListener("change",e=>{
  if(e.target.id==="limit-plants"){
    state.limited=e.target.checked;save();showSupplyPreview();$("#goal-error").hidden=true;return;
  }
  const key=e.target.dataset.goal;
  if(key){
    draft[key]=key==="keep"?e.target.checked:+e.target.value;
    if(key==="kind")draft.partner=companion(draft.kind);
    renderGarden();
    $(`[data-goal="${key}"]`).focus({preventScroll:true});
    return;
  }
  const k=e.target.dataset.garden;
  if(!k)return;
  checkpoint();
  state.garden[k]=e.target.type==="checkbox"?e.target.checked:+e.target.value;
  saveGarden();renderGarden();
});
document.addEventListener("pointerdown",e=>{
  const cell=e.target.closest(".cell");
  if(!cell||e.button!==0)return;
  if(paint)checkpoint();
  dragging=!!paint;
  if(dragging&&e.isTrusted)cell.closest(".field").setPointerCapture(e.pointerId);
  paintCell(+cell.dataset.id);
});
document.addEventListener("pointermove",e=>{
  if(!dragging||page!=="garden")return;
  const el=document.elementFromPoint(e.clientX,e.clientY)?.closest(".cell");
  if(el&&+el.dataset.id!==focusCell)paintCell(+el.dataset.id);
});
for(const event of ["pointerup","pointercancel","blur"])window.addEventListener(event,()=>dragging=false);
document.addEventListener("click",e=>{
  const b=e.target.closest("button");if(!b||page!=="garden")return;
  const act=b.dataset.action,id=+b.dataset.id;
  switch(act){
    case "all-plants":openMaterials();return;
    case "grow-parent":
      draft={kind:G.crop(id),form:id%5,partner:companion(G.crop(id)),keep:false};
      renderGarden();$(".goal-box").scrollIntoView({block:"start"});return;
    case "auto-grow":autoGrow();return;
    case "view-grid":$(".ground").scrollIntoView({block:"center"});return;
    case "mark-unlocked":checkpoint();state.garden.unlocked=true;break;
    case "reset-care":checkpoint();G.bestCare(state.garden);break;
    case "guide":guide();return;
    case "seed":brush=id;paint=1;break;
    case "paint":paint=id;break;
    case "cell":if(!e.detail){if(paint)checkpoint();paintCell(id)}return;
    case "pattern":pattern(id);return;
    case "place":checkpoint();state.garden.cells[focusCell]=brush*5+1;break;
    case "rollback":if(historyGrid.length){state.garden=JSON.parse(historyGrid.pop());draft=state.garden.goal?{...state.garden.goal}:null;paint=0}break;
    case "empty-plot":checkpoint();state.garden.cells.fill(0);delete state.garden.goal;delete state.garden.fixed;paint=0;break;
    default:return;
  }
  saveGarden();renderGarden();
});
function setFragment(hash){
  if(location.hash!==hash)try{history.replaceState(null,"",location.href.split("#")[0]+hash)}catch{}
}
function openRoute(){
  const hash=location.hash;
  if(hash==="#profile"){navigate("profile");return;}
  if(hash.startsWith("#profile=")){
    setFragment("#profile");
    try{
      if(hash.length>40000)throw Error();
      const p=Profile.normalize(JSON.parse(decodeURIComponent(hash.slice(9))));
      if(!p)throw Error();
      if(confirm(Profile.t("confirm")+"\n"+p.nickname)){state.profile=p;save();}
      navigate("profile");
    }catch{navigate("profile");toast(Profile.t("invalid"));}
    return;
  }
  if(hash==="#wiki"){navigate("wiki");return;}
  if(!hash.startsWith("#g="))return;
  const g=GardenLink.decode(hash);
  if(!g){setFragment("");toast(W("bad"));return;}
  shared??={original:state.garden,historyGrid,focusCell,brush,paint,draft};
  historyGrid=[];state.garden=g;draft=g.goal?{...g.goal}:null;paint=0;
  focusCell=G.indices(g).find(i=>g.cells[i]%5===1)??0;
  brush=g.goal?.kind??G.crop(g.cells[focusCell]);
  navigate("garden");
}
function finishPreview(adopt){
  if(!shared)return;
  const old=shared;
  shared=null;historyGrid=old.historyGrid;
  if(adopt){
    historyGrid.push(JSON.stringify(old.original));
    save();
  }else{
    state.garden=old.original;
    ({focusCell,brush,paint,draft}=old);
  }
  setFragment("");navigate("garden");
  if(adopt)toast(persistent?W("saved"):"Хранилище недоступно. Скачайте данные перед выходом.");
}
function shareGarden(){
  const url="https://coloboks.github.io/petit/"+GardenLink.encode({...state.garden,goal:draft||state.garden.goal});
  showModal(modalTitle("link",W("shareTitle"))+`<div class="modal-content share-content"><p>${W("shareNote")}</p>
    <input id="garden-url" aria-label="${W("shareTitle")}" readonly value="${esc(url)}">
    <div class="share-actions">${btn("copy-garden",icon("copy",17)+W("copy"),"primary")}${navigator.share?btn("send-garden",W("share"),"secondary"):""}</div>
    <div role="status" id="share-status"></div></div>`);
  $("#garden-url").onclick=e=>e.target.select();
}
document.addEventListener("click",async e=>{
  const act=e.target.closest("button")?.dataset.action;
  if(act==="share-garden")shareGarden();
  if(act==="my-garden")finishPreview(false);
  if(act==="replace-garden")confirmAction(W("replace"),W("confirm"),W("replace"),"adopt-garden");
  if(act==="adopt-garden")finishPreview(true);
  if(act!=="copy-garden"&&act!=="send-garden")return;
  const field=$("#garden-url"),status=$("#share-status");
  try{
    if(act==="send-garden")await navigator.share({title:"Petit Kitchen",url:field.value});
    else{await navigator.clipboard.writeText(field.value);status.textContent=W("copied");}
  }catch(err){
    if(err.name==="AbortError")return;
    field.focus();field.select();status.textContent=W("manual");
  }
});
function browserProfileImport(){
  const t=Profile.t;
  showModal(modalTitle("heart",t("browserImport"))+
    '<div class="modal-content profile-browser"><p>'+t("browserHelp")+'</p><p class="note">'+t("browserPrivacy")+'</p>'+
    '<a class="secondary" target="_blank" rel="noopener noreferrer" href="https://www.hoyolab.com/circles/10">'+t("official")+'</a>'+
    '<label>'+t("basic")+'<textarea id="profile-basic" maxlength="250000" rows="4" placeholder="{ }" spellcheck="false"></textarea></label>'+
    '<label>'+t("stats")+'<textarea id="profile-stats-response" maxlength="250000" rows="4" placeholder="{ }" spellcheck="false"></textarea></label>'+
    '<p role="alert" id="profile-error"></p></div><div class="modal-actions">'+btn("profile-apply",t("apply"),"primary")+'</div>');
}
function renderProfile(){
  const p=state.profile,t=Profile.t;
  const download='<a class="secondary" href="https://coloboks.github.io/petit/petit-sync.py" download>'+t("download")+'</a>';
  const tools=btn("profile-browser",t("browserImport"),"primary")+
    '<a class="secondary" href="https://www.hoyolab.com/circles/10" target="_blank" rel="noopener noreferrer">'+t("official")+'</a>'+
    btn("profile-import",t("import"),"secondary")+download+
    '<a class="text-btn" href="https://coloboks.github.io/petit/profile-guide.html" target="_blank" rel="noopener">'+t("help")+'</a>';
  const data=p?'<section class="profile-identity panel">'+
    (p.avatar?'<img referrerpolicy="no-referrer" class="profile-avatar" src="'+esc(p.avatar)+'" alt="">':icon("heart",48))+
    '<div><h2>'+esc(p.nickname)+'</h2><p>'+esc([p.server,p.galaxy,p.land].filter(Boolean).join(" · "))+'</p><small>'+t("synced")+' · '+esc(new Date(p.synced).toLocaleString(Locale.lang))+'</small></div></section>'+
    '<div class="profile-stats">'+[["level",p.level],["tree",p.tree],["days",p.days],["points",p.points]].map(([k,v])=>'<div class="panel"><small>'+t(k)+'</small><h2>'+v.toLocaleString(Locale.lang)+'</h2></div>').join("")+'</div>'+
    '<section class="panel profile-collection"><h2>'+t("codex")+'</h2>'+p.collections.map(c=>'<div class="profile-progress"><b>'+esc(Profile.label(c))+'</b><span>'+c.collected+' / '+c.total+'</span><progress max="'+Math.max(1,c.total)+'" value="'+c.collected+'"></progress></div>').join("")+'<p class="note">'+t("source")+'</p></section>'+
    '<section class="panel profile-advice"><h2>'+t("recommend")+'</h2>'+Profile.advice(p,esc,btn)+'</section>':
    '<section class="panel profile-empty"><h2>'+t("none")+'</h2><p>'+t("browserIntro")+'</p><p class="note">'+t("browserPrivacy")+'</p></section>';
  $("#main").innerHTML='<section class="profile-page"><div class="section-title"><h1>'+t("title")+'</h1></div><div class="profile-tools">'+tools+'</div><input hidden type="file" id="profile-file" accept="application/json,.json">'+data+'</section>';
  $("#profile-file").onchange=async e=>{
    try{
      const file=e.target.files[0];if(!file)return;
      if(file.size>50000)throw Error();
      const result=Profile.normalize(JSON.parse(await file.text()));if(!result)throw Error();
      state.profile=result;save();renderProfile();toast(t("imported"));
    }catch{toast(t("invalid"));}
  };
}
const wiki=createWiki({$,W,btn,esc,clean,img,link,search,modalTitle,showModal,seedSource,
  dishPrice:r=>saleTag(sale(r)),
  caught:key=>state.caught.includes(key),mark:key=>toggle("caught",key),
  grow(kind,form){
    draft={kind,form,partner:companion(kind),keep:false};brush=kind;paint=0;navigate("garden");
  }});
const assistant=createAssistant({$,W,btn,esc,clean,img,wiki,navigate,seedSource,companion,
  profile:()=>state.profile,
  sale,saleText,
  stock:()=>supply,materials:()=>state.materials,plot:()=>state.garden,allocation:r=>results.get(r.id),menu});
calculate();render();assistant.reset();
window.addEventListener("hashchange",openRoute);
openRoute();
})();
