"use strict";
// Translate only the rendered UI. Catalog IDs and save-file keys are stable.
const Locale=(()=>{
  const langs={ru:"Русский",en:"English","zh-Hans":"简体中文",es:"Español",ja:"日本語"};
  const key="petit-kitchen.lang",cyr=/[а-яё]/i;
  let lang="ru";
  try{const saved=localStorage.getItem(key);if(Object.hasOwn(langs,saved))lang=saved}catch{}
  const keys=Object.keys(translations).sort((a,b)=>b.length-a.length);
  const names=new Map(keys.map(k=>[k.toLowerCase(),k]));
  const pattern=new RegExp("(?<![а-яё])(?:"+keys.map(k=>k.replace(/[.*+?^\${}()|[\]\\]/g,"\\$&")).join("|")+")(?![а-яё])","gi");
  function t(s){
    if(lang==="ru"||!s||!cyr.test(s))return s;
    const column=Object.keys(langs).indexOf(lang)-1;
    const convert=x=>translations[Object.hasOwn(translations,x)?x:names.get(x.toLowerCase())]?.[column]||x;
    return Object.hasOwn(translations,s)?convert(s):s.replace(pattern,convert);
  }
  function localize(root){
    if(lang==="ru"||!root.isConnected)return;
    if(root.nodeType===3){
      const value=t(root.data);
      if(value!==root.data)root.data=value;
      return;
    }
    if(root.nodeType!==1||root.matches("script,style,svg,textarea,[data-original]"))return;
    for(const attr of ["aria-label","title","placeholder"]){
      if(!root.hasAttribute(attr))continue;
      const before=root.getAttribute(attr),after=t(before);
      if(before!==after)root.setAttribute(attr,after);
    }
    if(root.tagName==="A"&&root.href.startsWith("https://gameta.gg/petit-planet/ru/")){
      const prefix=lang==="en"?"":lang.toLowerCase()+"/";
      root.href=root.href.replace("/ru/","/"+prefix);
    }
    for(const child of root.childNodes)localize(child);
  }
  const observer=new MutationObserver(changes=>{
    if(lang==="ru")return;
    observer.disconnect();
    for(const change of changes){
      if(change.type==="childList")for(const node of change.addedNodes)localize(node);
      else localize(change.target);
    }
    watch();
  });
  function watch(){
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-label","title","placeholder"]});
  }
  function set(code){
    if(!Object.hasOwn(langs,code))return;
    lang=code;document.documentElement.lang=lang;
    document.title=t("Petit Kitchen — рецепты и огород Petit Planet");
    try{localStorage.setItem(key,lang)}catch{}
    observer.disconnect();if(lang!=="ru")watch();
  }
  function picker(){
    return '<select id="language" aria-label="Язык" title="Язык">'+Object.entries(langs).map(([id,name])=>
      `<option lang="${id}" value="${id}" ${lang===id?"selected":""}>${name}</option>`).join("")+'</select>';
  }
  set(lang);
  return {t,set,picker,get lang(){return lang}};
})();
