"use strict";
// Original map miniatures, drawn in 100-unit local coordinates.
const WorldArt=(()=>{
  const path=(d,c,stroke="none",width=3)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${width}"/>`;
  const box=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("");
  const shadow=oval(52,85,44,10,"#497b4945");
  function house(k){
    const [roof,trim,light]=[["#e37653","#9b4c39","#ffb371"],["#558fbc","#3e637f","#9fdce0"],["#368e81","#23575a","#79c5a2"],["#8976b4","#584a85","#c7b1da"]][k-4];
    const window=x=>box(x,60,15,19,4,"#a36b41")+box(x+2,62,11,14,2,"#8acdda")+box(x+6,62,2,14,1,"#fff4cd")+box(x+2,68,11,2,1,"#fff4cd")+box(x-2,77,19,4,2,"#cc874a");
    return shadow+box(11,39,78,50,5,"#a07149")+box(14,42,72,42,3,"#ffe7b0")+box(14,45,72,12,1,"#e9b674")+
      window(19)+window(66)+path("M39 88V68C39 52 61 52 61 68V88Z",trim)+box(43,65,14,22,4,"#c5844f")+dot(54,75,1.8,"#ffe581")+box(36,86,28,5,2,"#e9bd89")+
      box(70,9,10,22,2,"#ac634c")+box(68,8,14,6,2,"#ffdfb6")+
      path("M4 51L19 19Q20 16 26 16H74Q80 16 81 19L96 51Q96 56 91 56H9Q4 56 4 51Z",roof,trim,3)+
      path("M22 20H77M18 29H82M13 40H87","none",light,3)+
      (k===6?many(9,i=>box(5+i*10,44,10,15,4,i%2?"#fff1c1":"#ed7352"))+box(31,28,38,12,6,"#ffdc84")+path("M39 34H61","none",trim,3):
       path("M27 48L50 22L73 48Z","#ffedbf",trim,4)+dot(50,40,6,trim)+dot(50,40,3,"#abdddc"))+
      (k===7?many(4,i=>box([15,31,64,80][i],54,6,31,2,"#fffef1"))+path("M50 4L54 11L62 12L56 18L57 26L50 22L43 26L44 18L38 12L46 11Z","#ffda59"):"")+
      [15,82].map(x=>oval(x,85,12,6,"#519761")+dot(x-4,83,3,"#ffefa9")+dot(x+4,85,3,"#ff8985")).join("");
  }
  function tree(k){
    const base=oval(52,86,36,9,"#326e4b40")+box(42,57,15,33,5,"#985e3a")+box(45,70,5,17,2,"#d18a53");
    if(k===9)return base+many(3,i=>{
      const y=77-i*19,d=36-i*7;
      return path(`M50 ${y-40} Q${50-d*.7} ${y-12} ${50-d} ${y-6} Q50 ${y+12} ${50+d} ${y-6} Q${50+d*.65} ${y-18} 50 ${y-40}`,["#278267","#42a47c","#75c675"][i],"#347958",3);
    });
    const colors=k===8?["#37844b","#60ac45","#97d859","#c8eb77"]:["#cb832c","#eaaa31","#ffce4d","#ffec90"];
    return base+oval(50,53,41,28,colors[0])+[[29,46,22,1],[70,48,22,1],[49,34,27,1],[28,38,18,2],[68,39,18,2],[49,26,21,2],[46,18,11,3],[25,32,8,3]].map(([x,y,r,c])=>dot(x,y,r,colors[c])).join("")+
      (k===8?[[27,50],[55,36],[72,56],[47,62]].map(([x,y])=>dot(x,y,7,"#da4d3e")+dot(x-1,y-2,5,"#ff7251")+dot(x-3,y-3,1.8,"white")).join(""):"");
  }
  const timber="#955833",board="#eeb274",rail="#ffdc97",ink="#4e5652";
  function sprite(k){
    if(k>=4&&k<=7)return house(k);
    if(k>=8&&k<=10)return tree(k);
    if(k===11)return box(5,5,90,90,12,"#a26b41")+many(3,i=>box(9,12+i*27,82,21,7,"#d99358")+many(3,j=>dot(22+j*27,21+i*27,8,"#59983f")+dot(18+j*27,17+i*27,5,"#b8dc56")));
    if(k===12||k===17||k===16){
      return shadow+box(12,21,10,65,3,timber)+box(78,21,10,65,3,timber)+
        many(2,i=>box(4,26+i*23,92,18,4,timber)+box(4,23+i*23,92,15,3,k===16?rail:board))+
        (k===17?box(32,12,30,18,4,ink)+path("M47 22L68 62","none","#8c502c",7):"");
    }
    if(k===13)return shadow+box(20,33,12,53,3,timber)+box(68,33,12,53,3,timber)+box(15,9,70,31,8,timber)+box(17,11,66,21,5,rail)+box(12,42,76,30,7,timber)+box(12,37,76,26,7,board);
    if(k===14)return shadow+box(40,40,20,47,3,timber)+oval(50,46,44,32,timber)+oval(50,39,44,31,board)+oval(50,37,38,25,rail)+dot(50,36,12,"#fff9e0")+dot(50,36,7,"#ee7751");
    if(k===15)return shadow+box(44,30,12,56,4,ink)+box(33,81,34,10,4,ink)+box(24,22,52,36,8,ink)+box(30,26,40,25,4,"#ffce51")+dot(50,36,10,"#fff7b2")+path("M15 25L50 4L85 25Z",ink);
    if(k===18||k===19)return box(6,0,88,100,3,timber)+many(10,i=>box(10,2+i*9.7,80,8.5,1,i%2?board:rail))+box(4,1,7,98,1,"#b37140")+box(89,1,7,98,1,"#b37140");
    if(k===20)return shadow+path("M50 40V86M14 46L86 46","none",timber,9)+path("M24 39H76L83 57L66 54V72H34V54L17 57Z","#d96146")+dot(50,30,18,"#ffe5ab")+box(18,19,64,8,4,"#c0833a")+box(34,5,32,17,5,"#e7b448")+dot(43,33,3,ink)+dot(57,33,3,ink);
    if(k===3)return box(3,3,94,94,20,"#59bede")+many(3,i=>path(`M16 ${31+20*i} q8 7 17 0 t17 0 t17 0 t17 0`,"none","#c9f9ff",5));
    if(k===1||k===2)return box(3,3,94,94,20,k===1?"#e1ac68":"#ae9d89")+many(3,i=>box(13,11+27*i,74,22,6,k===1?"#f4ce90":"#e7d8bd"));
    return box(3,3,94,94,20,"#a0d468")+path("M50 77Q2 43 23 32Q39 32 49 59Q42 10 54 12Q68 17 60 57Q83 25 86 41Q88 53 50 77","#559854");
  }
  const thumb=k=>`<svg viewBox="0 0 100 100" aria-hidden="true">${sprite(k)}</svg>`;
  const symbol=(k,w=1,h=1)=>`<svg width="${w}" height="${h}" viewBox="0 0 100 100" preserveAspectRatio="none"><use href="#wo-${k}"/></svg>`;
  function object(o,border="",opacity=1){
    const {x,y,w,h,k,r,c}=o,side=r%2;
    const inner=k===11?box(.02,.02,w-.04,h-.04,.16,"#98603e")+many(h,j=>box(.08,j+.09,w-.16,.82,.16,"#c68952")+many(w,i=>`<use href="#ws-${c}" x="${i}" y="${j}"/>`)):
      `<g transform="translate(${w/2} ${h/2}) rotate(${90*r}) translate(${-(side?h:w)/2} ${-(side?w:h)/2})">${symbol(k,side?h:w,side?w:h)}</g>`;
    return `<g transform="translate(${x} ${y})" opacity="${opacity}">${inner}${border?`<rect x=".03" y=".03" width="${w-.06}" height="${h-.06}" rx=".14" fill="${border}" fill-opacity=".12" stroke="${border}" stroke-width=".08"/>`:""}</g>`;
  }
  function terrain(b,i){
    const k=b.land[i],x=i%b.w,y=Math.floor(i/b.w);
    if(!k)return "";
    const fill=["","#f1cd8d","#dcccaf","#52bada"][k];
    const adj=(a,d)=>x+a>=0&&x+a<b.w&&b.land[i+d*b.w+a]===k;
    const l=adj(-1,0),t=adj(0,-1),r=adj(1,0),d=adj(0,1);
    const z=k===3?.36:.2;
    const shape=`M${l||t?0:z} 0H${r||t?1:1-z}Q1 0 1 ${r||t?0:z}V${r||d?1:1-z}Q1 1 ${r||d?1:1-z} 1H${l||d?0:z}Q0 1 0 ${l||d?1:1-z}V${l||t?0:z}Q0 0 ${l||t?0:z} 0Z`;
    let details=k===2?box(.04,.04,.92,.92,.16,"#f3e5c7"):"";
    if(k===3)details+=(i%3===0?path("M.2 .6q.08 .07 .16 0t.16 0t.16 0","none","#acf1ef",.05):"")+
      path((!t?"M.3 .08H.7":"")+(!d?"M.3 .92H.7":"")+(!l?"M.08 .3V.7":"")+(!r?"M.92 .3V.7":""),"none","#8fdfdc",.09);
    else if(i%3===1)details+=oval(.38,.47,.09,.05,"#b9935f70")+oval(.56,.58,.05,.035,"#c2915f70");
    return `<g transform="translate(${x} ${y})">${path(shape,fill,fill,.025)}${details}</g>`;
  }
  function scene(b,grid,selected,media,stamp){
    const crops=[...new Set(b.items.filter(o=>o.k===11).map(o=>o.c))];
    if(stamp?.k===11&&!crops.includes(stamp.c))crops.push(stamp.c);
    const defs=World.types.slice(4).map(t=>`<g id="wo-${t.k}">${sprite(t.k)}</g>`).join("")+
      crops.map(c=>`<g id="ws-${c}"><image x=".07" y=".06" width=".86" height=".86" href="${media(plants[c].art[1])}"/></g>`).join("");
    const flowers=[[1.3,1.2],[4.4,2.7],[2.5,4.6]].map(([x,y],i)=>dot(x,y,.1,i===1?"#ffdfa1":"#fff7ba")+dot(x,y,.04,"#e49939")).join("");
    return `<defs>${defs}
      <pattern id="wlawn" width="6" height="5" patternUnits="userSpaceOnUse">${flowers}
      ${many(17,i=>path(`M${(i*2.71)%5.8} ${.4+(i*1.83)%4.4}l.086 .1 .06 -.15`,"none",i%2?"#8fc767":"#b9df88",.05))}</pattern>
      <pattern id="wgrid" width="1" height="1" patternUnits="userSpaceOnUse">${path("M0 1V0H1","none","#396f5c45",.035)}</pattern></defs>
      ${box(0,0,b.w,b.h,0,"#a5d77b")}${box(0,0,b.w,b.h,0,"url(#wlawn)")}
      ${b.land.map((_,i)=>terrain(b,i)).join("")}
      ${grid?box(0,0,b.w,b.h,0,"url(#wgrid)"):""}
      ${b.items.map((o,i)=>object(o,i===selected?"#136557":"")).join("")}<g id="world-cursor"></g>`;
  }
  return {scene,object,thumb};
})();
