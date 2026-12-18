import {createPortal} from 'react-dom';
import { memo,useLayoutEffect,useMemo,useRef,useState } from 'react';
import { ArrowUpRight, Braces, ChevronRight, Layers3 } from 'lucide-react';
import type {Value, Step, MemoryObject} from './types';
import {display,changed} from './types';
import {memoryLayout,memoryTarget,referenceLabel} from './memoryLayout';
import type {MemoryLayout} from './memoryLayout';
import type {MemoryAccess} from './memoryAccess';
import {curvedArrow,comparisonArrow} from './arrowRouting';
import {canvasLayout} from './canvasLayout';
import type {CardBox} from './canvasLayout';
import {liveComparison} from './comparison';
import ComparisonCard from './ComparisonCard';

function targetElement(diagram: Element|null, key: string){
 return diagram?.querySelector<HTMLElement>(`[data-memory-target="${CSS.escape(key)}"]`);
}
function focusTarget(target?:HTMLElement){
 target?.scrollIntoView({block:'nearest',inline:'nearest'});
 target?.focus({preventScroll:true});
}

function ValueView({value,names}:{value:Value;names:Record<string,string>}){
 if(value.kind==='reference'){
  const key=memoryTarget(value.ref||'',value.path),label=referenceLabel(value,names);
  return <button type="button" className="reference-value" data-ref={value.ref} data-target={key} title={value.note||`Reference to ${label}`} aria-label={`Follow reference to ${label}`} onClick={event=>{
   const diagram=event.currentTarget.closest('.diagram');
   focusTarget(targetElement(diagram,key)||undefined);
  }}><span>{label}</span><ArrowUpRight size={13}/><i/></button>;
 }
 const pointerState=value.note?.includes('freed allocation')?'Freed':value.note?.includes('one past an observed allocation')?'One past end':null;
 return <span className={`primitive-value kind-${value.kind}`} title={value.note||value.type}>{display(value)}{pointerState&&<small className="pointer-state">{pointerState}</small>}{value.truncated&&<small>truncated</small>}</span>;
}
const Variables=memo(function Variables({variables,previous,names,owner}:{variables:Record<string,Value>;previous?:Record<string,Value>;names:Record<string,string>;owner?:string}){
 const [menu,setMenu]=useState<{name:string;x:number;y:number}|null>(null);
 return <div className="variables">{menu&&createPortal(<div role="menu" className="variable-menu" style={{position:'fixed',left:menu.x,top:menu.y,zIndex:1000}} onMouseLeave={()=>setMenu(null)}>{([-1,1] as const).map(direction=><button role="menuitem" key={direction} onClick={()=>{window.dispatchEvent(new CustomEvent('spandy-variable-jump',{detail:{owner,name:menu.name,direction}}));setMenu(null);}}>{direction<0?'Previous change':'Next change'}</button>)}</div>,document.body)}{Object.entries(variables).length?Object.entries(variables).map(([name,value])=>{
  const updated=!!previous&&changed(value,previous[name]);
  return <div className={`variable-row ${updated?'updated':''}`} key={name} onContextMenu={event=>{if(owner){event.preventDefault();setMenu({name,x:Math.min(event.clientX,window.innerWidth-180),y:Math.min(event.clientY,window.innerHeight-90)});}}} data-memory-target={owner?memoryTarget(owner,[name]):undefined} tabIndex={owner?-1:undefined}><div className="var-label"><code>{name}</code><small>{value.type}</small></div><div className="var-value"><ValueView value={value} names={names}/>{updated&&<span className="change-mark" title="Changed since the previous snapshot" aria-label="Changed">↗</span>}</div></div>;
 }):<p className="empty-variables">No variables here yet.</p>}</div>;
});
function ArrayCells({object,previous,layout,label}:{object:MemoryObject;previous?:MemoryObject;layout:MemoryLayout;label:string}){
 return <div className={`array-cells${object.type.includes('*')&&object.items.every(v=>v.kind==='reference'||v.kind==='null')?' pointer-array':''}`} role="group" aria-label={`${label} indexed values`}>{object.items.map((value,index)=><div role="group" key={index} tabIndex={-1} className={previous&&changed(value,previous.items[index])?'changed-cell':''} data-memory-target={memoryTarget(object.id,[index])} aria-label={`${label}[${index}]: ${value.kind==='reference'?referenceLabel(value,layout.names):display(value)}`}><small aria-hidden="true">{index}</small><ValueView value={value} names={layout.names}/></div>)}</div>;
}
function ArrayContents({object,previous,layout,label}:{object:MemoryObject;previous?:Step;layout:MemoryLayout;label:string}){
 const rows=layout.children[object.id];
 if(!rows)return <ArrayCells object={object} previous={previous?.objects[object.id]} layout={layout} label={label}/>;
 const matrix=rows.every(row=>!layout.children[row.id]);
 return <div className={matrix?'array-matrix':'array-slices'} role="group" aria-label={`${label} ${matrix?'rows':'slices'}`}>{rows.map((row,index)=><div className={matrix?'array-matrix-row':'array-slice'} key={row.id} data-object={row.id} data-memory-target={memoryTarget(row.id)} tabIndex={-1}>
  <div className="array-row-label"><code>{matrix?`[${index}]`:`${label}[${index}]`}</code>{!matrix&&<small>{layout.shape(row).join(' × ')}</small>}</div>
  <ArrayContents object={row} previous={previous} layout={layout} label={`${label}[${index}]`}/>
  {row.truncated&&<div className="array-truncated">Showing {row.items.length} of {row.length??row.items.length} items</div>}
 </div>)}</div>;
}
const ObjectCard=memo(function ObjectCard({object,previous,layout}:{object:MemoryObject;previous?:Step;layout:MemoryLayout}){
 const prior=previous?.objects[object.id],name=layout.names[object.id]||object.id;
 const subtreeChanged=(value:MemoryObject):boolean=>!!previous&&(changed(value,previous.objects[value.id])||(layout.children[value.id]||[]).some(subtreeChanged));
 const updated=!!prior&&subtreeChanged(object),shape=object.kind==='sequence'?layout.shape(object):[];
 const compact=object.kind==='memory'&&!object.items.length&&!object.entries.length&&Object.keys(object.fields).length===1&&'value' in object.fields;
 return <article className={`object-card ${compact?'compact-object ':''}${updated?'updated-object':''}`} data-card-id={`obj:${object.id}`} data-allocation={object.allocation||undefined} data-object={object.id} data-memory-target={memoryTarget(object.id)} tabIndex={-1}>
 <header><div><span className="object-type">{name}</span><code>{object.type}</code></div><span>{object.allocation==='allocated'&&<b className="heap-label">Heap</b>}{shape.length>1?shape.join(' × '):object.length!=null?`${object.length} item${object.length===1?'':'s'}`:object.allocation&&object.allocation!=='unknown'&&object.allocation!=='allocated'?object.allocation:''}{updated&&<b className="updated-label">updated</b>}</span></header>
 {object.items.length>0?<div className="array-scroll"><ArrayContents object={object} previous={previous} layout={layout} label={name}/></div>:object.kind==='sequence'||object.kind==='set'?<div className="empty-object">empty {object.type}</div>:null}
 {object.entries.map(([k,v],i)=><div className="mapping-row" key={i}><ValueView value={k} names={layout.names}/><ChevronRight size={12}/><ValueView value={v} names={layout.names}/></div>)}
 {Object.keys(object.fields).length>0&&<Variables variables={object.fields} previous={prior?.fields} names={layout.names} owner={object.id}/>}
 {object.truncated&&<div className="array-truncated">View limited · showing {object.items.length||Object.keys(object.fields).length}{object.length!=null?` of ${object.length}`:''} items</div>}
 {(object.address||object.note)&&<details className="object-details"><summary>Details</summary><p>Memory ID: <code>{object.id}</code>{object.address&&<> · Address: <code>{object.address}</code></>}{object.allocation&&<> · {object.allocation}</>}</p>{object.note&&<p>{object.note}</p>}</details>}
 </article>;
});
export default function Diagram({source='',mode='classic',step,previous,objectOrder,showObjects=false,accesses=[],focus,labelsFrom,execution,onDragStart}:{source?:string;execution?:{sourceHash?:string};onDragStart?:()=>void;mode?:'classic'|'canvas';step?:Step;previous?:Step;objectOrder:string[];showObjects?:boolean;accesses?:MemoryAccess[];focus?:{key:string};labelsFrom?:Step}){
 const comparison=useMemo(()=>liveComparison(step,source),[step,source]);
 const offsets=useRef(new Map<string,{x:number;y:number}>()),[moved,setMoved]=useState(false);
 const refresh=useRef<(live?:boolean)=>void>(()=>{}),motion=useRef(0);
 const cardDrag=useRef<{x:number;y:number;nodes:{node:HTMLElement;id:string;x:number;y:number;pinned:boolean}[]}|null>(null);
 const illuminate=(id:string|null)=>{
  canvas.current?.querySelectorAll<SVGPathElement>('path[data-arrow-id]').forEach(p=>{
   const connected=cardDrag.current?cardDrag.current.nodes.some(n=>p.dataset.sourceCard===n.id||p.dataset.targetCard===n.id):id&&(p.dataset.sourceCard===id||p.dataset.targetCard===id);
   p.style.opacity=cardDrag.current||id?(connected?(cardDrag.current?'.9':'.8'):'.12'):'';
  });
 };
 const autoCamera=useRef(true);
 const positions=useRef(new Map<string,CardBox>()),boardWidth=useRef(0);
 const applyOffsets=()=>canvas.current?.querySelectorAll<HTMLElement>('[data-card-id]').forEach(node=>{
  const value=offsets.current.get(node.dataset.cardId!),position=positions.current.get(node.dataset.cardId!);
  node.style.left=mode==='canvas'&&position?`${position.x}px`:'';node.style.top=mode==='canvas'&&position?`${position.y}px`:'';
  node.style.transform=mode==='canvas'&&value?`translate3d(${value.x}px,${value.y}px,0)`:'';
 });
 useLayoutEffect(()=>{offsets.current.clear();positions.current.clear();boardWidth.current=0;autoCamera.current=true;setMoved(false);cardDrag.current=null;},[execution?.sourceHash]);
 useLayoutEffect(()=>()=>cancelAnimationFrame(motion.current),[]);
 const finishDrag=(cancel=false)=>{
  const d=cardDrag.current;if(!d)return;
  cancelAnimationFrame(motion.current);motion.current=0;
  for(const n of d.nodes){
   const p=cancel?n:offsets.current.get(n.id)||n;
   const value=cancel?{x:p.x,y:p.y}:{x:Math.round(p.x/18)*18,y:Math.round(p.y/18)*18};
   if(cancel?n.pinned:value.x!==0||value.y!==0)offsets.current.set(n.id,value);else offsets.current.delete(n.id);
   n.node.classList.remove('card-dragging');
  }
  cardDrag.current=null;applyOffsets();setMoved(offsets.current.size>0);illuminate(null);arrange.current();refresh.current();
 };
 const [zoom,setZoom]=useState(1),camera=useRef({zoom:1,mode});camera.current={zoom,mode};
 const pan=useRef({x:0,y:0}),panFrame=useRef(0);
 const horizontal=useRef<HTMLDivElement>(null);
 const boardBounds=useRef({left:0,top:0,right:0,bottom:0});
 const movePan=(value:{x:number;y:number})=>{const b=boardBounds.current,v=viewport.current,z=camera.current.zoom;
 if(v)value={x:Math.max(Math.min(18-b.left*z,v.clientWidth-18-b.right*z),Math.min(18-b.left*z,value.x)),y:Math.max(Math.min(18-b.top*z,v.clientHeight-18-b.bottom*z),Math.min(18-b.top*z,value.y))};
 pan.current=value;const rail=horizontal.current;if(rail&&v){const maxX=18-b.left*z,minX=Math.min(maxX,v.clientWidth-18-b.right*z),overflow=maxX-minX;rail.style.display=overflow>1?'block':'none';(rail.firstElementChild as HTMLElement).style.width=`${rail.clientWidth+overflow}px`;if(Math.abs(rail.scrollLeft-(maxX-value.x))>1)rail.scrollLeft=maxX-value.x;}if(panFrame.current)return;panFrame.current=requestAnimationFrame(()=>{panFrame.current=0;if(canvas.current&&camera.current.mode==='canvas')canvas.current.style.transform=`translate(${pan.current.x}px,${pan.current.y}px) scale(${camera.current.zoom})`;});};
 useLayoutEffect(()=>()=>cancelAnimationFrame(panFrame.current),[]);
 const viewport=useRef<HTMLDivElement>(null),drag=useRef<{x:number;y:number;px:number;py:number}|null>(null);
 const boundedZoom=(value:number)=>Math.max(.2,Math.min(2,Math.round(value*100)/100));
 useLayoutEffect(()=>{const el=viewport.current;if(!el)return;const wheel=(e:WheelEvent)=>{if(mode==='canvas'&&(e.ctrlKey||e.metaKey)){e.preventDefault();autoCamera.current=false;setZoom(z=>boundedZoom(z+(e.deltaY<0?.1:-.1)));}else if(mode==='canvas'&&!(e.target as HTMLElement).closest('pre,textarea')){
 e.preventDefault();autoCamera.current=false;
 const unit=e.deltaMode===1?16:e.deltaMode===2?el.clientHeight:1;
 const dx=(e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX)*unit,dy=(e.shiftKey&&!e.deltaX?0:e.deltaY)*unit;
 const before={...pan.current};movePan({x:before.x-dx,y:before.y-dy});
 // Once the diagram reaches its edge, continue scrolling output and canvas together.
 const remainingY=dy-(before.y-pan.current.y);
 if(Math.abs(remainingY)>.1){const outer=el.closest<HTMLElement>('.visual-content');if(outer&&outer.scrollHeight>outer.clientHeight)outer.scrollTop+=remainingY;else window.scrollBy(0,remainingY);}
}};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[mode,step]);
 const hasGlobals=Object.keys(step?.globals||{}).length>0;
 const objectsVisible=showObjects&&Object.keys(step?.objects||{}).length>0;

 const arrange=useRef<()=>void>(()=>{});
 useLayoutEffect(()=>{
  const el=canvas.current,view=viewport.current;if(!el||!view)return;
  let raf=0;
  const layoutCards=()=>{
   const cards=[...el.querySelectorAll<HTMLElement>('[data-card-id]')];
   for(const node of cards){const header=node.querySelector<HTMLElement>(':scope>header');if(header){if(mode==='canvas'){header.tabIndex=0;header.title='Drag to move; Shift-drag moves connected cards. Arrow keys move this card.';}else{header.removeAttribute('tabindex');header.removeAttribute('title');}}}
   if(mode!=='canvas'){cards.forEach(n=>n.style.width='');el.style.height='';el.style.removeProperty('--frame-width');applyOffsets();return;}
   const width=Math.max(view.clientWidth,view.clientWidth/((objectsVisible&&Object.keys(step?.objects||{}).length>=4)? .75:.75)),stacked=width<560,frameWidth=stacked?Math.max(180,width-36):Math.max(220,Math.min(300,Math.round(width*.28))),available=stacked?Math.max(180,width-36):Math.max(180,width-frameWidth-78);
   el.style.setProperty('--frame-width',`${frameWidth}px`);
   for(const node of cards)node.style.width=`${node.matches('.frame-card')?frameWidth:node.matches('.comparison-card')?Math.min(260,available):node.matches('.compact-object')?Math.min(160,available):Math.min(node.querySelector('.array-cells')?520:300,available)}px`;
   const specs=cards.map(node=>({id:node.dataset.cardId!,width:node.offsetWidth,height:node.offsetHeight,frame:node.matches('.frame-card')}));
   positions.current=canvasLayout(specs.sort((a,b)=>Number(a.id==='compare')-Number(b.id==='compare')),width,frameWidth,positions.current,offsets.current,boardWidth.current!==width);boardWidth.current=width;
   applyOffsets();
   el.style.setProperty('--objects-left',`${stacked?18:frameWidth+58}px`);
   const objectTops=specs.filter(c=>!c.frame).map(c=>positions.current.get(c.id)!.y);
   el.style.setProperty('--objects-top',`${stacked&&objectTops.length?Math.max(18,Math.min(...objectTops)-32):18}px`);
   el.style.height=`${Math.max(view.clientHeight,...specs.map(c=>{const b=positions.current.get(c.id)!,o=offsets.current.get(c.id);return b.y+(o?.y||0)+c.height+24;}))}px`;
   if(specs.length){
    const boxes=specs.map(c=>{const b=positions.current.get(c.id)!,o=offsets.current.get(c.id);return {...b,x:b.x+(o?.x||0),y:b.y+(o?.y||0)};});
    boardBounds.current={left:Math.min(0,...boxes.map(b=>b.x))-18,top:Math.min(0,...boxes.map(b=>b.y))-18,right:Math.max(...boxes.map(b=>b.x+b.width))+24,bottom:Math.max(...boxes.map(b=>b.y+b.height))+24};
   }
   if(autoCamera.current&&specs.length){
    const boxes=specs.map(c=>({...positions.current.get(c.id)!,width:c.width,height:c.height}));
    const right=Math.max(...boxes.map(b=>b.x+b.width)),bottom=Math.max(...boxes.map(b=>b.y+b.height));
    const fit=Math.max(.75,boundedZoom(Math.min(1,(view.clientWidth-24)/right,(view.clientHeight-24)/bottom)));
    setZoom(fit);view.scrollTop=0;movePan({x:18,y:18});
   }
   movePan({...pan.current});refresh.current();
  };
  arrange.current=layoutCards;layoutCards();
  const observer=new ResizeObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(layoutCards);});observer.observe(view);el.querySelectorAll('[data-card-id]').forEach(node=>observer.observe(node));
  return()=>{cancelAnimationFrame(raf);observer.disconnect();};
 },[step,mode,execution,objectsVisible,comparison]);
 useLayoutEffect(()=>{movePan({...pan.current});refresh.current();},[zoom]);
 const hasVariables=hasGlobals||!!step?.frames.length;
 const layout=useMemo(()=>{
  const current=memoryLayout(step);
  // Keep the last observed labels when a return snapshot removes its frame.
  current.names={...memoryLayout(labelsFrom||previous).names,...current.names};
  return current;
 },[step,previous,labelsFrom]);
 const externalObjects=objectsVisible&&objectOrder.some(id=>step?.objects[id]&&!layout.embedded.has(id));
 type Arrow={d:string;id:string;access?:boolean;written?:boolean;solid?:boolean;highlight?:string;target:string;sourceCardId?:string;targetCardId?:string};
 const canvas=useRef<HTMLDivElement>(null),[paths,setPaths]=useState<Arrow[]>([]);
 const [activeTarget,setActiveTarget]=useState<string|null>(null);
 useLayoutEffect(()=>{
  if(!activeTarget)return;
  const node=targetElement(canvas.current,activeTarget);if(!node)return;
  node.dataset.compareHover='true';
  return()=>{delete node.dataset.compareHover;};
 },[activeTarget,step]);
 useLayoutEffect(()=>{
  const root=canvas.current;if(!root)return;
  const marked=accesses.flatMap(access=>{
   const target=targetElement(root,access.key);
   if(!target)return [];
   if(target.dataset.memoryAccess!=='written')target.dataset.memoryAccess=access.kind;
   return [target];
  });
  const primary=accesses.find(access=>access.anchor);
  const target=primary&&targetElement(root,primary.key);
  const scroller=target?.closest<HTMLElement>('.array-scroll');
  if(scroller&&target){
   const view=scroller.getBoundingClientRect(),cell=target.getBoundingClientRect();
   if(cell.left<view.left)scroller.scrollLeft+=cell.left-view.left;
   else if(cell.right>view.right)scroller.scrollLeft+=cell.right-view.right;
  }
  return()=>{marked.forEach(target=>delete target.dataset.memoryAccess);};
 },[step,objectsVisible,accesses,mode]);
 useLayoutEffect(()=>{
  const root=canvas.current;if(!root||!comparison)return;
  const marked=new Set<HTMLElement>();
  for(const item of comparison.items)for(const operand of [item.left,item.right]){
   for(const key of [operand.key,...operand.indices]){
    const node=key&&targetElement(root,key);if(node){node.dataset.compared='true';marked.add(node);}
   }
  }
  return()=>marked.forEach(node=>{delete node.dataset.compared;});
 },[comparison,mode,objectsVisible]);
 useLayoutEffect(()=>{
  if(focus&&objectsVisible)focusTarget(targetElement(canvas.current,focus.key)||undefined);
 },[focus,objectsVisible]);
 useLayoutEffect(()=>{
  const el=canvas.current;if(!el)return;
  let raf=0;
  const calculate=(live=false)=>{
   // Each compound row owns its ports. offsetTop is relative to the positioned
   // card and stays correct during pan, zoom, resizing and header dragging.
   el.querySelectorAll<HTMLElement>('[data-compare-port-side]').forEach(port=>{
    const value=port.parentElement!;
    port.style.top=port.dataset.comparePortSide==='top'?'':(value.offsetTop+value.offsetHeight/2-1)+'px';
   });
   const raw=el.getBoundingClientRect();
   const rect=(node:Element)=>{const r=node.getBoundingClientRect();return {left:(r.left-raw.left)/(mode==='canvas'?zoom:1),right:(r.right-raw.left)/(mode==='canvas'?zoom:1),top:(r.top-raw.top)/(mode==='canvas'?zoom:1),bottom:(r.bottom-raw.top)/(mode==='canvas'?zoom:1),width:r.width/(mode==='canvas'?zoom:1),height:r.height/(mode==='canvas'?zoom:1)};};
   const targets=new Map([...el.querySelectorAll<HTMLElement>('[data-memory-target]')].map(node=>[node.dataset.memoryTarget!,node]));
   const boxes=new Map<Element,ReturnType<typeof rect>>();
   const measured=(node:Element)=>{let box=boxes.get(node);if(!box){box=rect(node);boxes.set(node,box);}return box;};
   const objectCards=[...el.querySelectorAll<HTMLElement>('.objects-column .object-card')];
   const bounds={left:0,top:0};
   const next:Arrow[]=[];
   const cards=[...el.querySelectorAll<HTMLElement>('[data-card-id]')];
   const arrivals=new Map<string,number>();
   const corridors=new Map<string,number>();
   const connect=(anchor:HTMLElement,key:string,id:string,access=false,written=false,comparisonIndex=false)=>{
    const target=targets.get(key);if(!target)return;
    // An indexed cell includes its label above the value. Land on the value's
    // border so the arrow identifies the storage block, not the index label.
    const destination=target.matches('.array-cells > div')?target.querySelector<HTMLElement>(':scope > .primitive-value, :scope > .reference-value')||target:target;
    const a=measured(anchor.matches('.array-cells > div')?anchor.querySelector(':scope > .primitive-value, :scope > .reference-value')||anchor:anchor),b=measured(destination);
    const scroller=target.closest('.array-scroll')?measured(target.closest('.array-scroll')!):null;
    if(scroller&&(b.right<=scroller.left||b.left>=scroller.right||b.bottom<=scroller.top||b.top>=scroller.bottom))return;
    {
     const source=anchor.closest<HTMLElement>('[data-card-id]'),to=target.closest<HTMLElement>('[data-card-id]');
     if(source&&to){
      const arrival=arrivals.get(key)||0;arrivals.set(key,arrival+1);
      const fan=arrival===0?0:Math.ceil(arrival/2)*8*(arrival%2?1:-1);
      const sourceBox=measured(source),targetBox=measured(to);
      const corridor=source.dataset.cardId+':'+to.dataset.cardId;
      const laneIndex=corridors.get(corridor)||0;corridors.set(corridor,laneIndex+1);
      const blockers=cards.filter(c=>c!==source&&c!==to).map(measured);
      const comparing=key.startsWith('compare:');
      const indexCell=target.matches('.array-cells > div');
      const cellBlockers=indexCell?[...to.querySelectorAll('.array-cells > div > .primitive-value, :scope > header')].filter(n=>n!==destination).map(measured):[];
      const sourceCell=anchor.matches('.array-cells > div');
      const sourceCells=sourceCell?[...source.querySelectorAll('.array-cells > div > .primitive-value, :scope > header')].filter(n=>!anchor.contains(n)).map(measured):[];
      const d=comparing?comparisonArrow(a,b,sourceCell?a:sourceBox,targetBox,[...blockers,...sourceCells],sourceCell):
       curvedArrow(a,b,sourceBox,indexCell?b:targetBox,[...blockers,...cellBlockers,
        ...[...source.querySelectorAll<HTMLElement>('.reference-value,.var-label,.primitive-value')].filter(p=>p!==anchor&&!anchor.contains(p)&&p!==destination).map(measured)
       ],fan,source===to,indexCell?'top':undefined,laneIndex);
      next.push({id,access,written,target:key,sourceCardId:source.dataset.cardId,targetCardId:to.dataset.cardId,d});
     }
     return;
    }


   };
   el.querySelectorAll<HTMLElement>('[data-ref]').forEach((anchor,i)=>connect(anchor,anchor.dataset.target||'',`ref-${i}`));
   const linked=new Set<string>();
   for(const access of accesses){
    if(comparison?.items.some(item=>[item.left,item.right].some(operand=>operand.key===access.key&&operand.indices.includes(access.anchor||''))))continue;
    if(!access.anchor||access.kind==='read'&&accesses.some(other=>other.kind==='written'&&other.key===access.key&&other.anchor===access.anchor))continue;
    const id=`${access.kind}:${access.anchor}:${access.key}`;
    if(linked.has(id))continue;
    linked.add(id);
    const anchor=targets.get(access.anchor)?.querySelector<HTMLElement>('.var-value');
    if(anchor)connect(anchor,access.key,id,true,access.kind==='written');
   }
   if(comparison){
    for(const [index,item] of comparison.items.entries())for(const [side,operand] of [['left',item.left],['right',item.right]] as const){
     const source=operand.key&&targets.get(operand.key);
     if(source){
      const scroller=source.closest('.array-scroll');
      const r=measured(source),clip=scroller&&measured(scroller);
      if(!clip||r.right>clip.left&&r.left<clip.right&&r.bottom>clip.top&&r.top<clip.bottom){
       const start=source.matches('.variable-row')?source.querySelector<HTMLElement>('.var-value')||source:source;
       connect(start,'compare:'+index+':'+side,'compare:'+index+':'+side,true);
       const route=next.at(-1);if(route?.id==='compare:'+index+':'+side)route.highlight=operand.key!;
      }
      for(const key of operand.indices){
       const anchor=targets.get(key)?.querySelector<HTMLElement>('.var-value');
       if(anchor){const id='index:'+key+':'+operand.key;if(linked.has(id))continue;linked.add(id);connect(anchor,operand.key!,id,true,false,true);const route=next.at(-1);if(route?.id===id)route.solid=true;}
      }
     }
    }
   }
   if(live){const byId=new Map(next.map(p=>[p.id,p]));el.querySelectorAll<SVGPathElement>('path[data-arrow-id]').forEach(p=>{const route=byId.get(p.dataset.arrowId!);if(route)p.setAttribute('d',route.d);});}
   else setPaths(old=>old.length===next.length&&old.every((p,i)=>Object.keys(p).every(k=>p[k as keyof Arrow]===next[i][k as keyof Arrow])&&Object.keys(p).length===Object.keys(next[i]).length)?old:next);
  };
  const measure=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>calculate());};
  refresh.current=live=>live?calculate(true):measure();
  measure();const observer=new ResizeObserver(measure);observer.observe(el);el.querySelectorAll('[data-card-id]').forEach(x=>observer.observe(x));el.addEventListener('scroll',measure,true);
  return ()=>{cancelAnimationFrame(raf);observer.disconnect();el.removeEventListener('scroll',measure,true);};
 },[step,objectOrder,objectsVisible,accesses,zoom,mode,execution,comparison]);
 if(!hasVariables&&!objectsVisible)return null;
 return <div className={`diagram-scroll view-${mode}`} id="program-inspector">
 <div className={mode==='canvas'?'whiteboard-viewport':'classic-memory'} ref={viewport} tabIndex={0} aria-label={mode==='canvas'?'Memory canvas. Drag empty space to pan; Control and wheel to zoom.':'Variables and memory'} onKeyDown={e=>{
  if(mode!=='canvas')return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))autoCamera.current=false;
  if(e.key==='Escape'&&cardDrag.current){e.preventDefault();e.stopPropagation();finishDrag(true);return;}
  const card=(e.target as HTMLElement).matches('header')?(e.target as HTMLElement).closest<HTMLElement>('[data-card-id]'):null;
  if(card&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();e.stopPropagation();onDragStart?.();const id=card.dataset.cardId!,p=offsets.current.get(id)||{x:0,y:0};
   const next={x:p.x+(e.key==='ArrowLeft'?-18:e.key==='ArrowRight'?18:0),y:p.y+(e.key==='ArrowUp'?-18:e.key==='ArrowDown'?18:0)};
   if(next.x||next.y)offsets.current.set(id,next);else offsets.current.delete(id);
   applyOffsets();setMoved(offsets.current.size>0);arrange.current();refresh.current();return;
  }
  if(e.target!==e.currentTarget)return;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();movePan({x:pan.current.x+(e.key==='ArrowLeft'?30:e.key==='ArrowRight'?-30:0),y:pan.current.y+(e.key==='ArrowUp'?30:e.key==='ArrowDown'?-30:0)});}}} onPointerDown={e=>{
  if(mode!=='canvas'||e.button!==0||(e.target as HTMLElement).closest('button,input,select,summary,a'))return;
  autoCamera.current=false;
  const header=(e.target as HTMLElement).closest('article[data-card-id] > header');
  if(header){
   e.preventDefault();viewport.current?.focus({preventScroll:true});onDragStart?.();
   const card=header.parentElement as HTMLElement,selected=new Set([card.dataset.cardId!]);
   if(e.shiftKey){let before=0;while(before!==selected.size){before=selected.size;canvas.current?.querySelectorAll<HTMLElement>('[data-card-id]').forEach(node=>{if(selected.has(node.dataset.cardId!))node.querySelectorAll<HTMLElement>('[data-target]').forEach(ref=>{const to=targetElement(canvas.current,ref.dataset.target!)?.closest<HTMLElement>('[data-card-id]');if(to)selected.add(to.dataset.cardId!);});});}}
   const nodes=[...canvas.current!.querySelectorAll<HTMLElement>('[data-card-id]')].filter(n=>selected.has(n.dataset.cardId!)).map(node=>({node,id:node.dataset.cardId!,pinned:offsets.current.has(node.dataset.cardId!),...(offsets.current.get(node.dataset.cardId!)||{x:0,y:0})}));
   cardDrag.current={x:e.clientX,y:e.clientY,nodes};nodes.forEach(n=>n.node.classList.add('card-dragging'));illuminate(card.dataset.cardId!);
  }else{
   if((e.target as HTMLElement).closest('[data-card-id]'))return;
   e.preventDefault();drag.current={x:e.clientX,y:e.clientY,px:pan.current.x,py:pan.current.y};
  }
  e.currentTarget.setPointerCapture(e.pointerId);
 }} onPointerMove={e=>{
  const c=cardDrag.current;
  if(c){const dx=(e.clientX-c.x)/zoom,dy=(e.clientY-c.y)/zoom;c.nodes.forEach(n=>offsets.current.set(n.id,{x:n.x+dx,y:n.y+dy}));if(!motion.current)motion.current=requestAnimationFrame(()=>{motion.current=0;applyOffsets();refresh.current(true);});return;}
  const d=drag.current;if(d)movePan({x:d.px+e.clientX-d.x,y:d.py+e.clientY-d.y});
 }} onPointerUp={()=>{drag.current=null;finishDrag();}} onPointerCancel={()=>{drag.current=null;finishDrag(true);}} onLostPointerCapture={()=>{drag.current=null;finishDrag();}}>
 <div className={`diagram ${externalObjects?(hasVariables?'with-objects':'objects-only'):'variables-only'}`} style={mode==='canvas'?{transform:`translate(${pan.current.x}px,${pan.current.y}px) scale(${zoom})`,transformOrigin:'0 0'}:undefined} ref={canvas} onMouseOver={e=>{if(mode==='canvas'&&!cardDrag.current)illuminate((e.target as HTMLElement).closest('header')?.closest<HTMLElement>('[data-card-id]')?.dataset.cardId||null);setActiveTarget((e.target as HTMLElement).closest<HTMLElement>('[data-target]')?.dataset.target||null)}} onMouseLeave={()=>{setActiveTarget(null);if(!cardDrag.current)illuminate(null);}}
 onFocusCapture={e=>setActiveTarget((e.target as HTMLElement).closest<HTMLElement>('[data-target]')?.dataset.target||null)} onBlurCapture={()=>setActiveTarget(null)}>
 {(objectsVisible||comparison)&&<svg className="reference-arrows" aria-label="Blue arrows show references and loop or index accesses" role="img"><defs><marker id="arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0 L6 3.5 L0 7" fill="none" stroke="currentColor" strokeWidth="1.5"/></marker></defs>{(mode==='canvas'?[...paths].sort((a,b)=>Number(!!a.access)-Number(!!b.access)):paths).map(p=><path key={p.id} d={p.d} fill="none" stroke="currentColor" opacity={activeTarget?(activeTarget!==p.target&&activeTarget!==p.highlight?.18:1):(accesses.length&&!p.access&&!accesses.some(a=>a.key===p.target)?.22:1)} strokeWidth={p.access?2:1.5} strokeDasharray={p.access&&!p.written&&!p.solid?'5 3':undefined} data-arrow-id={p.id} data-source-card={p.sourceCardId} data-target-card={p.targetCardId} data-reference-target={p.target} data-access-kind={p.access?(p.written?'written':'read'):undefined} data-access-target={p.access?p.target:undefined} markerEnd="url(#arrowhead)"/>)}</svg>}
 {hasVariables&&<section className="stack-column" aria-label="Variables and stack frames"><div className="column-label"><Layers3 size={14}/> Variables <span>{step?.frames.length||0}</span></div>
 {hasGlobals&&<article className="frame-card global-frame" data-card-id="frame:$global"><header><span>Global</span><span className="scope-tag">global</span></header><Variables variables={Object.fromEntries(Object.entries(step?.globals||{}).filter(([,v])=>!['function','type','module'].includes(v.type)))} previous={previous?.globals} names={layout.names} owner="$global"/>{Object.values(step?.globals||{}).some(v=>['function','type','module'].includes(v.type))&&<details><summary>Definitions</summary><Variables variables={Object.fromEntries(Object.entries(step?.globals||{}).filter(([,v])=>['function','type','module'].includes(v.type)))} names={layout.names} owner="$global"/></details>}</article>}
 {(step?.frames||[]).map((f,i)=><article key={f.id} data-card-id={`frame:${f.id}`} className={`frame-card ${i===step!.frames.length-1?'active-frame':''}`}><header><div><span>{f.name}<span className="paren">()</span></span><small>{f.id}</small></div><span className="scope-tag">{i===step!.frames.length-1?'active':'waiting'}</span></header><Variables variables={f.locals} previous={previous?.frames.find(x=>x.id===f.id)?.locals} names={layout.names} owner={f.id}/></article>)}
 </section>}
 {externalObjects&&<section className="objects-column" aria-label="Objects and memory"><div className="column-label"><Braces size={14}/> Objects & memory <span>{objectOrder.filter(id=>step?.objects[id]&&!layout.embedded.has(id)).length}</span></div>
 {step&&objectOrder.filter(id=>step.objects[id]&&!layout.embedded.has(id)).map(id=><ObjectCard key={id} object={step.objects[id]} previous={previous} layout={layout}/>)}
 </section>}
 {step?.event==='return'&&step.returnValue&&<aside className="return-flow" role="status">↩ Returns {display(step.returnValue)} to the caller</aside>}{comparison&&<ComparisonCard comparison={comparison}/>}
 </div>{mode==='canvas'&&<div ref={horizontal} className="canvas-horizontal" aria-label="Scroll memory canvas horizontally" onPointerDown={e=>e.stopPropagation()} onScroll={e=>movePan({x:18-boardBounds.current.left*camera.current.zoom-e.currentTarget.scrollLeft,y:pan.current.y})}><div/></div>}{mode==='canvas'&&<div className="canvas-controls" onPointerDown={e=>{e.preventDefault();e.stopPropagation();}}><button onClick={()=>{const nodes=[...canvas.current!.querySelectorAll<HTMLElement>('[data-card-id]')];if(!nodes.length)return;const v=viewport.current!.getBoundingClientRect(),r=canvas.current!.getBoundingClientRect(),z=camera.current.zoom;const b=nodes.map(n=>n.getBoundingClientRect());const left=(Math.min(...b.map(r=>r.left))-r.left)/z,top=(Math.min(...b.map(r=>r.top))-r.top)/z,width=(Math.max(...b.map(r=>r.right))-r.left)/z-left,height=(Math.max(...b.map(r=>r.bottom))-r.top)/z-top;const fit=Math.max(.75,boundedZoom(Math.min(1,(v.width-64)/width,(v.height-80)/height)));setZoom(fit);movePan({x:32-left*fit,y:48-top*fit});}}>Recenter</button>{moved&&<button onClick={()=>{offsets.current.clear();positions.current.clear();boardWidth.current=0;setMoved(false);arrange.current();refresh.current();}}>Reset layout</button>}<button aria-label="Zoom canvas out" onClick={()=>{autoCamera.current=false;setZoom(z=>boundedZoom(z-.1));}}>−</button><button aria-label="Zoom canvas in" onClick={()=>{autoCamera.current=false;setZoom(z=>boundedZoom(z+.1));}}>+</button></div>}</div></div>;
}
