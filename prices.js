"use strict";
// Estimate the sale value of the ingredients actually allocated by Kitchen.
// The static recipe table's 10/20/50 values are not in-game offers.
function makePrices(K,plants,atlas,specimens){
  const crops=new Set(plants.map(p=>p.name));
  const small=new Set(["Пшеница","Острый перчик","Рис","Чеснок","Питахайя"]);
  const basic=new Set(["Гриб","Побег бамбука","Яблоко","Слива","Манго","Авокадо","Плод кактуса","Мясо","Яйцо","Молоко"]);
  const ranges=new Map();
  const span=xs=>[Math.min(...xs),Math.max(...xs)];
  for(const x of atlas){
    if(!["fish","shore-creatures","flowers"].includes(x.group))continue;
    const group=specimens[x.art]?.[1];
    for(const k of new Set([group, x.group==="fish"?"Рыба":x.group==="flowers"?"Цветок":"Морепродукты"])){
      if(k)ranges.set(k,span([...(ranges.get(k)||[]),x.price]));
    }
  }
  function unit(name,q){
    if(crops.has(name)){
      const v=(small.has(name)?[6,12,25,150]:[12,24,50,300])[q+1];
      return [v,v];
    }
    if(basic.has(name))return [2,2];
    if(ranges.has(name))return ranges.get(name);
    if(K.groups[name])return span(K.groups[name].flatMap(n=>unit(n,q)));
    throw Error("Missing price for "+name);
  }
  const mastery=[0,10,15,20],stars=[100,110,130];
  const settings=v=>({bonus:mastery.includes(v?.bonus)?v.bonus:0,stars:[1,2,3].includes(v?.stars)?v.stars:1});
  function quote(items,choice){
    const {bonus,stars:rank}=settings(choice);
    const raw=[0,0];
    for(const {name,q,n} of items){
      const pair=unit(name,q);
      for(let j=0;j<2;j++)raw[j]+=pair[j]*n;
    }
    const [min,max]=raw.map(n=>Math.round(n*stars[rank-1]*(100+bonus)/10000));
    return {min,max,bonus,stars:rank};
  }
  function sale(a,choice){
    return a?.ready?quote(a.rows.flatMap(x=>x.used),choice):null;
  }
  // Keep the actual pantry substitutions, filling only missing units at
  // the quality specified by the recipe. No stock or readiness is changed.
  function estimate(r,a,choice){
    if(!K.isPlannable(r)){
      // Special outcomes have no fixed inputs. Show the database value only.
      const base=r.kind==="Чудесные пиры"?200:10;
      return {min:base,max:base,reference:true};
    }
    if(a.ready)return sale(a,choice);
    const items=a.rows.flatMap(slot=>slot.missing
      ?[...slot.used,{name:slot.name,q:slot.q,n:slot.missing}]
      :slot.used);
    return {...quote(items,choice),recipe:true};
  }
  // Split each shared ingredient pool once in menu order, using the same
  // allocation that will be deducted when cooking is confirmed.
  function menu(a,entries,choices){
    if(!a.ready)return null;
    const pools=new Map(a.rows.map(x=>[K.key(x.name,x.q),x.used.map(i=>({...i}))]));
    let min=0,max=0;
    for(const [r,count] of entries){
      const items=[];
      for(const slot of r.ingredients){
        let left=count*slot.n;
        for(const i of pools.get(K.key(slot.name,slot.q))){
          const n=Math.min(i.n,left);
          if(n)items.push({...i,n});
          i.n-=n;left-=n;
          if(!left)break;
        }
        if(left)return null;
      }
      const value=quote(items,choices[r.id]);
      min+=value.min;max+=value.max;
    }
    return {min,max};
  }
  const format=p=>p.min===p.max?String(p.min):p.min+"–"+p.max;
  return {settings,unit,sale,estimate,menu,mastery,format};
}
if(typeof module!=="undefined")module.exports=makePrices;
