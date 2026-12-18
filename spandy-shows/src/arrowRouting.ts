export type Point={x:number;y:number};
export type Box={left:number;right:number;top:number;bottom:number};
const center=(b:Box):Point=>({x:(b.left+b.right)/2,y:(b.top+b.bottom)/2});
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
function blocked(a:Point,b:Point,boxes:Box[]){
 return boxes.some(r=>{
  let lo=0,hi=1;
  for(const [p,d,min,max] of [[a.x,b.x-a.x,r.left,r.right],[a.y,b.y-a.y,r.top,r.bottom]]){
   if(Math.abs(d)<1e-8){if(p<=min||p>=max)return false;continue;}
   const t1=(min-p)/d,t2=(max-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));
  }
  return hi>lo+1e-7&&hi>0&&lo<1;
 });
}
const inflate=(b:Box,n:number):Box=>({left:b.left-n,right:b.right+n,top:b.top-n,bottom:b.bottom+n});
function rounded(points:Point[],obstacles:Box[]=[]){
 points=points.filter((p,i)=>i===0||distance(p,points[i-1])>1e-6);
 // Remove redundant waypoints before fitting a continuous curve. The same
 // tangent is used on both sides of every join, so no segment creates a kink.
 for(let i=1;i<points.length-1;){
  const a=points[i-1],b=points[i],c=points[i+1];
  if(Math.abs((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x))<.001&&(b.x-a.x)*(c.x-b.x)+(b.y-a.y)*(c.y-b.y)>=0)points.splice(i,1);else i++;
 }
 if(!points.length)return '';
 let lastPath='';
 for(const tension of [.55,.4,.25,.12,.04,.01]){
  const handles=points.map((p,i)=>{
   const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];
   const dl=distance(before,p),dr=distance(p,after);
   const incoming=dl?{x:(p.x-before.x)/dl,y:(p.y-before.y)/dl}:{x:0,y:0};
   const outgoing=dr?{x:(after.x-p.x)/dr,y:(after.y-p.y)/dr}:{x:0,y:0};
   const dx=incoming.x+outgoing.x,dy=incoming.y+outgoing.y,len=Math.hypot(dx,dy)||1;
   const reach=(i===0?dr:i===points.length-1?dl:Math.min(dl,dr))*tension;
   return {x:dx/len*reach,y:dy/len*reach};
  });
  let d=`M${points[0].x},${points[0].y}`,safe=true;
  for(let i=1;i<points.length;i++){
   const start=points[i-1],end=points[i],p={x:start.x+handles[i-1].x,y:start.y+handles[i-1].y},q={x:end.x-handles[i].x,y:end.y-handles[i].y};
   let last=start;
   for(let j=1;j<=48;j++){
    const t=j/48,u=1-t,n={x:u*u*u*start.x+3*u*u*t*p.x+3*u*t*t*q.x+t*t*t*end.x,y:u*u*u*start.y+3*u*u*t*p.y+3*u*t*t*q.y+t*t*t*end.y};
    if(blocked(last,n,obstacles))safe=false;last=n;
   }
   d+=` C${p.x},${p.y} ${q.x},${q.y} ${end.x},${end.y}`;
  }
  lastPath=d;if(safe)return d;
 }
 return lastPath;
}
/** Coordinates are in canvas space; labels and runtime values never enter this router. */
export function curvedArrow(anchor:Box,target:Box,sourceCard:Box,targetCard:Box,others:Box[],fan=0,self=false,arrival?:'left'|'right'|'top'|'bottom',laneIndex=0){
 const a=center(anchor),b=center(target),from=center(sourceCard),to=center(targetCard);
 const vertical=targetCard.left<sourceCard.right&&targetCard.right>sourceCard.left&&Math.abs(to.y-from.y)>Math.abs(to.x-from.x);
 const sign=vertical?(to.y>=from.y?1:-1):(to.x>=from.x?1:-1);
 const start=vertical?{x:a.x,y:sign>0?anchor.bottom:anchor.top}:{x:sign>0?anchor.right:anchor.left,y:a.y};
 const portVertical=arrival==='top'||arrival==='bottom';
 const end=arrival?(portVertical?{x:Math.max(target.left+3,Math.min(target.right-3,b.x+fan)),y:arrival==='top'?target.top:target.bottom}:{x:arrival==='left'?target.left:target.right,y:b.y}):vertical?{x:b.x+Math.max(-target.right+ b.x+2,Math.min(fan,target.right-b.x-2)),y:sign>0?target.top:target.bottom}:{x:sign>0?target.left:target.right,y:b.y+Math.max(-Math.max(0,(target.bottom-target.top)/2-3),Math.min(fan,Math.max(0,(target.bottom-target.top)/2-3)))};
 const exit=vertical?{x:start.x,y:(sign>0?sourceCard.bottom:sourceCard.top)+sign*8}:{x:(sign>0?sourceCard.right:sourceCard.left)+sign*8,y:start.y};
 const entry=arrival?(portVertical?{x:end.x,y:arrival==='top'?targetCard.top-8:targetCard.bottom+8}:{x:arrival==='left'?targetCard.left-8:targetCard.right+8,y:end.y}):vertical?{x:end.x,y:(sign>0?targetCard.top:targetCard.bottom)-sign*8}:{x:(sign>0?targetCard.left:targetCard.right)-sign*8,y:end.y};
 // Leave usable space in the normal 24px gap between cards.
 const boxes=others.map(r=>inflate(r,4));
 // Tall connections across a narrow gap must not curl back into source labels.
 const handleLimit=Math.max(1,Math.abs(vertical?end.y-start.y:end.x-start.x)/2);
 const tension=Math.min(handleLimit,Math.max(32,Math.min(180,distance(start,end)*.48)));
 const c1=vertical?{x:start.x,y:start.y+sign*tension}:{x:start.x+sign*tension,y:start.y};
 const arriveAt=(amount:number):Point=>portVertical?{x:end.x,y:end.y+(arrival==='top'?-1:1)*amount}:{x:end.x+(arrival==='left'?-1:1)*amount,y:end.y};
 const c2=arrival?arriveAt(tension):vertical?{x:end.x,y:end.y-sign*tension}:{x:end.x-sign*tension,y:end.y};
 const all=[...boxes,sourceCard,targetCard];
 const curve=(p:Point,q:Point)=>`M${start.x},${start.y} C${p.x},${p.y} ${q.x},${q.y} ${end.x},${end.y}`;
 const clearCurve=(p:Point,q:Point)=>{
  let last=start;
  for(let i=1;i<=48;i++){
   const t=i/48,u=1-t,next={x:u*u*u*start.x+3*u*u*t*p.x+3*u*t*t*q.x+t*t*t*end.x,y:u*u*u*start.y+3*u*u*t*p.y+3*u*t*t*q.y+t*t*t*end.y};
   if(blocked(last,next,arrival?[...boxes,targetCard]:boxes))return false;last=next;
  }
  return true;
 };
 if(!self){
  const spread=laneIndex?Math.ceil(laneIndex/2)*10*(laneIndex%2?1:-1):0;
  const f1=vertical?{x:c1.x+spread,y:c1.y}:{x:c1.x,y:c1.y+spread};
  const f2=vertical?{x:c2.x+spread,y:c2.y}:{x:c2.x,y:c2.y+spread};
  if(Math.abs(end.y-start.y)<12&&distance(start,end)>60){f1.y-=24;f2.y-=24;}
  if(Math.abs(end.x-start.x)<12&&distance(start,end)>60){f1.x+=24;f2.x+=24;}
  if(clearCurve(f1,f2))return curve(f1,f2);
  // Shortening the arrival handle often clears a nearby card without a detour.
  // Search local curves before considering a route around the diagram's edges.
  let best:{d:string;length:number}|undefined;
  for(const first of [.2,.5,1,1.5])for(const last of [.15,.35,.65,1,1.5]){
   const leave=Math.min(handleLimit,tension*first),arrive=Math.min(handleLimit,tension*last);
   const p=vertical?{x:start.x,y:start.y+sign*leave}:{x:start.x+sign*leave,y:start.y};
   const q=arrival?arriveAt(arrive):vertical?{x:end.x,y:end.y-sign*arrive}:{x:end.x-sign*arrive,y:end.y};
   if(clearCurve(p,q)){
    const length=distance(start,p)+distance(p,q)+distance(q,end);
    if(!best||length<best.length)best={d:curve(p,q),length};
   }
  }
  if(best)return best.d;
 }
 if(self){const x=sourceCard.right+36,y=sourceCard.top-30;return `M${start.x},${start.y} C${x},${start.y} ${x},${y} ${a.x},${y} S${target.left-24},${end.y} ${end.x},${end.y}`;}
 // A small visibility graph is only needed when the smooth direct route is obstructed.
 const obstacles=all.map(r=>inflate(r,2));
 // Try exterior lanes first: dense lists usually need one arch, not a graph search.
 const spacing=24+laneIndex*9;
 const top=Math.min(...all.map(r=>r.top))-spacing,bottom=Math.max(...all.map(r=>r.bottom))+spacing;
 const left=Math.min(...all.map(r=>r.left))-spacing,right=Math.max(...all.map(r=>r.right))+spacing;
 const lanes=[...new Set([top,bottom,...boxes.flatMap(b=>[b.top-10-laneIndex*4,b.bottom+10+laneIndex*4])])].map(y=>[exit,{x:exit.x,y},{x:entry.x,y},entry]).concat([left,right].map(x=>[exit,{x,y:exit.y},{x,y:entry.y},entry]));
 const safe=lanes.filter(route=>route.slice(1).every((p,i)=>!blocked(route[i],p,obstacles)));
 safe.sort((a,b)=>a.slice(1).reduce((n,p,i)=>n+distance(a[i],p),0)-b.slice(1).reduce((n,p,i)=>n+distance(b[i],p),0));
 if(safe.length&&all.length>32)return rounded([start,...safe[0],end],arrival?[...boxes,targetCard]:boxes);
 const nodes=[exit,entry,...all.flatMap(r=>{const q=inflate(r,16);return [{x:q.left,y:q.top},{x:q.right,y:q.top},{x:q.left,y:q.bottom},{x:q.right,y:q.bottom}];})];
 const costs=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Set<number>();costs[0]=0;
 while(done.size<nodes.length){
  let n=-1;for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(n<0||costs[i]<costs[n]))n=i;
  if(n<0||!Number.isFinite(costs[n])||n===1)break;done.add(n);
  for(let i=0;i<nodes.length;i++)if(!done.has(i)&&!blocked(nodes[n],nodes[i],obstacles)){
   const cost=costs[n]+distance(nodes[n],nodes[i]);if(cost<costs[i]){costs[i]=cost;prev[i]=n;}
  }
 }
 if(prev[1]<0)return safe.length?rounded([start,...safe[0],end],arrival?[...boxes,targetCard]:boxes):curve(c1,c2);
 const route=[entry];for(let n=prev[1];n>=0;n=prev[n])route.unshift(nodes[n]);
 return rounded([start,...route,end],arrival?[...boxes,targetCard]:boxes);
}

// A comparison is an operation card. Both operands enter its top edge.
export function comparisonArrow(anchor:Box,port:Box,sourceCard:Box,targetCard:Box,others:Box[],cell=false){
 const end={x:(port.left+port.right)/2,y:port.top};
 const bottom=targetCard.top>=sourceCard.bottom;
 if(cell&&bottom&&anchor.bottom>=sourceCard.bottom-64){
  const start={x:(anchor.left+anchor.right)/2,y:anchor.bottom};
  const drop=Math.max(24,(end.y-start.y)*.6);
  const bend=Math.abs(end.x-start.x)<16?20:0;
  const c1={x:start.x+bend,y:start.y+drop},c2={x:end.x-bend,y:end.y-Math.max(24,(end.y-start.y)*.45)};
  let clear=true,last=start;
  for(let i=1;i<=48;i++){
   const t=i/48,u=1-t,p={x:u*u*u*start.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*end.x,y:u*u*u*start.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*end.y};
   if(blocked(last,p,[...others,targetCard]))clear=false;last=p;
  }
  if(clear)return `M${start.x},${start.y} C${c1.x},${c1.y} ${c2.x},${c2.y} ${end.x},${end.y}`;
 }
 return curvedArrow(anchor,port,sourceCard,targetCard,others,0,false,'top');
}
