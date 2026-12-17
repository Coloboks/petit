"use strict";
// Tile ids and material positions form part of version 1 of the public URL.
const World=(()=>{
  const resources=["broken-wood","stone","wheat","iron-ore","quartz","coins"];
  const types=[
    ["grass"],["path"],["paving"],["water"],
    ["house",4,3],["cottage",3,3],["shop",4,3],["museum",5,4],
    ["apple",2,2],["pine",2,2],["ginkgo",2,2],["patch",3,3],
    ["bench",2,1,[5,5]],["chair",1,1,[3,2]],["table",2,2,[5]],
    ["lamp",1,1,[0,0,8,5]],["fence",1,1,[1,0,1]],["workshop",2,1,[5]],
    ["bridge",1,4,[10,5]],["ramp",1,3,[10,5]],["scarecrow",1,1,[10,0,5]]
  ].map(([name,w=1,h=1,cost],k)=>({k,name,w,h,cost:cost&&resources.map((_,i)=>cost[i]||0)}));
  const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  const dims=(w,h)=>integer(w,8,48)&&integer(h,8,48);
  const fresh=(w=24,h=18)=>({w,h,name:"",land:Array(w*h).fill(0),items:[],rates:{}});
  const piece=(k,x=0,y=0)=>({k,x,y,w:types[k].w,h:types[k].h,r:0,c:0});
  function cells(b,o,fn){
    for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++)fn(y*b.w+x);
  }
  const hit=(b,x,y)=>b.items.findIndex(o=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h);
  function can(b,o,ignore=-1){
    if(o.x<0||o.y<0||o.x+o.w>b.w||o.y+o.h>b.h)return false;
    if(b.items.some((p,i)=>i!==ignore&&o.x<p.x+p.w&&p.x<o.x+o.w&&o.y<p.y+p.h&&p.y<o.y+o.h))return false;
    let ok=true;
    if(o.k!==18)cells(b,o,i=>{if(b.land[i]===3)ok=false});
    return ok;
  }
  function resize(b,w,h){
    if(!dims(w,h)||b.items.some(o=>o.x+o.w>w||o.y+o.h>h)||b.land.some((v,i)=>v&&(i%b.w>=w||Math.floor(i/b.w)>=h)))return false;
    b.land=Array.from({length:w*h},(_,i)=>i%w<b.w?b.land[Math.floor(i/w)*b.w+i%w]||0:0);
    b.w=w;b.h=h;return true;
  }
  function starter(){
    const b=fresh();
    const line=(y,x,n,t)=>b.land.fill(t,y*b.w+x,y*b.w+x+n);
    for(let y=0;y<18;y++)line(y,[16,16,16,16,16,16,16,16,16,16,16,15,14,14,14,15,15,15][y],2,3);
    line(11,14,4,3);line(12,13,6,3);line(13,13,6,3);line(14,14,4,3);
    for(let y=5;y<18;y++)line(y,6,2,1);
    line(7,1,15,1);line(7,18,5,1);
    for(let y=5;y<7;y++)line(y,20,1,1);
    for(let y=6;y<10;y++)line(y,9,5,2);
    for(let y=4;y<7;y++)line(y,11,1,2);
    function add(k,x,y,extra={}){
      const o={...piece(k,x,y),...extra};
      if(!can(b,o))throw Error("Invalid sample object "+k);
      b.items.push(o);
    }
    add(4,4,2);add(6,10,1);add(5,19,2);add(18,15,7,{w:4,h:1,r:1});
    add(11,2,10,{c:10});add(11,2,14,{c:0});add(20,5,10);
    add(14,10,7);add(13,9,7);add(13,12,8,{r:2});add(12,9,12);add(17,19,10);
    for(const [x,y] of [[1,1],[1,4],[8,3],[21,13],[19,15],[9,15]])add(9,x,y);
    for(const [x,y] of [[19,5],[21,5],[11,13],[21,9]])add(8,x,y);
    for(const [x,y] of [[8,10],[11,10],[21,15]])add(10,x,y);
    for(const [x,y] of [[5,6],[8,6],[14,7],[19,7],[5,14],[13,9]])add(15,x,y);
    for(let x=1;x<6;x++)add(16,x,9);
    return b;
  }
  function totals(b){
    const counts=types.map(()=>0),sum=resources.map(()=>0),seeds=Array(17).fill(0);
    let area=0;
    for(const k of b.land)counts[k]++;
    for(const o of b.items){
      counts[o.k]++;area+=o.w*o.h;
      if(o.k===11)seeds[o.c]+=o.w*o.h;
    }
    const pending=[];
    counts.forEach((n,k)=>{
      if(!n)return;
      const cost=b.rates[k]||types[k].cost;
      if(cost)cost.forEach((v,i)=>sum[i]+=n*v);
      else if(k>=4&&k<=7)pending.push(k);
    });
    return {counts,sum,seeds,area,pending};
  }
  function validate(v){
    if(!v||!dims(v.w,v.h)||typeof v.name!=="string"||v.name.length>48||/[\x00-\x1f]/.test(v.name))return null;
    if(!Array.isArray(v.land)||v.land.length!==v.w*v.h||!v.land.every(x=>integer(x,0,3))||
       !Array.isArray(v.items)||v.items.length>v.land.length||!v.rates||typeof v.rates!=="object")return null;
    const b={...fresh(v.w,v.h),land:v.land.slice(),name:v.name};
    for(const o of v.items){
      if(!o||!integer(o.k,4,types.length-1)||!integer(o.x,0,47)||!integer(o.y,0,47)||
        !integer(o.w,1,48)||!integer(o.h,1,48)||!integer(o.r,0,3)||!integer(o.c,0,o.k===11?16:0)||!can(b,o))return null;
      const {k,x,y,w,h,r,c}=o;b.items.push({k,x,y,w,h,r,c});
    }
    for(const [key,cost] of Object.entries(v.rates)){
      if(!integer(+key,1,types.length-1)||String(+key)!==key||!Array.isArray(cost)||
        cost.length!==resources.length||!cost.every(n=>integer(n,0,999999)))return null;
      b.rates[key]=cost.slice();
    }
    return b;
  }
  // Run-length terrain, compact object descriptors and checksum. No inventory.
  const hash=bytes=>bytes.reduce((h,v)=>Math.imul(h^v,16777619)>>>0,2166136261);
  function encode(b){
    const name=new TextEncoder().encode(b.name),a=[b.w,b.h,name.length,...name];
    for(let i=0;i<b.land.length;){
      let n=1;while(n<64&&b.land[i+n]===b.land[i])n++;
      a.push(b.land[i]*64+n-1);i+=n;
    }
    a.push(b.items.length>>8,b.items.length&255);
    for(const o of b.items){
      const t=types[o.k],custom=t.w!==o.w||t.h!==o.h;
      a.push(o.k+32*o.r+(custom?128:0),o.x,o.y);
      if(custom)a.push(o.w,o.h);
      if(o.k===11)a.push(o.c);
    }
    for(const [k,cost] of Object.entries(b.rates)){
      a.push(+k);
      for(const v of cost)a.push(v>>16,(v>>8)&255,v&255);
    }
    const crc=hash(a);
    a.push(crc>>>24,crc>>>16&255,crc>>>8&255,crc&255);
    return "#p=1"+btoa(String.fromCharCode(...a)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  }
  function decode(s){
    if(!/^#p=1[\w-]{14,24576}$/.test(s))return null;
    try{
      const raw=atob(s.slice(4).replaceAll("-","+").replaceAll("_","/"));
      const a=Uint8Array.from(raw,c=>c.charCodeAt(0)),end=a.length-4;
      if(hash(a.subarray(0,end))!==new DataView(a.buffer).getUint32(end))return null;
      let i=0;
      const get=()=>{if(i>=end)throw Error();return a[i++]};
      const w=get(),h=get(),len=get();
      if(!dims(w,h))return null;
      const b=fresh(w,h);
      b.name=new TextDecoder("utf-8",{fatal:true}).decode(a.subarray(i,i+len));i+=len;
      for(let j=0;j<w*h;){
        const code=get(),n=(code&63)+1;
        if(j+n>w*h)return null;
        b.land.fill(code>>6,j,j+n);j+=n;
      }
      const count=get()*256+get();
      if(count>w*h)return null;
      for(let j=0;j<count;j++){
        const meta=get(),o=piece(meta&31,get(),get());o.r=meta>>5&3;
        if(meta&128){o.w=get();o.h=get()}
        if(o.k===11)o.c=get();
        b.items.push(o);
      }
      while(i<end){const k=get();b.rates[k]=resources.map(()=>get()*65536+get()*256+get())}
      const safe=validate(b);
      return safe&&encode(safe)===s?safe:null;
    }catch{return null}
  }
  return {types,resources,fresh,starter,piece,can,hit,resize,totals,validate,encode,decode};
})();
if(typeof module!=="undefined")module.exports=World;
