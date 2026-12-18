import type {Structure} from './dsaViews';
export default function StructureView({structure,names}:{structure:Structure;names:Record<string,string>}){
 const {nodes,edges,kind}=structure;
 const positions=new Map<string,{x:number;y:number}>();
 let width=600,height=300;
 if(kind==='graph'){
  const radius=Math.max(90,nodes.length*12);width=height=radius*2+130;
  nodes.forEach((n,i)=>positions.set(n.id,{x:width/2+radius*Math.cos(2*Math.PI*i/nodes.length),y:height/2+radius*Math.sin(2*Math.PI*i/nodes.length)}));
 }else if(kind==='tree'){
  const children=new Set(edges.map(e=>e.to)),seen=new Set<string>(),levels:string[][]=[];
  let queue=nodes.filter(n=>!children.has(n.id)).map(n=>n.id);if(!queue.length)queue=[nodes[0].id];
  while(queue.length&&levels.length<80){const row=queue.filter(id=>!seen.has(id));if(!row.length)break;row.forEach(id=>seen.add(id));levels.push(row);queue=row.flatMap(id=>edges.filter(e=>e.from===id).map(e=>e.to));}
  const rest=nodes.filter(n=>!seen.has(n.id)).map(n=>n.id);if(rest.length)levels.push(rest);
  width=Math.max(600,...levels.map(row=>row.length*140));height=levels.length*100+80;
  levels.forEach((row,y)=>row.forEach((id,x)=>positions.set(id,{x:(x+1)*width/(row.length+1),y:y*100+55})));
 }else{
  const vertical=kind==='stack';width=vertical?340:Math.max(600,Math.min(5,nodes.length)*140);height=vertical?nodes.length*80+60:Math.ceil(nodes.length/5)*110+60;
  nodes.forEach((n,i)=>positions.set(n.id,{x:vertical?170:(i%5)*140+70,y:vertical?i*80+50:Math.floor(i/5)*110+60}));
 }
 return <div className="structure-view"><p>{structure.note}</p><svg width={width} height={height} role="img" aria-label={`${kind}: ${nodes.map(n=>n.label).join(', ')}`}><defs><marker id="structure-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6" fill="none" stroke="currentColor"/></marker></defs>
  {edges.map((e,i)=>{const a=positions.get(e.from),b=positions.get(e.to);if(!a||!b)return null;return <g key={i}><path d={a===b?`M${a.x},${a.y-20} C${a.x+80},${a.y-90} ${a.x+80},${a.y+50} ${a.x+30},${a.y}`:`M${a.x},${a.y+20} Q${(a.x+b.x)/2+20},${(a.y+b.y)/2} ${b.x},${b.y-25}`} fill="none" stroke="var(--blue)" markerEnd="url(#structure-arrow)"/><text x={(a.x+b.x)/2+8} y={(a.y+b.y)/2-5}>{e.label}</text></g>})}
  {nodes.map((n,i)=>{const p=positions.get(n.id)!;return <g key={n.id}><rect x={p.x-48} y={p.y-23} width={96} height={46} rx={7}/><text x={p.x} y={p.y+4} textAnchor="middle">{n.label.slice(0,12)}</text><text x={p.x} y={p.y+40} textAnchor="middle">{names[n.id]||((kind==='stack'&&i===nodes.length-1)?'top':kind==='queue'&&i===0?'front':n.id)}</text><title>{n.label} · {names[n.id]||n.id}</title></g>})}
 </svg></div>;
}
