"use strict";
const BagVision=(()=>{
 const backgrounds=[[203,203,198],[132,181,187],[159,133,165],[211,166,60]];
 const dist=(data,i,c)=>Math.max(Math.abs(data[i]-c[0]),Math.abs(data[i+1]-c[1]),Math.abs(data[i+2]-c[2]));
 function slots({width:w,height:h,data}){
   const flags=new Uint8Array(w*h),queue=new Int32Array(w*h),found=[];
   for(let p=0;p<flags.length;p++){
     const i=p*4;
     if(data[i+3]<150)continue;
     for(let k=0;k<4;k++)if(dist(data,i,backgrounds[k])<=15){flags[p]=k+1;break}
   }
   for(let p=0;p<flags.length;p++){
     const tag=flags[p];
     if(!tag)continue;
     let left=w,right=0,top=h,bottom=0,size=1;
     queue[0]=p;flags[p]=0;
     function add(v){if(flags[v]===tag){queue[size++]=v;flags[v]=0}}
     for(let j=0;j<size;j++){
       const v=queue[j],x=v%w,y=(v/w)|0;
       left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
       if(x>0)add(v-1);if(x<w-1)add(v+1);add(v-w);add(v+w);
     }
     let a=right-left+1,b=bottom-top+1,d=Math.max(a,b);
     if(d<32 || d>420 || Math.min(a,b)<d*.68 || size<.1*d*d || size>.84*d*d)continue;
     let x=(right+left)/2,y=(bottom+top)/2,hits=0;
     for(let i=0;i<32;i++){
       let t=i*Math.PI/16,xx=Math.round(x+.46*d*Math.cos(t)),yy=Math.round(y+.46*d*Math.sin(t));
       if(dist(data,4*(yy*w+xx),backgrounds[tag-1])<24)hits++;
     }
     if(hits<11)continue;
     if(Math.abs(a-b)>1){
       let score=-1;
       for(let delta=-Math.abs(a-b)/2;delta<=Math.abs(a-b)/2;delta+=1){
         const u=(right+left)/2+(a<b?delta:0),v=(bottom+top)/2+(b<a?delta:0);
         let s=0;
         for(let l=0;l<60;l++){
           const cs=Math.cos(l*Math.PI/30),sn=Math.sin(l*Math.PI/30);
           for(let r of [.478,.518]){
             const k=4*(Math.round(v+r*d*sn)*w+Math.round(u+r*d*cs));
             s+=Number((dist(data,k,backgrounds[tag-1])<26)===(r<.5));
           }
         }
         if(s>score){score=s;x=u;y=v}
       }
     }
     found.push({x,y,d,tag:tag-1,q:Math.max(0,tag-2)});
   }
   if(!found.length)return [];
   const best=found.map(a=>[a.d,found.filter(b=>Math.abs(a.d-b.d)<a.d*.09).length]).sort((a,b)=>b[1]-a[1]||b[0]-a[0])[0];
   return found.filter(c=>Math.abs(c.d-best[0])<best[0]*.15).sort((a,b)=>Math.abs(a.y-b.y)<best[0]*.45?a.x-b.x:a.y-b.y);
 }

 const ink=[88,66,38];
 function inkAt(im,x,y){
   if(x<0||y<0||x>=im.width||y>=im.height)return 0;
   const i=(Math.round(y)*im.width+Math.round(x))*4;
   return Math.max(0,1-dist(im.data,i,ink)/78);
 }
 function sample(im,x,y,f){
   let a=[];
   for(let j=0;j<11;j++)for(let i=0;i<8;i++)a.push(inkAt(im,x+(i-3.5)*f,y+(j-5)*f));
   return a
 }

 const side=22;
 function describe(im,c,scale=.8,back=null){
   const {data,width:w,height:h}=im, result=[];
   const fw=c?c.d:Math.max(w,h)/scale;
   for(let j=0;j<side;j++)for(let i=0;i<side;i++){
     let u=(i+.5)/side-.5,v=(j+.5)/side-.5;
     if(u*u+v*v>.207 || (u>.16&&v>.185)|| (u<-.14&&v>.17)||(u<-.16&&v<-.24))continue;
     let x=Math.round((c?c.x:(w-1)/2)+u*fw),y=Math.round((c?c.y:(h-1)/2)+v*fw);
     const k=(y*w+x)*4;
     if(c) result.push(data[k],data[k+1],data[k+2]);
     else{
       let a=x<0||x>=w||y<0||y>=h?0:data[k+3]/255;
       for(let ch=0;ch<3;ch++)result.push(a?(data[k+ch]*a+back[ch]*(1-a)):back[ch]);
     }
   }
   return Uint8ClampedArray.from(result);
 }
 function match(im,c,refs){
   const v=describe(im,c);
   let best=Infinity,alt=Infinity,item;
   for(const r of refs){
     let cost=0;
     for(let j=0;j<v.length;j++)cost+=Math.min(110,Math.abs(v[j]-r.v[j]));
     cost/=v.length;
     if(cost<best){
       if(item?.name!==r.name)alt=best;
       best=cost;item=r;
     }else if(cost<alt&&r.name!==item.name)alt=cost;
   }
   return {name:item?.name,label:item?.label,best,margin:alt-best}
 }

 // Averaged ink densities of the game's numeric glyphs, 8 × 11.
 const digits=["7999400074279300500396003001770010005710100057101001571020027600400495009648730079964000","3796100078960000438601000386000003860100038600000385000103850000038500006798552055555410","5888741055236730111147400111375011136520134752003564100055300000740000008755542066555530","7889973011147610002361000236200003882000026896000000593000003950100238408644861048876200","0257630013378400333564003325740033056400400564005235860087889841111674100005630000036300","6988751067333100650000006611100088775300444586400001386000003760200058506536863058886300","0357964036743320364000008600000098665310863467406500266264001364762033625855686006687410","3666666644445498000001960000079000001940000099000001930000099000002920000098000003920000","5988750075026720710127406501271038545500675873007002671070012760710137409756960037765000","7789720052148710410058314100384182014851887689511222674000027620013684007887410044421000"].map(s=>Array.from(s,n=>+n/9));
 function count(im,c){
   const f=c.d/87;
   function digit(pos){
     let score=1,n=-1;
     for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
       const a=sample(im,c.x+(pos+dx)*f,c.y+(25+dy)*f,f);
       let ink=a.reduce((s,v)=>s+v,0);
       if(ink<10)continue;
       digits.forEach((v,k)=>{
         let t=0;
         for(let j=0;j<a.length;j++)t+=(v[j]-a[j])**2;
         let cost=t/a.length+.002*(dx*dx+dy*dy);
         if(cost<score){score=cost;n=k}
       })
     }
     return {score,n};
   }
   let best={score:.145,n:1,implicit:true};
   for(let size=1;size<=3;size++){
     const a=Array.from({length:size},(_,i)=>digit(29+(i-(size-1)/2)*10));
     if(a[0].n<1||a.some(d=>d.n<0))continue;
     let score=a.reduce((s,v)=>s+v.score,0)/size+.008*(size-1);
     if(score<best.score)best={score,n:Number(a.map(x=>x.n).join(""))}
   }
   return best;
 }

 // Coarse color samples of a mushroom cluster. No screenshot is retained.
 const cluster="y8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGycnEk46Cop+Vy8vGy8vGy8vGy8vGy8vGy8vGy8vGV085+9Wx+ta1+dSv4MCdxMO9y8vGy8vGy8vGy8vGy8vGgHtw+uXF+OC/99y79t278tey8NawysrFy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vG4M+r89q199/D8dWx4b2O1a6BxZtsgHtwy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGxJ1teEcrcD0l9t2+16ZxcEIpWko1y8vGy8vGy8vGy8vGy8vGy8vGy8vGn52RxJlx7LaG1a6KhoN2ysrFi4l7Tkgy8dWv3rN/eHRly8vGxcW/y8vGy8vGy8vGy8vGy8vGy8vGgX5v+dKq+9Su+Nm39M2m58afyMjCy8vGc21f89au4r2O5Mal+9i1+tGpdGNIy8vGy8vGy8vGy8vGy8vG/Nix+NKv99Cu992+7tOsx6BzysrFy8vGeXRm8c+l79Cs9t2+99/C9d2878SeXFRGy8vGy8vGy8vGy8vG8syn9Ni09+TK5cWYrH5VycnEy8vGy8vGUEg189iy0ayDomlD37SE6cyk4MOeemdNy8vGy8vGy8vGy8vG78yX6caYy6Jy4LmF0qZzaF1P4LqM7buJZ1I79t69376Q3rSG7sugi2dBaFQ6t7avy8vGy8vGy8vGy8vGy8vGy8vGXFRA472I27KA+dSw+cqb9b+J7b6UtYxquYRb9NWo5sGOXVE4y8vGy8vGy8vGy8vGy8vGy8vGy8vGyMjC4rmD4buR9cqj99S18cag5bWJrIxp8tWo9t281696urmyy8vGy8vGy8vG7c+o7s+q6Myjz6V5zJ5058Wd7c6gyJJj4b+P27J+mXBIu4phwIte06Fsx8fCc1Q76seVoHFEg149uYdXyMjDy8vGy8vGbmhbxsXAy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vGy8vG";
 function library(specimens,plants,catalog){
   let refs=[];
   for(const [id,[label,name]] of Object.entries(specimens))refs.push({id,label,name});
   for(const p of plants)p.art.forEach((id,i)=>refs.push({id,name:p.name,label:p.forms[i]}));
   for(const name of ["Молоко","Яйцо","Мясо","Побег бамбука","Яблоко","Слива","Манго","Авокадо","Плод кактуса",...plants.map(p=>p.name)])refs.push({name,id:catalog.pics[name],label:name});
   return refs;
 }
 function prepare(images,tag){
   const patterns=images.flatMap(r=>[.56,.66,.74,.8,.83,.88].map(scale=>({name:r.name,label:r.label,v:describe(r.im,null,scale,backgrounds[tag])})));
   patterns.push({name:"Гриб",label:"Гриб",v:Uint8Array.from(atob(cluster),s=>s.charCodeAt(0))});
   return patterns;
 }
 function analyze(im,c,refs){
   const result=match(im,c,refs), quantity=count(im,c);
   const score=result.best;
   const fish=/рыба/i.test(result.name);
   const accepted=score<17.5 || (fish&&score<21.5&&result.margin>4.5);
   const unsure=score>15 || result.margin<2 || (!quantity.implicit && quantity.score>.104) || c.d<65;
   return {name:accepted?result.name:"",label:accepted?result.label:"Не определено",n:quantity.n,q:c.q,unsure,score};
 }
return {slots,analyze,prepare,library}})();if(typeof module!=='undefined')module.exports=BagVision;
