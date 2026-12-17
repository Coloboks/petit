"use strict";
// Only visible planting codes, layout dimensions, care flags and a crop goal
// travel in the fragment. Repeated cells use single-character run markers.
const GardenLink=(G=>{
  const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  const flags=["friend","fertilizer","pests","unlocked"];
  function check(text){
    let crc=0xfff;
    for(let i=0;i<text.length;i++){
      crc^=text.charCodeAt(i)<<4;
      for(let j=0;j<8;j++)crc=((crc<<1)^(crc&2048?0x80f:0))&4095;
    }
    return abc[crc>>6]+abc[crc&63];
  }
  function encode(input){
    const g=G.normalize(input),d=g.goal;
    const care=flags.reduce((s,k,j)=>s+(g[k]?4<<j:0),g.water);
    let body="1"+abc[g.w]+abc[g.h]+abc[care]+abc[d?d.kind+1:0];
    if(d)body+=abc[d.form+(d.keep?8:0)]+abc[d.partner];
    const values=G.indices(g).map(i=>g.cells[i]).map(v=>v?G.crop(v)*3+v%5:0);
    for(let i=0;i<values.length;){
      const v=values[i++];body+=abc[v];
      let n=0;
      while(i<values.length&&values[i]===v&&n<13){n++;i++}
      if(n)body+=abc[n===1?v:50+n];
    }
    return "#g="+body+check(body);
  }
  function decode(hash){
    if(!/^#g=1[A-Za-z0-9_-]{7,153}$/.test(hash))return null;
    const body=hash.slice(3,-2);
    if(check(body)!==hash.slice(-2))return null;
    let pos=1;
    const read=()=>abc.indexOf(body[pos++]);
    const w=read(),h=read(),bits=read(),kind=read()-1;
    if(w<2||w>12||h<2||h>12||(bits&3)>2||kind>=17)return null;
    const g={w,h,cells:Array(144).fill(0),water:bits&3};
    flags.forEach((k,i)=>g[k]=!!(bits&(4<<i)));
    if(kind>=0){
      const form=read(),partner=read();
      if(form<0||form>12||(form&7)>4||partner<0||partner>=17||partner===kind)return null;
      g.goal={kind,form:form&7,keep:!!(form&8),partner};
    }
    const ids=G.indices(g);
    let n=0,v=0;
    while(pos<body.length){
      const code=read(),count=code<=51?1:code-50;
      if(code>51&&!n||n+count>ids.length)return null;
      if(code<=51)v=code?5*Math.floor((code-1)/3)+(code-1)%3+1:0;
      for(let j=0;j<count;j++)g.cells[ids[n++]]=v;
    }
    return n===ids.length&&encode(g)===hash?g:null;
  }
  return {encode,decode};
})(typeof module!=="undefined"?require("./garden.js"):Garden);
if(typeof module!=="undefined")module.exports=GardenLink;
