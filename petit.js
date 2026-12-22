"use strict";
// Local, intent-based help. No account, inference service or message storage.
function createAssistant({$,W,btn,esc,clean,img,wiki,navigate,seedSource,companion,stock,materials,plot,allocation,menu,sale,saleText,profile}){
  const words={
    local:"Поиск по сайту · работает офлайн|Local search · works offline|本地搜索 · 离线可用|Búsqueda local · sin conexión|サイト内検索・オフライン対応",
    hello:"Привет! Найду нужную карточку, подберу блюдо из твоих запасов или подскажу, кого ещё поймать.|Hi! I can find a guide, suggest dishes from your pantry or help you complete your collection.|你好！我可以查资料、用你的库存推荐菜谱或寻找还没捕获的生物。|¡Hola! Puedo buscar fichas, sugerir platos con tus ingredientes y ayudarte a completar tu colección.|こんにちは！図鑑の検索や手持ちの食材で作れる料理、まだ捕まえていない生き物を案内するよ。",
    prompt:"Спроси о блюде, растении или рыбе…|Ask about a dish, crop or fish…|询问菜谱、作物或鱼类…|Pregunta por un plato, cultivo o pez…|料理や作物、魚について質問…",
    send:"Спросить|Ask|提问|Preguntar|質問",
    cook:"Что приготовить?|What can I cook?|我能做什么菜？|¿Qué puedo cocinar?|何が作れる？",
    collect:"Кого ещё поймать?|What’s left to catch?|还没捕获什么？|¿Qué me falta capturar?|未捕獲の生き物は？",
    plant:"Что посадить?|What can I plant?|我能种什么？|¿Qué puedo plantar?|何を植えられる？",
    gifts:"Что подарить Юньго?|Gifts for Yunguo?|云果喜欢什么？|¿Qué regalar a Yunguo?|ユンカへのプレゼントは？",
    stock:"Мои запасы|My pantry|我的库存|Mi despensa|手持ちの食材",
    garden:"Огород|Garden|菜园|Huerto|畑",
    meal:"План готовки|Cooking plan|烹饪计划|Plan de cocina|調理プラン",
    ready:"Хватает на одну порцию|Enough for one serving|可做一份|Alcanza para una porción|1食分の材料あり",
    choices:"Можно приготовить по отдельности|Dishes you can make individually|可单独制作的菜品|Platos que puedes hacer por separado|個別に作れる料理",
    short:"Не хватает|Still needed|还缺|Falta|不足",
    close:"Ближе всего к готовности|Closest matches|最接近可制作的菜品|Casi listos|あと少しで作れる料理",
    empty:"Добавь продукты вручную или загрузи скриншот рюкзака. Учту количество и качество.|Add ingredients or upload a backpack screenshot. I’ll check quantity and quality.|请添加食材或上传背包截图，我会核对数量和品质。|Añade ingredientes o sube una captura de tu mochila. Tendré en cuenta cantidad y calidad.|食材を入力するかバッグの画像を追加してね。数と品質を確認するよ。",
    emptyPlants:"Укажи семена и кусты в огороде. Можно начать с любой культуры из Wiki.|Enter seeds and bushes in Garden. Choose a crop in the wiki to start.|在菜园输入种子和植株数量，从图鉴选择作物。|Indica semillas y arbustos en el huerto. Elige un cultivo en la wiki.|畑で種と株の数を入力してね。図鑑から作物を選べるよ。",
    seeds:"Семена|Seeds|种子|Semillas|種",
    scan:"Снимок рюкзака|Backpack screenshot|背包截图|Captura de la mochila|バッグの画像",
    grow:"Выбрать цель|Set garden goal|设为目标|Fijar objetivo|目標に設定",
    count:"Подходящих ростков при полной пересадке|Eligible sprouts if replanted|重新布局后符合条件的幼苗|Brotes aptos al replantar|植え直す場合の対象の芽",
    next:"Открыть список|See full list|查看列表|Ver lista|一覧を見る",
    results:"Вот что нашлось|Here’s what I found|找到这些结果|Esto es lo que encontré|検索結果",
    none:"Не нашёл совпадения. Попробуй название предмета или выбери тему ниже.|No match. Try an item name or choose a topic below.|未找到匹配项。请尝试物品名称或选择下方主题。|Sin resultados. Prueba el nombre de un objeto o elige un tema.|見つからなかったよ。アイテム名を入力するか下の項目を選んでね。",
    allSet:"Для всего плана хватает продуктов.|You have everything for your plan.|已有计划所需的全部食材。|Tienes todo para tu plan.|プランの材料が揃っているよ。",
    noPlan:"В плане пока нет блюд.|Your plan is empty.|计划为空。|Tu plan está vacío.|調理プランは空だよ。",
    noHits:"При этих условиях подходящих видов нет. Попробуй другое время или сезон.|No matches. Try another season or time.|没有符合条件的生物，请更换时段或季节。|Sin coincidencias. Cambia la estación o la hora.|該当なし。季節や時間を変えてみてね。",
    clear:"Очистить диалог|Clear chat|清空对话|Borrar chat|会話を消す",
    hide:"Свернуть|Minimize|收起|Minimizar|閉じる"
  };
  const T=k=>words[k].split("|")[WikiLang.index()];
  const face=`<svg class="petit-pet" aria-hidden="true" viewBox="0 0 110 110" fill="none" stroke="#674638" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <ellipse cx="55" cy="99" rx="33" ry="5" fill="#204039" opacity=".14" stroke="none"/>
    <g class="pet-body">
      <path d="M75 76C91 49 109 66 98 83Q89 96 73 91" fill="#f3b266"/>
      <path d="M35 79Q28 102 48 97L56 93Q81 106 75 78" fill="#ffdfa1"/>
      <path d="M31 77Q35 57 53 60Q77 57 80 82Q54 104 31 77Z" fill="#fff3cd"/>
      <path d="M30 68Q55 86 79 66L80 74L67 81L78 91L62 92L58 81Q38 81 30 75Z" fill="#ef7758"/>
      <g class="pet-wave"><ellipse cx="26" cy="73" rx="8" ry="12" transform="rotate(-35 26 73)" fill="#ffedbd"/></g>
      <ellipse cx="78" cy="78" rx="8" ry="10" transform="rotate(32 78 78)" fill="#ffedbd"/>
      <path d="M20 47Q7 7 37 26Q55 19 73 26Q104 8 90 48C102 89 8 89 20 47Z" fill="#ffcd84"/>
      <path d="M24 50C26 35 42 32 55 42C71 31 88 40 87 56C83 81 25 80 23 57Z" fill="#fff5da" stroke="none"/>
      <g fill="#f59280" stroke="none"><ellipse cx="33" cy="59" rx="6" ry="3.5"/><ellipse cx="77" cy="59" rx="6" ry="3.5"/></g>
      <g class="pet-eyes" fill="#49352f" stroke="none"><ellipse cx="40" cy="50" rx="4" ry="5.6"/><ellipse cx="70" cy="50" rx="4" ry="5.6"/><circle cx="41" cy="48" r="1.5" fill="white"/><circle cx="71" cy="48" r="1.5" fill="white"/></g>
      <path class="pet-grin" d="M35 52q5-9 10 0M65 52q5-9 10 0"/>
      <path class="pet-smile" d="M49 56q3 6 6 0q3 6 6 0"/>
      <ellipse class="pet-oh" cx="55" cy="59" rx="3" ry="4" fill="#ee8266"/>
      <g class="pet-leaf"><path d="M54 26Q53 3 82 6Q78 26 54 26Z" fill="#65c488"/><path d="M54 25Q40 28 32 12Q51 6 54 25Z" fill="#a6d96f"/><path d="M54 25l14-10" stroke-width="2"/></g>
    </g>
    <path class="pet-star" d="M94 3l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffe17b" stroke-width="2"/>
  </svg>`;
  const host=$("#petit"),L=Locale.t,K=Kitchen;
  const action=(act,label,id="")=>btn(act,label,"pet-action",id);
  const go=(act,k)=>action(act,T(k));
  const list=(group,status="",season="",time="",living="")=>action("pet-list",T("next"),[group,status,season,time,living].join("/"));
  const row=(x,note="")=>btn(x.r?"detail":"wiki-entry",(x.art?img(x.art):icon("heart"))+
    `<span><b>${esc(wiki.title(x))}</b><small>${esc(note||wiki.info(x))}</small></span>`+icon("arrow",14),"pet-result",x.r?.id??x.id);
  const needs=a=>a.rows.filter(i=>i.missing).map(i=>L(K.title(i.name))+(i.q?" · "+L(K.quality[i.q]):"")+" × "+i.missing).join(", ");
  const meal=x=>{
    const a=allocation(x.r),price=saleText(sale(x.r));
    if(!K.isPlannable(x.r))return price;
    return price+" · "+(a.ready?T("ready"):T("short")+" · "+needs(a));
  };
  const animal=x=>[wiki.has(x)?W("caught"):"",...FieldGuide.place(x),FieldGuide.when(x),wiki.seasons(x)].filter(Boolean).join(" · ");
  const habitatPatterns=[/весн|весен|spring|primavera|春/,/летом|летн|лето|summer|verano|夏/,/осен|autumn|fall|otoño|秋/,/зим|winter|invierno|冬/];
  const typePatterns={fish:/рыб|fish|peces|pez|钓鱼|鱼类|魚/,bugs:/насеком|жук|бабоч|bugs?|insects?|insectos?|昆虫|虫/, "shore-creatures":/побереж|прибреж|берег|shore|coast|costa|海岸|海辺/};
  const normalize=s=>clean(s).normalize("NFKC").replace(/[^\p{L}\d]+/gu," ").trim();
  const tokens=s=>normalize(s).split(" ").filter(t=>t.length>=3&&!/^(что|как|мне|для|еще|где|есть|при|мои|или|могу|the|for|and|can|you|how|what|find|where|with|qué|con|hay|una|los|que|del)$/.test(t));
  function stem(t){return t.length>=4?t.replace(/(иями|ами|ого|ему|ую|ые|ый|ая|ой|ие|ов|ах|ам|ей|ом|ям|[аяуюиыое])$/,""):t}
  const match=(a,b)=>a===b||stem(a)===stem(b)||(a.length>=4&&b.startsWith(a));
  function score(q,tags,name){
    const n=normalize(name);
    if(n.length>1&&q.includes(n))return 20+n.length;
    const words=tokens(n);
    return tags.reduce((s,t)=>s+(words.some(w=>match(t,w))?6:n.includes(t)?3:0),0)/Math.max(1,Math.sqrt(words.length));
  }
  function ranked(q,items){
    const tags=tokens(q);
    return items.map(x=>{
      let n=Math.max(...[wiki.title(x),x.p?.name,x.r?.name,...(x.names||[])].filter(Boolean).map(s=>score(q,tags,s)));
      if(!n){const text=wiki.keywords(x);n=tags.filter(t=>text.includes(t)).length;}
      return {x,n};
    }).filter(e=>e.n>0).sort((a,b)=>b.n-a.n).map(e=>e.x);
  }
  let context=null;
  function food(q){
    let rows=wiki.sections.get("recipes").filter(x=>K.isPlannable(x.r));
    const products=K.products.filter(p=>score(q,tokens(q),L(p))>=5);
    if(products.length)rows=rows.filter(x=>products.some(p=>x.r.ingredients.some(i=>i.name!==K.any&&K.matches(i.name,p))));
    const possible=rows.filter(x=>allocation(x.r).ready);
    if(/дорог|выгод|прода|expensive|sell|valuable|caro|vender|高价|出售|高く|売れ/.test(q))possible.sort((a,b)=>sale(b.r).min-sale(a.r).min);
    if(!stock().length&&!products.length)return T("empty")+go("stock","stock")+go("scan","scan");
    const best=possible.length?possible:rows.sort((a,b)=>allocation(a.r).missing-allocation(b.r).missing);
    if(!best.length)return T("none")+go("stock","stock");
    return (possible.length?T("choices")+" · "+possible.length:T("close"))+
      best.slice(0,4).map(x=>row(x,meal(x))).join("")+(possible.length?go("available","next"):"")+go("stock","stock");
  }
  function garden(x,q){
    const inv=materials();
    const summary=c=>[T("seeds")+" × "+(inv[c.kind*5+1]||0),L(c.p.forms[2])+" × "+(inv[c.kind*5+2]||0),L(c.p.forms[3])+" × "+(inv[c.kind*5+3]||0)].join(" · ");
    if(!x){
      const options=wiki.sections.get("crops").filter(c=>inv[c.kind*5+1]||inv[c.kind*5+2]||inv[c.kind*5+3]);
      return (options.length?T("garden")+options.map(c=>row(c,summary(c))).join(""):T("emptyPlants"))+go("garden","garden")+list("crops");
    }
    const {kind,p}=x;
    const form=/удивит|amazing|astonish|惊奇|asombros|驚き/.test(q)?2:/налив|plump|juicy|饱满|jugos|みずみず/.test(q)?3:/обычн|normal|普通/.test(q)?1:4;
    const result=Nursery.plan(plot(),{kind,form,partner:companion(kind),keep:false},p.days,inv);
    const shortage=Object.entries(result.first||{}).map(([v,n])=>(v%5===1?T("seeds")+" · ":"")+L(plants[Math.floor(v/5)].forms[v%5])+" × "+n).join(", ");
    return row(x,summary(x))+esc(L(p.forms[form]))+" · "+esc(L(seedSource(kind)))+"<br>"+T("count")+" · "+result.report.good.length+
      (!result.report.good.length&&shortage?"<br>"+T("short")+" · "+esc(shortage):"")+action("wiki-grow",T("grow"),kind*5+form);
  }
  const habitatsInText=[
    ["Реки",/(?:^| )рек[аиуе]|речно|river|río|河流|川で/],
    ["Океан",/океан|в море|ocean|océano|海洋|海で/],
    ["Горное озеро",/горн\p{L}* озер|mountain lake|lago de montaña|高山湖泊|山の湖/u],
    ["Равнинные озера",/равнинн|lowland lake|llanura|平原湖泊|平地の湖/],
    ["Деревья",/на дерев|on trees|árbol|树上|木の上/],
    ["Кусты",/в куст|bushes|arbustos|灌木|低木/],
    ["Прибрежная зона",/на побережье|shoreline|en la costa|海岸/]
  ];
  function catches(q,group,missing,follow){
    const s=habitatPatterns.findIndex(r=>r.test(q)),t=/ноч|night|noche|夜/.test(q)?1:/днем|день|днев|day|día|白天|昼/.test(q)?0:-1;
    const season=s>=0?s:follow?.season??"",time=t>=0?t:follow?.time??"";
    group=group||follow?.group||"collection";
    const status=missing?"uncaught":follow?.status||"";
    const site=habitatsInText.find(([,r])=>r.test(q))?.[0]||(group===follow?.group?follow?.site:"");
    const living=site?wiki.values(group,0).indexOf(site):-1;
    context={group,status,season,time,site};
    const rows=wiki.sections.get(group).filter(x=>(!status||!wiki.has(x))&&(!site||FieldGuide.habitat(x)[0]===site)&&(season===""||x.seasons[season]==="1")&&(time===""||FieldGuide.period(x)===2||FieldGuide.period(x)===time));
    const label=[W(group),status?W(status):"",site?FieldGuide.label(site):"",season!==""?W("seasons").split(",")[season]:"",time!==""?W(time?"night":"day"):"",rows.length].filter(x=>x!=="").join(" · ");
    rows.sort((a,b)=>Number(wiki.has(a))-Number(wiki.has(b))||Number(FieldGuide.period(a)===2)-Number(FieldGuide.period(b)===2)||b.price-a.price);
    return label+(rows.length?rows.slice(0,3).map(x=>row(x,animal(x))).join(""):"<br>"+(wiki.sections.get(group).every(wiki.has)?W("complete"):T("noHits")))+list(group,status,season,time,living<0?"":living);
  }
  function answer(raw,quick){
    const q=normalize(raw),prev=context;context=null;
    if(/hoyolab|профил|profile|статистик|perfil|档案|プロフィール/.test(q))return Profile.advice(profile(),esc,btn)+btn("profile",Profile.t("title"),"pet-action");
    if(quick==="cook")return food("");
    if(quick==="collect")return catches("","collection",true);
    if(quick==="plant")return garden();
    const resource=Object.entries({codes:/промокод|promo code|兑换码|códigos|交換コード/,map:/карта звезд|карту звезд|starsea map|星海地图|mapa estelar|星の海/,market:/рынок|рынке|market|mercado|市场|市場/,events:/событи|ивент|events|eventos|活动|イベント/,guides:/^гайды$|^guides$|指南|^guías$|ガイド/}).find(([,r])=>r.test(q));
    if(resource)return wiki.resource(resource[0]);
    if(/скрин|рюкзак|screenshot|backpack|mochila|背包|バッグ/.test(q))return go("scan","scan")+go("stock","stock");
    const level=q.match(/\d+/)?.[0];
    if(level&&/лука|luca|露卡|ルカ/.test(q)){
      const x=wiki.sections.get("luca-arbor").find(y=>+y.slug===+level);
      return x?row(x,[W("level")+" "+level,W("cost")+" "+x.cost,wiki.info(x)].filter(Boolean).join(" · "))+list(x.group):"";
    }
    if(/план готов|для плана|по плану|meal plan|cooking plan|plan de cocina|烹饪计划|調理プラン/.test(q)){
      const a=menu();return (a.ready?T("allSet"):a.total?T("short")+" · "+esc(needs(a)):T("noPlan"))+go("plan","meal");
    }
    if(/что .*готов|приготовить из|блюда из|рецепт.*из |дорог.*блюд|выгод.*(готов|продать)|what can i (cook|make)|cook with|most expensive dish|puedo cocinar|能做|作れる/.test(q))return food(q);
    const group=Object.keys(typePatterns).find(k=>typePatterns[k].test(q));
    const missing=/не пойм|еще пойм|остал.*(лов|пойм|собр|коллек)|не хватает.*коллек|кого.*не хватает|нет в коллек|не собр|uncaught|left to catch|por capturar|falta captur|未捕|没捕/.test(q)||group&&/не хватает|остал|missing/.test(q);
    const timely=/ноч|днем|день|night|day|noche|día|夜|白天|昼/.test(q)||habitatPatterns.some(r=>r.test(q));
    if(missing||(timely||habitatsInText.some(([,r])=>r.test(q)))&&(group||prev||/лов|пойм|catch|captur|捕/.test(q)))return catches(q,group,missing,prev);
    if(/^(рыбы|рыба|насекомые|прибрежные существа|fish|insects|shore creatures)$/.test(q))return catches(q,group,false);
    const grow=/посади|посе|растить|выраст|семен|скрест|огород|куст|grow|plant|garden|cultiv|种植|种子|育て/.test(q);
    const gift=/подар|любит|gifts?|regal|喜欢|礼物|プレゼント/.test(q);
    const pool=gift?wiki.sections.get("neighbors"):grow&&!/цвет|flower|flor|花/.test(q)?wiki.sections.get("crops"):group&&!/рецепт|блюд|recipe|receta|料理|食谱/.test(q)?wiki.sections.get(group):wiki.rows;
    const found=ranked(q,pool),x=found[0];
    if(!group&&!grow&&!gift&&/поймат|ловит|ловят|ловлю|catch|捕ま|捕捉|pescar/.test(q)){
      const creatures=ranked(q,wiki.creatures);
      if(creatures.length)return T("results")+creatures.slice(0,3).map(y=>row(y,animal(y))).join("")+list(creatures[0].group);
      return catches(q,"collection",false);
    }
    if(grow&&pool===wiki.sections.get("crops"))return garden(x,q);
    if(group&&(!x||!x.seasons||normalize(W(group))===q))return catches(q,group,false);
    if(/запас|панель продукт|pantry|inventory|despensa|库存|食材/.test(q)&&!x){
      return (stock().length?stock().map(s=>esc(L(s.name))+" × "+s.n).join(" · "):T("empty"))+go("stock","stock");
    }
    if(!x){
      const key=["recipes","flowers","neighbors","materials","trees","luca-arbor","crops"].find(k=>q.includes(normalize(W(k))));
      if(key)return W(key)+list(key);
      return "";
    }
    const note=y=>y.seasons?animal(y):y.r?meal(y):y.gifts?.[WikiLang.index()]?.length?W("gifts")+" · "+y.gifts[WikiLang.index()].join(", "):wiki.info(y);
    return T("results")+found.slice(0,gift?1:4).map(y=>row(y,note(y))).join("")+list(x.group);
  }
  let emotionTimer;
  const mood=name=>{
    clearTimeout(emotionTimer);host.dataset.mood=name;
    emotionTimer=setTimeout(()=>host.dataset.mood="idle",3200);
  };
  function show(visible){
    $("#pet-dialog").hidden=!visible;
    $("#pet-open").setAttribute("aria-expanded",String(visible));
    if(visible){mood("happy");if(innerWidth>600)$("#pet-input").focus({preventScroll:true});}
  }
  function ask(value,quick){
    const raw=value.trim().slice(0,200);
    if(!raw)return;
    const log=$("#pet-log"),result=answer(raw,quick);
    const turn=document.createElement("div");
    turn.innerHTML=`<div class="pet-question" data-original>${esc(raw)}</div><div class="pet-message">${result||T("none")}</div>`;
    log.append(turn);
    if(log.children.length>12)log.firstElementChild.remove();
    $("#pet-input").value="";
    log.scrollTop=turn.offsetTop-8;
    mood(result?"happy":"think");
  }
  function reset(){
    context=null;
    host.innerHTML=`<button type="button" id="pet-open" aria-label="Petit AI" aria-controls="pet-dialog" aria-expanded="false">${face}<strong>Petit AI</strong></button>
      <section id="pet-dialog" role="dialog" aria-label="Petit AI" hidden>
      <div class="pet-head">${face}<div><strong>Petit AI</strong><small>${T("local")}</small></div>
        ${btn("pet-clear",icon("trash",17),"round","",T("clear"))}${btn("pet-hide",icon("x",20),"round","",T("hide"))}</div>
      <div id="pet-log" role="log" aria-live="polite"><div class="pet-message">${T("hello")}</div></div>
      <div class="pet-suggestions">${["cook","collect","plant","gifts"].map(k=>action("pet-ask",T(k),k)).join("")}</div>
      <form id="pet-form"><input id="pet-input" autocomplete="off" maxlength="200" aria-label="${T("send")}" placeholder="${T("prompt")}">
        <button type="submit" class="primary" aria-label="${T("send")}">${icon("arrow",20)}</button></form></section>`;
    $("#pet-open").onclick=()=>show(true);
    $("#pet-form").onsubmit=e=>{e.preventDefault();ask($("#pet-input").value)};
    $("#pet-input").oninput=()=>mood("think");
  }
  host.addEventListener("click",e=>{
    const b=e.target.closest("[data-action]");if(!b)return;
    const {action,id}=b.dataset;
    if(action==="pet-ask"){ask(T(id),id);return}
    if(action==="pet-clear"){reset();show(true);return}
    show(false);
    if(action==="pet-hide")$("#pet-open").focus({preventScroll:true});
    if(action==="pet-list"){
      const [group,status="",season="",time="",living=""]=id.split("/");
      wiki.filter({group,status,season,time,living});navigate("wiki");
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!$("#pet-dialog").hidden){show(false);$("#pet-open").focus({preventScroll:true})}
  });
  document.addEventListener("pointerdown",e=>{
    if(!host.contains(e.target)&&!$("#pet-dialog").hidden)show(false);
  });
  document.addEventListener("click",e=>{
    const b=e.target.closest("[data-action=catch-mark]");
    if(b&&!wiki.has(wiki.rows[b.dataset.id]))mood("happy");
  },true);
  return {reset};
}
