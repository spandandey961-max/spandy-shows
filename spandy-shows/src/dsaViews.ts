import type {Step,Value} from './types.ts';
import {display} from './types.ts';
export interface Structure {id:string;kind:'list'|'tree'|'stack'|'queue'|'priority queue'|'graph';title:string;nodes:{id:string;label:string}[];edges:{from:string;to:string;label:string}[];note?:string}
const target=(v?:Value)=>v?.kind==='reference'&&!v.path?.length?v.ref:null;
/** Only explicit links/types are automatic. An adjacency list is an interpretation. */
export function structures(step?:Step,graph=false):Structure[]{
 if(!step)return [];
 const result:Structure[]=[],objects=step.objects;
 const linked=Object.values(objects).filter(o=>'next' in o.fields||'left' in o.fields||'right' in o.fields);
 const visited=new Set<string>();
 for(const seed of linked){
  if(visited.has(seed.id))continue;
  const nodes:Structure['nodes']=[],edges:Structure['edges']=[],queue=[seed];let tree=false;
  while(queue.length&&nodes.length<80){const o=queue.shift()!;if(visited.has(o.id))continue;visited.add(o.id);
   const fields=Object.entries(o.fields).filter(([,v])=>v.kind!=='reference');
   const value=fields.find(([key])=>/^(data|value|val|key)$/.test(key))||fields.find(([key])=>!['next','left','right','prev'].includes(key));
   nodes.push({id:o.id,label:value?display(value[1]):o.type});
   for(const key of ['next','left','right']){const id=target(o.fields[key]);if(id&&objects[id]){edges.push({from:o.id,to:id,label:key});queue.push(objects[id]);if(key!=='next')tree=true;}}
  }
  // A head may have been observed after its tail. Merge connected groups below.
  result.push({id:seed.id,kind:tree?'tree':'list',title:seed.type,nodes,edges,note:'Recorded object links. Cycles and shared nodes retain their identity.'});
 }
 for(let i=result.length-1;i>=0;i--)for(let j=0;j<i;j++){
  const a=result[j],b=result[i];if(a.edges.some(e=>b.nodes.some(n=>n.id===e.to))||b.edges.some(e=>a.nodes.some(n=>n.id===e.to))){a.nodes=[...new Map([...a.nodes,...b.nodes].map(n=>[n.id,n])).values()];a.edges.push(...b.edges);if(b.kind==='tree')a.kind='tree';result.splice(i,1);break;}
 }
 for(const o of Object.values(objects)){
  const kind=/priority_queue|PriorityQueue/.test(o.type)?'priority queue':/\bstack\b|\bStack\b/.test(o.type)?'stack':/deque|Queue|\bqueue\b/.test(o.type)?'queue':null;
  if(kind&&o.items.length)result.push({id:o.id,kind,title:o.type,nodes:o.items.map((v,i)=>({id:o.id+':'+i,label:display(v)})),edges:[],note:kind==='priority queue'?'Recorded iteration/storage order; not a sorted order.':'Recorded collection order. Check its API for removal direction.'});
  if(!graph)continue;
  const rows=o.entries.length?o.entries.map(([k,v])=>({key:String(k.value),row:objects[target(v)||'']})):o.items.map((v,i)=>({key:String(i),row:objects[target(v)||'']}));
  if(!rows.length||!rows.every(r=>r.row?.kind==='sequence'&&r.row.items.every(v=>v.kind==='primitive'&&typeof v.value==='number'&&Number.isInteger(v.value))))continue;
  const keys=new Set(rows.map(r=>r.key));if(!rows.every(r=>r.row!.items.every(v=>keys.has(String(v.value)))))continue;
  result.push({id:o.id,kind:'graph',title:'Adjacency interpretation: '+o.type,nodes:rows.map(r=>({id:r.key,label:r.key})),edges:rows.flatMap(r=>r.row!.items.map(v=>({from:r.key,to:String(v.value),label:''}))),note:'You selected a directed adjacency-list interpretation. A numeric matrix may represent something else.'});
 }
 return result.filter(s=>s.nodes.length);
}

