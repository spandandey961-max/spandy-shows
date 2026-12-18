import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canvasLayout} from '../src/canvasLayout.ts';
const frame={id:'frame:f1',width:340,height:400,frame:true};
const object=(id:string)=>({id,width:160,height:90,frame:false});
test('new objects fill the top memory row instead of falling below the stack',()=>{
 const first=canvasLayout([frame,object('m1'),object('m2')],1100,340,new Map(),new Map());
 const next=canvasLayout([frame,object('m2'),object('m3')],1100,340,first,new Map());
 assert.deepEqual(next.get('m2'),first.get('m2'));
 assert.equal(next.get('m3')!.y,50);
 assert.notEqual(next.get('m2')!.x,next.get('m3')!.x);
 const array=canvasLayout([frame,object('m2'),object('m3'),{id:'arr',width:682,height:144,frame:false}],1100,340,next,new Map());
 assert.equal(array.get('arr')!.y,180,'array belongs below the compact memory row, not below the taller Variables card');
 assert.deepEqual(array.get('m2'),next.get('m2'));
 assert.deepEqual(array.get('m3'),next.get('m3'));
 const back=canvasLayout([frame,object('m1'),object('m2')],1100,340,next,new Map());
 assert.deepEqual(back.get('m1'),first.get('m1'));
 assert.deepEqual(back.get('m2'),first.get('m2'));
});
test('frame height changes do not move unrelated memory cards',()=>{
 const cards=[frame,object('a'),object('b')],first=canvasLayout(cards,1100,340,new Map(),new Map());
 const next=canvasLayout([{...frame,height:800},...cards.slice(1)],1100,340,first,new Map());
 assert.deepEqual(next.get('a'),first.get('a'));assert.deepEqual(next.get('b'),first.get('b'));
});
test('responsive reflow fits automatic cards and preserves dragged positions',()=>{
 const cards=[frame,object('a'),object('b'),object('c')],first=canvasLayout(cards,1100,340,new Map(),new Map()),pins=new Map([['a',{x:30,y:200}]]);
 const next=canvasLayout(cards,800,340,first,pins,true);
 assert.deepEqual(next.get('a'),first.get('a'));
 for(const id of ['b','c'])assert.ok(next.get(id)!.x+160<=800-18);
 assert.deepEqual(next,canvasLayout(cards,800,340,first,pins,true));
});
test('narrow boards stack the memory section below frames within the available width',()=>{
 const f={...frame,width:384},cards=[f,object('a'),object('b')];
 const result=canvasLayout(cards,420,384,new Map(),new Map());
 for(const id of ['a','b']){const b=result.get(id)!;assert.ok(b.y>=result.get(f.id)!.y+f.height+56);assert.ok(b.x+b.width<=420-18);}
});
