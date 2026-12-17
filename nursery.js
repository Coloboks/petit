"use strict";
const Nursery=(G=>{
  const normalize=data=>{
    const stock={};
    for(let i=0;i<17;i++)for(let form=1;form<=3;form++){
      const key=i*5+form,n=data?.[key];
      if(Number.isInteger(n)&&n>0)stock[key]=Math.min(999,n);
    }
    return stock;
  };
  function usage(g){
    const used={};
    for(const i of G.indices(g)){
      const v=g.cells[i];
      if(v&&v!==g.fixed?.[i])used[v]=(used[v]||0)+1;
    }
    return used;
  }
  const total=obj=>Object.values(obj).reduce((a,b)=>a+b,0);
  function deficit(need,have){
    const out={};
    for(const [v,n] of Object.entries(need))if(n>(have[v]||0))out[v]=n-(have[v]||0);
    return out;
  }

  function plan(src,goal,days,stock){
    const {kind,form,partner,keep}=goal,seed=5*kind+1,other=5*partner+1;
    const ids=G.indices(src),start={...src,goal:{...goal},cells:src.cells.slice()};
    if(!keep)for(const i of ids)start.cells[i]=0;
    // Pre-existing manual plantings cost nothing. Re-running a plan must
    // still reserve everything already assigned from the same inventory.
    start.fixed=start.cells.map((v,i)=>keep&&(!src.fixed||src.fixed[i]===v)?v:0);
    G.bestCare(start);
    const free=ids.filter(i=>!start.cells[i]);
    const neighbors=Array.from({length:144},()=>[]);
    for(const i of ids)neighbors[i]=ids.filter(j=>i!==j&&Math.abs(i%12-j%12)<=1&&Math.abs(Math.floor(i/12)-Math.floor(j/12))<=1);
    const center=i=>Math.abs(i%12-(src.w-1)/2)+Math.abs(Math.floor(i/12)-(src.h-1)/2);
    const reserved=usage(start),over=deficit(reserved,stock);
    const left=deficit(stock,reserved);
    const available=v=>left[v]||0;
    const extras=Object.keys(left).map(Number).filter(v=>G.crop(v)!==kind)
      .sort((a,b)=>Number(b===other)-Number(a===other)||a%5-b%5||left[b]-left[a]);
    const pool=extras.reduce((n,v)=>n+left[v],0);
    const full=G.arrange(start,goal,days).garden;
    const copy=g=>({...start,cells:g.cells.slice()});
    const ideal=copy(full);
    let best=null,short=null,capacity=0,first=null;
    function consider(g){
      const report=G.inspect(g,days),used=usage(g),missing=deficit(used,stock);
      if(form===2&&missing[other]){
        let spare=extras.filter(v=>v!==other).reduce((n,v)=>n+Math.max(0,available(v)-((used[v]||0)-(reserved[v]||0))),0);
        missing[other]-=Math.min(missing[other],spare);
        if(!missing[other])delete missing[other];
      }
      const n=report.good.length;
      if(n>capacity||n===capacity&&(!short||total(missing)<total(short))){capacity=n;short=missing}
      // The reference plan may call for partner substitutions. Only
      // actually materialized substitutions are allowed on the field.
      if(total(deficit(used,stock)))return;
      const score=report.good.reduce((s,i)=>{
        const occupied=neighbors[i].filter(j=>g.cells[j]).length;
        return s+((form===3||form===2)?occupied+(occupied>=3?2:0):0);
      },0);
      const cost=total(used);
      if(!best||n>best.report.good.length||n===best.report.good.length&&
        (score>best.score||score===best.score&&cost<best.cost))best={garden:g,report,used,score,cost};
    }
    function minimum(need){
      const missing=deficit(need,left);
      if(form===2&&pool)delete missing[other];
      if(!first||total(missing)<total(first))first=missing;
    }
    consider(ideal);
    if(total(over))return {over,capacity,missing:over};
    consider(copy(start));
    if(form===4){
      // Each adult pair can serve both adjacent 2×2 squares. Compare all
      // orientations, including reusing a fixed adult or a whole pair.
      const pairs=[];
      for(const u of ids)for(const v of neighbors[u]){
        if(start.cells[u]&&start.cells[u]!==seed+1||start.cells[v]&&start.cells[v]!==seed+2)continue;
        const sites=neighbors[u].filter(j=>neighbors[v].includes(j)&&(!start.cells[j]||start.cells[j]===seed));
        if(!sites.length)continue;
        pairs.push({u,v,sites});
        minimum({[seed]:sites.some(i=>start.cells[i]===seed)?0:1,[seed+1]:+!start.cells[u],[seed+2]:+!start.cells[v]});
      }
      if(!keep){
        const reversed=copy(ideal);
        for(const i of ids)if([seed+1,seed+2].includes(reversed.cells[i]))reversed.cells[i]=2*seed+3-reversed.cells[i];
        consider(reversed);
      }
      for(const mode of [0,1,2,3,4]){
        const g=copy(start),c=g.cells,covered=new Set();
        let a=available(seed+1),b=available(seed+2),s=available(seed);
        if(mode===4)a=b=s=ids.length;
        for(const i of ids)if(c[i]===seed&&G.forecast(g,i,days).pair)covered.add(i);
        while(true){
          let pick,top=-Infinity;
          for(const {u,v,sites} of pairs){
            if((c[u]?c[u]!==seed+1:!a)||(c[v]?c[v]!==seed+2:!b))continue;
            const open=sites.filter(j=>!covered.has(j)&&(!c[j]||c[j]===seed));
            const existing=open.filter(j=>c[j]).length;
            const gain=existing+Math.min(s,open.length-existing);
            if(!gain)continue;
            const cost=+!c[u]+ +!c[v];
            const aligned=Number(ideal.cells[u]===seed+1)+Number(ideal.cells[v]===seed+2);
            const score=100*gain/(cost||0.1)+existing*15+(mode===1?aligned*24:0)
              +(mode===2?-1:1)*(center(u)+center(v))+(mode===3?Number(u>v)*15:0);
            if(score>top){top=score;pick={u,v,open}}
          }
          if(!pick)break;
          const {u,v,open}=pick;
          if(!c[u]){c[u]=seed+1;a--}
          if(!c[v]){c[v]=seed+2;b--}
          for(const j of open)if(c[j]||s){if(!c[j]){c[j]=seed;s--}covered.add(j)}
        }
        consider(g);
      }
    }else if(form===2){
      // Maximize the number of isolated targets helped per companion.
      // Test both the unrestricted row solution and the four grid offsets.
      const allowed=ids.filter(i=>(!start.cells[i]||start.cells[i]===seed)&&
        !neighbors[i].some(j=>start.cells[j]&&G.crop(start.cells[j])===kind));
      for(const i of allowed)minimum({[seed]:+!start.cells[i],[other]:+!neighbors[i].some(j=>start.cells[j])});
      for(const mode of [-1,0,1,2,3]){
        const g=copy(start),c=g.cells,remain={...left};
        const targets=allowed.filter(i=>c[i]|| (mode===-1?ideal.cells[i]===seed:i%2+2*(Math.floor(i/12)%2)===mode));
        // For the shopping list use shared companions. Filling every
        // neighboring tile is optional, even on a large field.
        const compact=copy(start),needsNeighbor=new Set(targets.filter(i=>!neighbors[i].some(j=>c[j])));
        const spare={...left};
        while(needsNeighbor.size){
          let pick,top=0;
          for(const j of free)if(!compact.cells[j]&&!targets.includes(j)){
            const count=neighbors[j].filter(i=>needsNeighbor.has(i)).length;
            if(count>top){top=count;pick=j}
          }
          if(!top)break;
          const item=extras.find(v=>spare[v]>0)||other;
          compact.cells[pick]=item;
          spare[item]=(spare[item]||0)-1;
          for(const i of neighbors[pick])needsNeighbor.delete(i);
        }
        for(const i of targets)if(!needsNeighbor.has(i))compact.cells[i]=seed;
        consider(compact);
        let s=available(seed);
        const ordered=targets.slice().sort((i,j)=>center(i)-center(j));
        for(const i of ordered)if(!c[i]&&s&&neighbors[i].some(j=>c[j]&&G.crop(c[j])!==kind)){c[i]=seed;s--}
        const support=i=>neighbors[i].filter(j=>c[j]&&G.crop(c[j])!==kind).length;
        for(let k=0;k<Math.min(pool,ids.length);k++){
          const item=extras.find(v=>remain[v]>0);
          let pick,top=0;
          for(const j of free)if(!c[j]&&!targets.includes(j)){
            let gain=0,budget=s;
            const near=[];
            for(const i of neighbors[j])if(targets.includes(i)&&(c[i]||budget)){
              const n=support(i);
              if(!c[i]){budget--;near.push(i)}
              gain+=!n?1000:n===2?10:4;
            }
            if(gain>top){top=gain;pick={j,near}}
          }
          if(!pick)break;
          c[pick.j]=item;remain[item]--;
          for(const i of pick.near){c[i]=seed;s--}
        }
        consider(g);
      }
    }else{
      const g=copy(start),c=g.cells;
      const eligible=free.filter(i=>form!==3||!neighbors[i].some(j=>c[j]&&G.crop(c[j])!==kind));
      if(eligible.length)minimum({[seed]:1});
      for(let k=0;k<available(seed)&&eligible.length;k++){
        const rank=i=>neighbors[i].filter(j=>c[j]).length*20-center(i);
        const i=eligible.reduce((a,b)=>rank(a)>=rank(b)?a:b);
        c[i]=seed;eligible.splice(eligible.indexOf(i),1);
      }
      if(form===3){
        for(const v of [seed+2,seed+1])for(let n=0;n<available(v);n++){
          let top=0,pick;
          for(const i of eligible)if(!c[i]){
            const hits=neighbors[i].filter(j=>c[j]===seed).length;
            if(hits>top){pick=i;top=hits}
          }
          if(!top)break;
          c[pick]=v;
        }
      }
      consider(g);
    }
    return {...best,capacity,missing:short||{},first};
  }
  return {normalize,usage,plan,deficit};
})(typeof module!=="undefined"?require("./garden.js"):Garden);
if(typeof module!=="undefined")module.exports=Nursery;
