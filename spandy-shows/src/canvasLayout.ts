export type CardBox={x:number;y:number;width:number;height:number};
export type CanvasCard={id:string;width:number;height:number;frame:boolean};
const gap=40,pad=18,top=50;
const overlaps=(a:CardBox,b:CardBox)=>a.x<b.x+b.width+gap&&a.x+a.width+gap>b.x&&a.y<b.y+b.height+gap&&a.y+a.height+gap>b.y;
/** Retain slots across replay; allocate new slots in reading order, never below unrelated columns. */
export function canvasLayout(cards:CanvasCard[],width:number,frameWidth:number,previous:Map<string,CardBox>,pinned:Map<string,{x:number;y:number}>,reflow=false,placingComparison=false){
 if(!placingComparison&&cards.some(c=>c.id==='compare')){
  const base=canvasLayout(cards.filter(c=>c.id!=='compare'),width,frameWidth,previous,pinned,reflow);
  return canvasLayout(cards,width,frameWidth,base,pinned,false,true);
 }
 const result=new Map(previous),occupied:CardBox[]=[];
 // User placements take priority during responsive reflow.
 for(const c of cards){const old=previous.get(c.id),offset=pinned.get(c.id);if(old&&offset)occupied.push({...old,x:old.x+offset.x,y:old.y+offset.y,width:c.width,height:c.height});}
 const waiting:CanvasCard[]=[];
 for(const c of cards){
  const old=previous.get(c.id);
  if(old&&pinned.has(c.id)){result.set(c.id,{...old,width:c.width,height:c.height});continue;}
  const box=old&&{...old,width:c.width,height:c.height};
  if(box&&!reflow&&!occupied.some(b=>overlaps(box,b))){result.set(c.id,box);occupied.push(box);}
  else waiting.push(c);
 }
 for(const c of waiting){
  const stacked=width<560,left=c.frame||stacked?pad:pad+frameWidth+gap,right=c.frame?pad+frameWidth:Math.max(width-pad,left+c.width);
  const start=stacked&&!c.frame?Math.max(top,...cards.filter(c=>c.frame).map(c=>{const b=result.get(c.id);return b?b.y+b.height+56:top;})):top;
  const xs=[left,...occupied.map(b=>b.x+b.width+gap)].filter(x=>x>=left&&x+c.width<=right+1).sort((a,b)=>a-b);
  const ys=[start,...occupied.map(b=>b.y+b.height+(c.id==='compare'?86:gap))].filter(y=>y>=start).sort((a,b)=>a-b);
  let chosen:CardBox|undefined;
  for(const y of ys){for(const x of xs){const box={x,y,width:c.width,height:c.height};if(!occupied.some(b=>overlaps(box,b))){chosen=box;break;}}if(chosen)break;}
  const box=chosen||{x:left,y:Math.max(top,...occupied.filter(b=>b.x>=left&&b.x<right).map(b=>b.y+b.height+gap)),width:c.width,height:c.height};
  result.set(c.id,box);occupied.push(box);
 }
 return result;
}
