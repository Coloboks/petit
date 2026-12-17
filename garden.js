"use strict";
const Garden=(()=>{
  // The reference table gives a joint probability for both purple variants.
  // Never redistribute the conditional gold share without a documented rule.
  const table={
    1:[[0,100,0,0,0],[950,20,80,0,0],[1000,0,92,4,4],[1020,0,84,12,4],[1100,0,77,15,8]],
    2:[[0,100,0,0,0],[1000,50,50,0,0],[1100,38,60,2,0],[1950,20,80,0,0],[2000,0,92,4,4],[2020,0,88,8,4],[2040,0,84,12,4],[2100,0,77,15,8]]
  };
  const id=(x,y)=>y*12+x;
  function create(){
    const g={w:5,h:5,cells:Array(144).fill(0),water:2,friend:false,fertilizer:false,pests:false,unlocked:false};
    for(let x=1;x<4;x++)for(let y=1;y<4;y++)g.cells[id(x,y)]=x===2?1:6;
    return g;
  }
  function normalize(data){
    if(!Array.isArray(data?.cells))return create();
    const g=create();
    for(const k of ["h","w"])if(Number.isInteger(data[k]))g[k]=Math.max(2,Math.min(12,data[k]));
    for(const k of ["friend","fertilizer","pests","unlocked"])g[k]=data[k]===true;
    const goal=data.goal;
    const validCrop=n=>Number.isInteger(n)&&n>=0&&n<17;
    if(validCrop(goal?.kind)&&validCrop(goal.partner)&&goal.kind!==goal.partner&&[0,1,2,3,4].includes(goal.form))
      g.goal={kind:goal.kind,form:goal.form,partner:goal.partner,keep:goal.keep===true};
    if([0,1,2].includes(data.water))g.water=data.water;
    g.cells=g.cells.map((_,i)=>Number.isInteger(data.cells[i])&&data.cells[i]>0&&data.cells[i]<=85&&[1,2,3].includes(data.cells[i]%5)?data.cells[i]:0);
    if(Array.isArray(data.fixed))g.fixed=g.cells.map((v,i)=>v===data.fixed[i]?v:0);
    return g;
  }
  const visible=(g,x,y)=>x>=0&&y>=0&&x<g.w&&y<g.h;
  const crop=v=>Math.floor(v/5);
  function forecast(g,i,days){
    const val=g.cells[i],target=crop(val),x=i%12,y=Math.floor(i/12);
    const near=[],squares=[];
    const get=(x,y)=>visible(g,x,y)?g.cells[id(x,y)]:0;
    for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++)if(get(u,v)&&!(u===x&&v===y))near.push(get(u,v));
    for(let u=x-1;u<=x;u++)for(let v=y-1;v<=y;v++)if(visible(g,u,v)&&visible(g,u+1,v+1)){
      const ids=[id(u,v),id(u+1,v),id(u,v+1),id(u+1,v+1)];
      const forms=ids.map(j=>g.cells[j]);
      if(forms.includes(target*5+2)&&forms.includes(target*5+3))squares.push(ids);
    }
    const pair=squares.length>0, same=near.filter(v=>crop(v)===target).length,different=near.length-same;
    const wet=Math.min(days,g.water);
    const score=wet*1000+(days-wet)*50+(g.friend?20*wet:0)+(g.fertilizer?100:0)-(g.pests?50*days:0);
    const [,low,normal,rare,potential]=table[days].filter(row=>score>=row[0]).at(-1);
    return {near,squares,pair,same,different,score,low,normal,rare,potential,gold:g.unlocked&&pair?potential:0};
  }
  const indices=g=>Array.from({length:g.w*g.h},(_,i)=>id(i%g.w,Math.floor(i/g.w)));

  // Row DP for Strange. Give every new target exclusively different neighbors,
  // then maximize the count of such targets and finally the total adjacency.
  function mixed(g,seed,other){
    const masks=[];
    for(let m=0;m<1<<g.w;m++)if(!(m&(m<<1)))masks.push(m);
    let prev=[{mask:0,score:0}];
    for(let y=0;y<g.h;y++){
      let blocked=0;
      const weights=[];
      for(let x=0;x<g.w;x++){
        const i=id(x,y);
        if(g.cells[i])blocked|=1<<x;
        for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++){
          if(!visible(g,u,v))continue;
          const value=g.cells[id(u,v)];
          if(value&&crop(value)===crop(seed))blocked|=1<<x;
        }
        weights.push(2000+(1+(x>0)+(x<g.w-1))*(1+(y>0)+(y<g.h-1))-1);
      }
      const next=[];
      for(const mask of masks)if(!(mask&blocked)){
        const excluded=mask|(mask<<1)|(mask>>1);
        let parent;
        for(const row of prev)if(!(row.mask&excluded)&&(!parent||row.score>parent.score))parent=row;
        let score=parent.score;
        for(let x=0;x<g.w;x++)if(mask&(1<<x))score+=weights[x];
        next.push({mask,score,parent});
      }
      prev=next;
    }
    let row=prev.reduce((a,b)=>a.score>b.score?a:b);
    for(let y=g.h-1;y>=0;y--,row=row.parent)for(let x=0;x<g.w;x++)
      if(row.mask&(1<<x))g.cells[id(x,y)]=seed;
    for(const i of indices(g))if(g.cells[i]===seed){
      const x=i%12,y=Math.floor(i/12);
      for(let u=x-1;u<=x+1;u++)for(let v=y-1;v<=y+1;v++)
        if(visible(g,u,v)&&!g.cells[id(u,v)])g.cells[id(u,v)]=other;
    }
  }

  // Compare rectangular partitions into 2- and 3-wide beds. An alternating
  // line of adults serves the seedlings on both sides. Reuse fixed plants.
  function crown(g,seed){
    const memo=new Map();
    function solve(x,y,w,h){
      const key=((id(x,y)*13+w)*13+h);
      if(memo.has(key))return memo.get(key);
      let best={score:0};
      function bed(vertical,line,flip,diagonal=false){
        const entries=[];
        let score=0;
        for(let v=0;v<h;v++)for(let u=0;u<w;u++){
          const i=id(x+u,y+v),a=vertical?v:u,b=vertical?u:v;
          const adult=diagonal?((u+v)%2===line):b===line;
          const value=adult?seed+1+((a+flip)%2):seed;
          if(g.cells[i]&&g.cells[i]!==value)return;
          if(!adult)score+=1000;
          else if(!g.cells[i])score--;
          entries.push([i,value]);
        }
        if(score>best.score)best={score,entries};
      }
      for(let flip=0;flip<2;flip++){
        if(h<=3)bed(false,1,flip);
        if(w<=3)bed(true,1,flip);
        if(h===2)bed(false,0,flip);
        if(w===2)bed(true,0,flip);
        if(w===2&&h===2)for(let line=0;line<2;line++)bed(false,line,flip,true);
      }
      // Two intersecting rows share their corner adult and serve nine
      // seedlings in a 4×4 bed. The two unused corners can stay occupied.
      if(w===4&&h===4)for(let mirror=0;mirror<8;mirror++){
        const entries=[];
        let score=0,valid=true;
        for(let u=0;u<4;u++)for(let v=0;v<4;v++){
          if(u===v&&(u===0||u===3))continue;
          const i=id(x+(mirror&1?3-u:u),y+(mirror&2?3-v:v));
          const adult=(u===1&&v>0)||(v===1&&u>0);
          const value=adult?seed+1+((u+v+(mirror>>2))%2):seed;
          if(g.cells[i]&&g.cells[i]!==value)valid=false;
          score+=adult?(g.cells[i]?0:-1):1000;
          entries.push([i,value]);
        }
        if(valid&&score>best.score)best={score,entries};
      }
      function split(a,b){
        const score=a.score+b.score;
        if(score>best.score)best={score,a,b};
      }
      for(let k=2;k<=w-2;k++)split(solve(x,y,k,h),solve(x+k,y,w-k,h));
      for(let k=2;k<=h-2;k++)split(solve(x,y,w,k),solve(x,y+k,w,h-k));
      // Skip a blocked border when it cannot be part of a complete bed.
      if(g.goal.keep){
        function skip(part){if(part.score>best.score)best=part}
        if(w>2){skip(solve(x+1,y,w-1,h));skip(solve(x,y,w-1,h))}
        if(h>2){skip(solve(x,y+1,w,h-1));skip(solve(x,y,w,h-1))}
      }
      memo.set(key,best);
      return best;
    }
    function apply(bed){
      if(bed.entries)for(const [i,v] of bed.entries)g.cells[i]=v;
      else if(bed.a){apply(bed.a);apply(bed.b)}
    }
    apply(solve(0,0,g.w,g.h));
  }

  function inspect(g,days){
    const {kind,form}=g.goal,seed=5*kind+1;
    const counts=new Map(),targets=[],good=[],parents=new Set();
    let pick=-1,highest=-1;
    for(const i of indices(g)){
      const value=g.cells[i];
      if(!value)continue;
      counts.set(value,(counts.get(value)||0)+1);
      if(value!==seed)continue;
      targets.push(i);
      const a=forecast(g,i,days);
      const suitable=form===4?a.pair:form===3?!a.different:form===2?a.different&&!a.same:true;
      if(!suitable)continue;
      good.push(i);
      if(form===4)for(const j of a.squares.flat())if([seed+1,seed+2].includes(g.cells[j]))parents.add(j);
      const rating=form===2?a.different:a.same;
      if(rating>highest){pick=i;highest=rating}
    }
    const a=forecast(g,pick<0?0:pick,days);
    const rate=[a.low,a.normal,a.rare,a.rare,a.gold][form];
    const max=Math.max(...table[days].map(row=>row[[1,2,3,3,4][form]]));
    return {counts,targets,good,parents,pick,rate:good.length?rate:0,max};
  }
  function bestCare(g){
    const form=g.goal.form;
    Object.assign(g,{water:form===0?0:2,friend:false,pests:false,fertilizer:form>=2});
  }
  function arrange(src,goal,days){
    const g={...src,cells:src.cells.slice(),goal:{...goal}};
    delete g.fixed;
    const seed=goal.kind*5+1;
    if(!goal.keep)for(const i of indices(g))g.cells[i]=0;
    if(goal.form===4)crown(g,seed);
    else if(goal.form===2)mixed(g,seed,goal.partner*5+1);
    else for(const i of indices(g))if(!g.cells[i])g.cells[i]=seed;
    bestCare(g);
    return {garden:g,report:inspect(g,days)};
  }
  return {create,normalize,visible,id,crop,forecast,table,arrange,inspect,bestCare,indices};
})();
if(typeof module!=="undefined")module.exports=Garden;
