import {test} from 'node:test';
import assert from 'node:assert/strict';
import {curvedArrow,comparisonArrow} from '../src/arrowRouting.ts';
import type {Box} from '../src/arrowRouting.ts';
const box=(x:number,y:number,w=100,h=80):Box=>({left:x,top:y,right:x+w,bottom:y+h});
test('compound operand ports are reached from the outside of the comparison card',()=>{
 for(const [sx,sy] of [[0,0],[600,0],[280,-250],[280,400]])for(const side of ['left','right'] as const){
  const source=box(sx,sy),card=box(280,80,260,240),port=box(side==='left'?277:541,220,2,2);
  const d=curvedArrow(box(sx+70,sy+30,25,20),port,source,card,[],0,false,side),points=samples(d);
  assert.ok(points.every(p=>!(p.x>card.left&&p.x<card.right&&p.y>card.top&&p.y<card.bottom)),'arrival crosses card content '+side+' '+sx+' '+sy);
  const end=points.at(-1)!;assert.equal(end.x,side==='left'?port.left:port.right);assert.equal(end.y,221);
 }
});
test('top and bottom comparison arrivals cannot enter the card body',()=>{
 for(const [sx,sy] of [[0,0],[600,0],[280,-250],[280,400]])for(const side of ['top','bottom'] as const){
  const source=box(sx,sy),card=box(280,80,260,240),port=box(360,side==='top'?77:321,2,2);
  const d=curvedArrow(box(sx+70,sy+30,25,20),port,source,card,[],0,false,side);
  assert.ok(samples(d).every(p=>!(p.x>card.left&&p.x<card.right&&p.y>card.top&&p.y<card.bottom)));
 }
});
function samples(d:string){
 const parts=d.match(/[MLCQ]|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!;
 const points:{x:number;y:number}[]=[];let x=0,y=0,i=0;
 const point=()=>({x:Number(parts[i++]),y:Number(parts[i++])});
 while(i<parts.length){const command=parts[i++];if(command==='M'){({x,y}=point());continue;}
  const a={x,y},b=point(),c=command==='L'?b:point(),end=command==='C'?point():c;
  for(let j=1;j<=100;j++){const t=j/100,u=1-t;points.push(command==='C'?{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*end.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*end.y}:command==='Q'?{x:u*u*a.x+2*u*t*b.x+t*t*c.x,y:u*u*a.y+2*u*t*b.y+t*t*c.y}:{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}
  ({x,y}=end);
 }return points;
}
test('curves land on the destination boundary in all four directions',()=>{
 for(const [x,y] of [[300,0],[-300,0],[0,300],[0,-300]]){
  const source=box(0,0),target=box(x,y),d=curvedArrow(box(70,30,25,20),target,source,target,[]);
  assert.ok(d.includes('C'));assert.ok(!d.includes('NaN'));
  const p=samples(d).at(-1)!;assert.ok([Math.abs(p.x-target.left),Math.abs(p.x-target.right),Math.abs(p.y-target.top),Math.abs(p.y-target.bottom)].some(n=>n<.001));
 }
});
test('obstructed connections curve around intervening cards',()=>{
 const source=box(0,0),target=box(440,0),obstacles=[box(160,-50,110,180),box(300,70,90,100)];
 const d=curvedArrow(box(70,30,25,20),target,source,target,obstacles);
 assert.ok(d.includes('Q')||d.includes('C'));
 for(const p of samples(d))assert.ok(!obstacles.some(b=>p.x>b.left&&p.x<b.right&&p.y>b.top&&p.y<b.bottom),'curve intersects a blocking card');
});
test('self references and narrow cells produce finite, distinct routes',()=>{
 const card=box(0,0,200,120),cell=box(40,50,24,20),anchor=box(140,70,30,20);
 assert.ok(!curvedArrow(anchor,cell,card,card,[],0,true).includes('NaN'));
 const target=box(400,0);assert.notEqual(curvedArrow(anchor,target,card,target,[],0),curvedArrow(anchor,target,card,target,[],8));
});
test('a nearby scalar card does not force a pointer around the entire stack frame',()=>{
 const frame=box(0,0,440,308),anchor=box(356,180,72,22),target=box(648,40,144,88),scalar=box(464,0,144,86);
 const d=curvedArrow(anchor,target,frame,target,[scalar]);
 assert.ok(!d.includes('L'),'unnecessary rectangular fallback');
 const points=samples(d);
 assert.ok(Math.max(...points.map(p=>p.y))<250,'route detours below the whole frame');
 assert.ok(points.every(p=>!(p.x>scalar.left&&p.x<scalar.right&&p.y>scalar.top&&p.y<scalar.bottom)));
});
test('normal card gaps remain routable instead of falling through a pointer label',()=>{
 const frame=box(0,0,294,338),target=box(502,0,160,96),blocker=box(318,36,160,96);
 const d=curvedArrow(box(190,150,78,22),target,frame,target,[blocker]);
 for(const p of samples(d))assert.ok(!(p.x>blocker.left&&p.x<blocker.right&&p.y>blocker.top&&p.y<blocker.bottom),'route crosses the intervening pointer card');
});
test('tall curves across narrow columns never bend backwards into source labels',()=>{
 const frame=box(0,0,294,500),anchor=box(182,110,86,34),target=box(318,160,396,170);
 const points=samples(curvedArrow(anchor,target,frame,target,[]));
 assert.ok(points.every(p=>p.x>=anchor.right-.001&&p.x<=target.left+.001));
});
test('coincident graph endpoints do not generate NaN path coordinates',()=>{
 const source=box(0,0,100,80),target=box(116,0,100,80);
 const d=curvedArrow(box(70,30,25,20),target,source,target,[box(-61,30,160,60)]);
 assert.ok(!/NaN|Infinity/.test(d));
 assert.ok(samples(d).every(p=>Number.isFinite(p.x+p.y)));
});

test('comparison arrows end on top with a downward tangent and no rectangular segments',()=>{
 const source=box(300,0,360,160),card=box(300,260,260,180),anchor=box(430,70,60,30),port=box(385,257,2,2);
 const d=comparisonArrow(anchor,port,source,card,[],true),p=samples(d);
 assert.ok(!/[LHV]/.test(d));assert.equal(p.at(-1)!.y,257);assert.ok(p.at(-2)!.y<257);
});
test('aligned reference cards still use a visible arc',()=>{
 const source=box(0,0),target=box(300,0),d=curvedArrow(box(70,30,25,20),target,source,target,[]);
 const p=samples(d);assert.ok(Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y))>8);
 assert.ok(!/[LHV]/.test(d));
});

test('obstacle detours have continuous tangents at every curve join',()=>{
 const source=box(0,0),target=box(440,0),obstacles=[box(160,-50,110,180),box(300,70,90,100)];
 const d=curvedArrow(box(70,30,25,20),target,source,target,obstacles);
 const values=d.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!.map(Number);
 let end={x:values[0],y:values[1]},last:{x:number;y:number}|undefined;
 for(let i=2;i<values.length;i+=6){
  const a={x:values[i],y:values[i+1]},b={x:values[i+2],y:values[i+3]},c={x:values[i+4],y:values[i+5]};
  const incoming={x:a.x-end.x,y:a.y-end.y};
  if(last){const scale=Math.hypot(last.x,last.y)*Math.hypot(incoming.x,incoming.y);if(scale>1e-8)assert.ok((last.x*incoming.x+last.y*incoming.y)/scale>.99999,'visible kink between cubic segments');}
  last={x:c.x-b.x,y:c.y-b.y};end=c;
 }
});
