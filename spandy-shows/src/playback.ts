/** Recording a prefix never moves the learner's playback cursor. */
export function retainedStep(selected:number, length:number, requested:number|null=null){
 return Math.max(0,Math.min(requested??selected,Math.max(0,length-1)));
}
export function playbackOutput(mode:'run'|'visualize', preparing:boolean, atInput:boolean, recorded:string, live:string){
 return (mode==='run'&&preparing)||atInput?live:recorded;
}

import type {Step} from './types.ts';
/** Index recorded value/output changes once, ignoring mere source-line movement. */
export function changeSteps(steps:Step[]){
 const result:number[]=[];let previous='';
 for(let i=0;i<steps.length;i++){
  const s=steps[i];
  const state=JSON.stringify([s.globals,s.frames.map(f=>[f.id,f.locals]),s.objects,s.stdout,s.stderr,s.files,s.exception,s.returnValue]);
  if(i>0&&(state!==previous||['completed','terminated','exception'].includes(s.event)))result.push(i);
  previous=state;
 }
 return result;
}
export function nextChangeStep(changes:number[],selected:number){
 let low=0,high=changes.length;
 while(low<high){const mid=(low+high)>>>1;if(changes[mid]<=selected)low=mid+1;else high=mid;}
 return changes[low]??null;
}
export function lineStep(steps:Step[],line:number,selected:number){
 if(!Number.isSafeInteger(line)||line<1)return null;
 const matches=(s:Step)=>s.location?.line===line;
 const next=steps.findIndex((s,i)=>i>selected&&matches(s));
 if(next>=0)return next;
 const first=steps.findIndex(matches);return first>=0?first:null;
}

/** Recorded navigation only: never re-executes the program. */
export function depthStep(steps:Step[],selected:number,out:boolean){
 const current=steps[selected];if(!current)return selected;
 const depth=current.frames.length;
 for(let i=selected+1;i<steps.length;i++){
  const next=steps[i];if(next.thread!==current.thread&&!['completed','terminated'].includes(next.event))continue;
  if(out?next.frames.length<depth:next.frames.length<=depth)return i;
 }
 return Math.max(0,steps.length-1);
}
export function timelineEvents(steps:Step[]){
 const events:{index:number;kind:string}[]=[];
 for(let i=0;i<steps.length;i++){const s=steps[i],p=steps[i-1];
  const kind=s.exception||s.event==='terminated'?'error':s.stdout!==(p?.stdout||'')?'output':JSON.stringify(s.files||[])!==JSON.stringify(p?.files||[])?'file':null;
  if(kind)events.push({index:i,kind});
 }
 // Bound DOM work for verbose traces; exact states remain available in playback.
 const stride=Math.max(1,Math.ceil(events.length/300));return events.filter((_,i)=>i%stride===0);
}
